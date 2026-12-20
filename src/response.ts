import {
  ArgumentsHost,
  CallHandler,
  Catch,
  ExceptionFilter,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Response } from 'express';
import { map, Observable } from 'rxjs';

/** Every response body: { success, statusCode, message, data }. */
interface ApiResponse {
  success: boolean;
  statusCode: number;
  message: string | string[];
  data: unknown;
}

/** Sets the `message` of a route's successful response. */
export const ResponseMessage = Reflector.createDecorator<string>();

/** Wraps successful responses in the standard format. */
export class ResponseInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse> {
    const message =
      this.reflector.get(ResponseMessage, context.getHandler()) ??
      'Request successful';
    const response = context.switchToHttp().getResponse<Response>();

    return next.handle().pipe(
      map((data: unknown) => ({
        success: true,
        statusCode: response.statusCode,
        message,
        data: data ?? null,
      })),
    );
  }
}

/**
 * Sends every error in the standard format. Unexpected errors are logged on the
 * server and returned as a generic 500, so internal details never reach clients.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    let statusCode: number = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const body = exception.getResponse();
      message =
        typeof body === 'string'
          ? body
          : ((body as { message?: string | string[] }).message ??
            exception.message);
    } else {
      this.logger.error(exception);
    }

    const result: ApiResponse = {
      success: false,
      statusCode,
      message,
      data: null,
    };
    host.switchToHttp().getResponse<Response>().status(statusCode).json(result);
  }
}
