import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma.service.js';
import { Paginated } from '../response.js';
import {
  CreateCategoryDto,
  ListCategoriesQueryDto,
  UpdateCategoryDto,
} from './dto/category.dto.js';

const MAX_BIGINT_ID = 9223372036854775807n;
const MAX_SLUG_LENGTH = 120;

type CategoryRecord = Prisma.CategoryGetPayload<object>;

function toCategoryResponse(category: CategoryRecord) {
  return { ...category, id: String(category.id) };
}

/** "Men's Shoes & Boots!" -> "mens-shoes-boots". */
function toSlug(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // drop accents: "é" -> "e"
    .toLowerCase()
    .replace(/['\u2019]/g, '') // "men's" -> "mens"
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/^-+|-+$/g, '');
}

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Active categories only, filtered and paginated in the database. */
  async list(query: ListCategoriesQueryDto) {
    const { page, limit } = query;
    // Prisma sends `contains` as SQL LIKE without escaping, so "%" or "_"
    // would match everything. Escape them to search for the literal text.
    const search = query.search?.replace(/[\\%_]/g, '\\$&');

    const where: Prisma.CategoryWhereInput = {
      isActive: true,
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { slug: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    // One transaction so the page and the total come from the same snapshot.
    const [categories, total] = await this.prisma.$transaction([
      this.prisma.category.findMany({
        where,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.category.count({ where }),
    ]);

    return new Paginated(
      categories.map(toCategoryResponse),
      total,
      page,
      limit,
    );
  }

  async get(id: string) {
    return toCategoryResponse(await this.findActive(this.parseId(id)));
  }

  async create(dto: CreateCategoryDto) {
    const slug = dto.slug ?? this.slugFromName(dto.name);
    await this.ensureUnique(dto.name, slug);

    const category = await this.saveOrConflict(() =>
      this.prisma.category.create({
        data: { name: dto.name, slug, description: dto.description || null },
      }),
    );
    return toCategoryResponse(category);
  }

  async update(id: string, dto: UpdateCategoryDto) {
    const existing = await this.findActive(this.parseId(id));

    const name = dto.name ?? existing.name;
    let slug = existing.slug;
    if (dto.slug !== undefined) {
      slug = dto.slug;
    } else if (name !== existing.name) {
      slug = this.slugFromName(name);
    }

    const data: Prisma.CategoryUpdateInput = {};
    if (name !== existing.name) data.name = name;
    if (slug !== existing.slug) data.slug = slug;
    if (dto.description !== undefined) {
      data.description = dto.description || null;
    }

    if (data.name !== undefined || data.slug !== undefined) {
      await this.ensureUnique(name, slug, existing.id);
    }

    const category = await this.saveOrConflict(() =>
      this.prisma.category.update({ where: { id: existing.id }, data }),
    );
    return toCategoryResponse(category);
  }

  /**
   * Permanent delete: the row is removed from the database. Returns the
   * deleted category. Inactive rows (from the earlier soft delete) can be
   * removed too, so their name and slug are freed.
   */
  async remove(id: string) {
    try {
      const category = await this.prisma.category.delete({
        where: { id: this.parseId(id) },
      });
      return toCategoryResponse(category);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        // P2025: no row with this id.
        if (error.code === 'P2025') {
          throw new NotFoundException('Category not found');
        }
        // P2003: another table still references this category (foreign key).
        if (error.code === 'P2003') {
          throw new ConflictException(
            'This category cannot be deleted because other records (such as products) still use it. Remove or reassign them first.',
          );
        }
      }
      throw error;
    }
  }

  /** Deleted (inactive) categories are treated as not found. */
  private async findActive(id: bigint): Promise<CategoryRecord> {
    const category = await this.prisma.category.findFirst({
      where: { id, isActive: true },
    });
    if (!category) {
      throw new NotFoundException('Category not found');
    }
    return category;
  }

  private slugFromName(name: string): string {
    const slug = toSlug(name);
    if (!slug) {
      throw new BadRequestException(
        'A slug could not be generated from this name. Please provide a slug.',
      );
    }
    return slug;
  }

  /**
   * Gives a clear 409 before writing. Names are compared case-insensitively,
   * so "Shoes" and "shoes" cannot both exist. Deleted categories count too,
   * because their row (and unique name/slug) is kept.
   */
  private async ensureUnique(name: string, slug: string, excludeId?: bigint) {
    const clash = await this.prisma.category.findFirst({
      where: {
        OR: [{ name: { equals: name, mode: 'insensitive' } }, { slug }],
        ...(excludeId !== undefined ? { NOT: { id: excludeId } } : {}),
      },
      select: { name: true, slug: true, isActive: true },
    });
    if (!clash) {
      return;
    }

    const note = clash.isActive ? '' : ' (by a deleted category)';
    throw new ConflictException(
      clash.name.toLowerCase() === name.toLowerCase()
        ? `The category name "${name}" is already in use${note}.`
        : `The slug "${slug}" is already in use${note}.`,
    );
  }

  /** The unique indexes are the final guard if two requests race. */
  private async saveOrConflict<T>(save: () => Promise<T>): Promise<T> {
    try {
      return await save();
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'A category with this name or slug already exists.',
        );
      }
      throw error;
    }
  }

  private parseId(value: string): bigint {
    if (!/^[1-9]\d{0,18}$/.test(value)) {
      throw new BadRequestException('Category ID must be a positive integer');
    }
    const id = BigInt(value);
    if (id > MAX_BIGINT_ID) {
      throw new BadRequestException('Category ID must be a positive integer');
    }
    return id;
  }
}
