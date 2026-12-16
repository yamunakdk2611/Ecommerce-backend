# AGENTS.md --- Single-Vendor E-Commerce Backend

> This file is the working instruction contract for AI coding agents
> (Codex, Cursor, Claude Code, and similar tools) working in this
> repository. Follow it together with the project source code. The
> actual codebase and verified runtime behavior take precedence over
> assumptions.
>
> **Project:** Single-Vendor E-Commerce Platform\
> **Backend:** NestJS + Node.js + TypeScript\
> **Database:** PostgreSQL\
> **ORM:** Prisma\
> **API:** REST, versioned under `/api/v1`\
> **Architecture:** Modular Monolith

------------------------------------------------------------------------

# 1. Mission and product boundaries

Build a maintainable, secure, backend-only e-commerce platform for **one
business/store**.

The platform has: - One business and one centralized product catalog. -
One centralized inventory system. - Multiple customers. - One
administrative management capability. - Separate frontend applications
that communicate with this backend through REST APIs.

This is **not** a marketplace.

Do not introduce these features unless the product owner explicitly
changes the requirements: - Seller registration or seller accounts. -
Multiple independent stores. - Seller dashboards. - Seller commissions
or payouts. - Marketplace order distribution. - Multi-tenant
organization management.

The backend owns business rules, authentication, authorization,
persistence, inventory, checkout, orders, payments, and shipment state.
Do not put business rules in a frontend.

## Main outcomes

1.  Customers can register, authenticate, browse products, manage
    addresses and carts, place orders, view their own orders, and submit
    eligible reviews.
2.  Administrators can manage categories, products, variants, inventory,
    customers, orders, payments, and shipments.
3.  The system prevents overselling and preserves historical order
    information.
4.  APIs are documented, validated, tested, and protected.
5.  The code remains a modular monolith, not a collection of
    microservices.

------------------------------------------------------------------------

# 2. Technology and current repository baseline

## Target technology

-   Node.js
-   NestJS
-   TypeScript
-   PostgreSQL
-   Prisma ORM
-   REST API
-   Swagger / OpenAPI
-   JWT access authentication
-   Refresh-token sessions
-   Argon2 or bcrypt for password hashing
-   `class-validator` and `class-transformer` for DTO validation
-   Passport/NestJS authentication integration where appropriate
-   Supertest for HTTP endpoint tests
-   Postman for manual API verification
-   Git for version control

## Existing scaffold state

The repository was scaffolded using NestJS CLI and currently has: - ESM
module configuration (`"type": "module"`). - A generated NestJS
application with `src/main.ts`, `src/app.module.ts`,
`src/app.controller.ts`, and `src/app.service.ts`. - Dependencies
installed successfully. - A working development server using
`npm run start:dev`. - The generated test setup currently uses
**Vitest** (`vitest.config.ts`, `vitest.config.e2e.ts`, and Vitest
scripts).

The original requirements document mentions Jest and Supertest. However,
do not silently replace the existing Vitest setup with Jest. Keep the
current working test runner until the project owner explicitly approves
a test-runner migration. Supertest may be used for HTTP-level tests if
compatible with the current setup.

The scaffold currently includes NestJS 12-era package versions and
TypeScript/ESM configuration. Do not casually upgrade or downgrade core
packages.

## Verify before changing

Before installing, removing, or upgrading packages: 1. Inspect
`package.json` and the lockfile. 2. Inspect the existing configuration.
3. Explain why the change is needed. 4. Prefer the smallest compatible
change. 5. Do not use `--force` or `--legacy-peer-deps` as a routine
workaround. 6. Never replace a working configuration merely because
another setup is more familiar.

------------------------------------------------------------------------

# 3. Non-negotiable agent behavior

## Work incrementally

Do not generate the whole application in one response or one large
code-generation operation.

For each task: 1. State the current phase and goal. 2. Inspect relevant
existing files before editing. 3. Explain the intended design and
request/data flow. 4. List the exact files to create or modify. 5. Make
the smallest coherent implementation. 6. Run relevant formatting,
type-checking, build, and tests. 7. Report the exact commands run and
their results. 8. Explain how the user can verify the behavior in
Postman or the terminal. 9. Identify remaining limitations. 10. Stop at
the phase boundary and wait for approval before starting the next major
phase.

Do not claim a command, migration, test, or endpoint succeeded unless it
was actually run and its result was observed.

## Protect existing work

-   Do not overwrite files without inspecting them.
-   Do not delete source files, migrations, data, or configuration
    without explicit approval.
-   Do not reset, drop, truncate, or recreate a database unless the
    owner explicitly approves the destructive operation.
-   Do not replace the root `AGENTS.md`; update it carefully when asked.
-   Do not create duplicate modules, services, DTOs, or utilities.
-   Do not create speculative abstractions or unnecessary files.
-   Do not modify unrelated modules to complete a focused task.
-   Do not add frontend code to this backend repository.

## Explain changes clearly

The project owner is learning backend architecture. Use simple, direct
explanations.

For every meaningful change, state: - Exact file path. - What the file
is responsible for. - Why the change is required. - How the request
flows through it. - Exact command to run. - Expected result. - How to
test it.

Prefer targeted edits over dumping entire files. If a complete file
replacement is necessary, explain that clearly and provide the full
file.

Do not move to the next phase until the current phase is verified and
approved.

------------------------------------------------------------------------

# 4. Architecture rules

Use a **Modular Monolith**: - One NestJS application. - One PostgreSQL
database. - One Prisma database access layer. - Multiple business
modules. - Shared infrastructure and authentication. - Modules are
logical boundaries, not separate deployed services.

## Request lifecycle

A typical request follows:

`Client → NestJS route → middleware (if needed) → guards → controller → pipes/DTO validation → service → Prisma/database → service result → HTTP response`

Not every endpoint requires every layer. Public catalog reads do not
require customer authentication; admin operations do.

## Responsibilities

### Module

Groups related controllers and providers for one business capability.
Keep module imports and exports explicit.

### Controller

-   Defines HTTP routes.
-   Reads route parameters, query parameters, request body, and
    authenticated user context.
-   Calls the appropriate service.
-   Returns an appropriate result.
-   Does not contain complex business logic or direct database
    workflows.

### Service

-   Owns business rules and use cases.
-   Coordinates related operations.
-   Uses Prisma through the established database service.
-   Enforces ownership and state transitions.
-   Uses transactions for multi-record critical operations.

### DTO

-   Defines and validates incoming request data.
-   Uses `class-validator` and `class-transformer` where configured.
-   Never trusts client-supplied role, owner ID, price, totals, payment
    status, or inventory values.

### Prisma/database layer

-   Owns database access.
-   Uses generated Prisma types.
-   Uses migrations for schema evolution.
-   Avoids unsafe raw SQL. If raw SQL is genuinely needed, parameterize
    it and explain why.

### Guards

-   Authenticate requests.
-   Enforce roles and route access.
-   Do not replace resource ownership checks inside business operations.

### Decorators

Use for reusable metadata or request-context extraction, such as current
user and allowed roles.

### Interceptors, filters, and middleware

Add only when a real cross-cutting requirement exists. Avoid creating
abstractions just for appearance.

### Repository abstraction

Use a repository only when it improves isolation, reuse, or query
complexity. Do not create a repository class for every trivial Prisma
call automatically.

------------------------------------------------------------------------

# 5. Suggested source structure

Keep the existing NestJS structure and evolve it toward this
organization. Do not create all folders at once; add them as each phase
requires them.

``` text
ecommerce-backend/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   ├── config/
│   ├── common/
│   │   ├── decorators/
│   │   ├── guards/
│   │   ├── filters/
│   │   ├── interceptors/
│   │   ├── pipes/
│   │   ├── enums/
│   │   └── types/
│   ├── database/
│   │   ├── database.module.ts
│   │   └── prisma.service.ts
│   ├── modules/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── categories/
│   │   ├── products/
│   │   ├── variants/
│   │   ├── inventory/
│   │   ├── cart/
│   │   ├── addresses/
│   │   ├── orders/
│   │   ├── payments/
│   │   ├── shipping/
│   │   └── reviews/
│   └── health/
├── test/
├── .env
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── AGENTS.md
```

A feature module may use this pattern where useful:

``` text
feature/
├── feature.module.ts
├── feature.controller.ts
├── feature.service.ts
├── dto/
├── guards/          # only if feature-specific
├── interfaces/      # only if useful
└── tests/
```

Do not force every feature into an identical folder structure if it adds
empty or unnecessary directories.

------------------------------------------------------------------------

# 6. Roles and authorization model

The initial system has two registered-user roles:

-   `CUSTOMER`
-   `ADMIN`

There is also a **Public Visitor**, who is not an authenticated role.

## Public visitor

Can: - Browse published products and categories. - Search and filter the
public catalog. - View product details, variants, prices, and
availability. - Register and log in.

Cannot: - Place an order. - Access private customer data. - Access
protected customer or admin endpoints.

## Customer

Can: - Manage their own account and profile. - Manage their own
addresses. - Manage their own cart. - Place orders. - View only their
own orders and payment information. - Request cancellation when business
rules permit. - Submit eligible product reviews.

Cannot: - Manage products, categories, or inventory. - Access another
customer's private resources. - Set their own role to ADMIN. - Change
administrator-controlled order states.

## Administrator

Can: - Manage categories, products, product images, variants, and
SKUs. - Manage inventory and inventory movements. - View and manage
customers as authorized. - View and process orders. - Manage payment
records and shipment information. - Access admin-only
reporting/dashboard endpoints.

All admin endpoints require authentication and an ADMIN role.

## Authorization rules

-   Public registration always creates a CUSTOMER.
-   Never accept a role from a public registration DTO.
-   Do not expose a public endpoint that promotes a user to ADMIN.
-   Admin provisioning must be a controlled process (for example, a
    protected seed/bootstrap process or an explicitly authorized admin
    operation).
-   Check resource ownership in the service/query itself. A valid JWT
    alone does not mean the user may access every record.
-   Return safe, non-sensitive user representations.

------------------------------------------------------------------------

# 7. Authentication and session requirements

The Auth module verifies identity and manages sessions. The Users module
owns user account/profile information.

## Required capabilities

1.  Customer registration.
2.  Login using email and password.
3.  Password hashing.
4.  JWT access token issuance.
5.  Refresh-token issuance.
6.  Hashed refresh-token storage.
7.  Refresh-token rotation.
8.  Logout and session revocation.
9.  Current-user endpoint.
10. Role-based route authorization.
11. Password change.
12. Account activation/deactivation where required.

## Security rules

-   Never store plaintext passwords.
-   Use Argon2 or bcrypt with a suitable work factor.
-   Never return password hashes.
-   Never store plaintext refresh tokens in the database.
-   Store a cryptographic hash of each refresh token.
-   Rotate refresh tokens on successful refresh.
-   Revoke or invalidate the previous refresh token during rotation.
-   Detect reuse of a rotated/revoked token and revoke the affected
    session/token family where the design supports it.
-   Set token expiry explicitly.
-   Keep JWT secrets and other credentials in environment variables.
-   Do not log access tokens, refresh tokens, passwords, or password
    hashes.
-   Use generic login errors where appropriate to reduce account
    enumeration.
-   Rate-limit sensitive authentication endpoints.
-   Validate account status before issuing tokens.
-   Define whether sessions are per-device/session and document the
    behavior.

## Initial authentication endpoint plan

Use `/api/v1` as the global API prefix. Proposed routes:

  --------------------------------------------------------------------------------------------
  Method            Route                            Access                  Purpose
  ----------------- -------------------------------- ----------------------- -----------------
  POST              `/api/v1/auth/register`          Public                  Register customer

  POST              `/api/v1/auth/login`             Public                  Authenticate

  POST              `/api/v1/auth/refresh`           Refresh credential      Rotate session
                                                                             token

  POST              `/api/v1/auth/logout`            Authenticated/session   Revoke current
                                                                             session

  POST              `/api/v1/auth/logout-all`        Authenticated           Revoke all user
                                                                             sessions, if
                                                                             implemented

  GET               `/api/v1/auth/me`                Authenticated           Return current
                                                                             safe user profile

  PATCH             `/api/v1/users/me`               Authenticated           Update own
                                                                             profile

  PATCH             `/api/v1/auth/change-password`   Authenticated           Change password
  --------------------------------------------------------------------------------------------

These are the planned routes, not a claim that they already exist.
Confirm exact DTOs, response format, refresh-token transport, cookie
policy, and session semantics before implementation.

## Authentication acceptance checks

-   Valid customer can register and log in.
-   Duplicate email is rejected.
-   Invalid credentials are rejected.
-   Password is stored only as a hash.
-   Public registration cannot create ADMIN.
-   Missing/invalid/expired access token is rejected on protected
    routes.
-   Customer cannot access admin routes.
-   Refresh rotates the token and invalidates the previous token.
-   Logout revokes the session.
-   Revoked refresh tokens cannot be reused.
-   `/auth/me` returns only safe user fields.
-   Automated tests cover success and failure cases.

------------------------------------------------------------------------

# 8. Database and Prisma rules

PostgreSQL is the system of record. Prisma defines the data model and
provides typed database access.

## General rules

-   Use Prisma schema models and enums consistently.
-   Use migrations for all schema changes.
-   Do not manually alter production schema outside the migration
    process.
-   Use foreign keys and unique constraints for data integrity.
-   Add indexes for common lookup and relation columns where justified.
-   Use appropriate deletion behavior; preserve historical business
    records.
-   Use `Decimal`/database numeric types for money, never floating-point
    arithmetic for prices or totals.
-   Use timestamps consistently and document timezone handling.
-   Avoid storing large image binaries in PostgreSQL.
-   Store image URLs and relevant metadata; image bytes belong in
    external object storage.
-   Never commit real database credentials.

## Initial domain entities

The planned core tables/models are:

-   User
-   RefreshToken or Session
-   Category
-   Product
-   ProductVariant
-   ProductImage
-   Inventory
-   InventoryMovement
-   InventoryReservation
-   Cart
-   CartItem
-   Address
-   Order
-   OrderItem
-   Payment
-   Shipment
-   ShipmentEvent
-   Review

Do not implement all models in one uncontrolled migration. Add models in
logical, reviewed stages.

## Data integrity

-   User email must be unique.
-   Product slug should be unique.
-   Variant SKU must be unique.
-   Cart item must refer to a valid purchasable variant.
-   Inventory is tracked per variant.
-   Order items preserve product/variant name, SKU, quantity, and unit
    price at purchase time.
-   Orders preserve a delivery-address snapshot.
-   Historical orders must not change when product names, prices, or
    customer addresses later change.
-   Payment and shipment records must remain associated with their
    order.
-   Do not hard-delete records that are required for financial or
    operational history.

## Database access

Use the project's shared Prisma service/module. Do not instantiate
PrismaClient independently in every feature.

For multi-step business operations, use Prisma transactions. Choose
transaction isolation/locking/conditional updates based on the actual
concurrency risk; do not assume a simple read-then-write is safe for
stock.

------------------------------------------------------------------------

# 9. Product catalog and category rules

## Categories

Admin can create, list, update, and archive categories. Validate
category relationships and prevent invalid references.

## Products

Admin can create, update, archive, publish, and unpublish products.

Product data may include: - Name. - Slug. - Description. - Category
relationship. - Product images. - Publication/archival state. - Variant
relationships.

## Public catalog

Public APIs must return only products that are published and not
archived, with active/purchasable variants as appropriate.

Support: - Product listing. - Product details. - Category listing. -
Search. - Filtering. - Pagination. - Availability display.

Never expose unpublished or archived products through public endpoints.

Do not trust prices, availability, or product state sent by the
frontend.

## Product images

-   Store image files in external object storage.
-   Store URL and metadata in PostgreSQL.
-   Do not store large image binaries in the database.
-   Validate image type, size, and ownership/association.
-   Do not invent an image-hosting provider or credentials; ask the
    owner which storage provider is selected if needed.

------------------------------------------------------------------------

# 10. Variants and inventory rules

## Variants

A product may have multiple purchasable variants (for example,
size/color combinations).

Each variant has: - A unique SKU. - A parent product. - Variant
attributes. - Price. - Active/purchasable state. - Its own inventory
relationship.

Track stock against the variant, not merely the parent product.

## Inventory calculations

Use:

`available = on_hand - reserved`

Do not allow available stock to become negative.

## Inventory operations

Support: - Initial stock. - Controlled stock adjustment. - Availability
checks. - Reservation. - Reservation release. - Stock deduction after
the appropriate business event. - Inventory movement history. -
Low-stock identification.

Every stock-changing operation must: - Be performed through a controlled
service operation. - Be authorized. - Be transaction-safe. - Record a
movement/audit entry with reason and relevant reference. - Prevent
overselling under concurrent requests.

Do not implement stock as an unprotected read, calculate, and write
sequence. Use atomic conditional updates, appropriate locking, or
another concurrency-safe strategy.

Reservations need clear lifecycle rules: when created, when
confirmed/deducted, when released, and what happens when an order is
cancelled or expires. Do not invent an expiry policy without recording
and confirming the chosen business rule.

------------------------------------------------------------------------

# 11. Cart and address rules

## Cart

A cart is not an order.

Support: - Retrieve current customer's cart. - Add a variant. - Update
quantity. - Remove an item. - Calculate display totals. - Validate
active product/variant and quantity.

Cart totals are informational. At checkout, always reload current
product/variant data and recalculate prices and totals on the server.

Never trust a client-supplied unit price, subtotal, discount, tax,
shipping cost, or grand total.

A customer can only access their own cart.

## Addresses

Support: - Create. - List own addresses. - Update. - Delete when
permitted. - Set a default address.

Always verify address ownership.

When creating an order, copy the selected delivery details into an
immutable order-address snapshot. Later edits to the saved address must
not change an existing order.

------------------------------------------------------------------------

# 12. Orders and checkout rules

Orders are a central business capability. Treat checkout as a critical
operation.

## Checkout sequence

1.  Authenticate customer.
2.  Validate the selected delivery address belongs to the customer.
3.  Retrieve the customer's cart from the database.
4.  Confirm cart is not empty.
5.  Recheck that each product is published and each variant is
    active/purchasable.
6.  Read current prices from the database.
7.  Recalculate all totals on the server.
8.  Validate available inventory.
9.  Reserve inventory atomically.
10. Create the order.
11. Create order items with historical product, SKU, quantity, and price
    snapshots.
12. Store the delivery-address snapshot.
13. Create the payment record.
14. Clear or update the purchased cart items.
15. Commit all critical database changes in a transaction.
16. Return the order reference and current status.

If a critical operation fails, roll back the transaction. Do not leave a
partially created order or partially reserved stock.

## Idempotency

Protect checkout against duplicate submissions. Design an idempotency
mechanism with a unique key scoped to the customer/operation and persist
the outcome needed to return a consistent result for retries.

Do not assume disabling a frontend button prevents duplicate requests.

## Order status

Initial order statuses:

-   `PENDING`
-   `CONFIRMED`
-   `PROCESSING`
-   `SHIPPED`
-   `DELIVERED`
-   `CANCELLED`

Validate every transition against an explicit transition policy. Do not
allow arbitrary status assignment.

Cancellation must coordinate with inventory reservation/release and
payment state. Define which actors can cancel and at which stages.

## Customer access

Customers can only view their own orders and request cancellation where
allowed. Admins can view/manage orders according to their role.

## Historical snapshots

Never calculate historical order display using current product prices or
current product names. Use order-item snapshots.

------------------------------------------------------------------------

# 13. Payments and shipping rules

## Initial payment method

The first release supports **Cash on Delivery (COD)**.

Online payment gateways such as Khalti and eSewa are future integrations
unless explicitly approved for a later phase.

## Payment statuses

-   `PENDING`
-   `SUCCESS`
-   `FAILED`
-   `REFUNDED`

Keep payment state separate from order state and shipment state.

For COD: - Creating the order creates a payment record in `PENDING`. -
Do not mark COD as paid merely because the order was placed. - Mark
payment successful only when collection/confirmation is recorded through
an authorized workflow.

For future online gateways: - Verify callback signatures and provider
responses. - Make callback handling idempotent. - Never trust an
unverified frontend success message. - Record provider references and
payment attempts safely. - Do not store card secrets or sensitive
payment credentials.

## Shipment statuses

-   `PENDING`
-   `SHIPPED`
-   `IN_TRANSIT`
-   `DELIVERED`
-   `RETURNED`

Keep shipment status separate from order and payment statuses.

Support shipment records, tracking information, status updates, and
shipment event history. Validate status transitions and record who/what
caused each change.

------------------------------------------------------------------------

# 14. Reviews

Customers may submit product reviews only when eligible under the
approved purchase policy.

Before allowing a review: - Verify the customer owns a qualifying
delivered/purchased order item. - Prevent duplicate reviews if the
business rule allows only one review per customer per product or
variant. - Validate rating and text. - Enforce ownership for
editing/deleting. - Do not trust a client-provided `verifiedPurchase`
flag.

------------------------------------------------------------------------

# 15. API standards

## Versioning

Use global prefix:

`/api/v1`

Configure it centrally in `main.ts`, avoiding repeated hard-coded
prefixes in every controller.

## HTTP behavior

Use appropriate HTTP methods and status codes: - `GET` for reads. -
`POST` for creation/actions. - `PATCH` for partial updates. - `DELETE`
for deletion/archive actions where appropriate.

Use consistent response and error conventions. Do not introduce a global
response wrapper without explaining the trade-offs and confirming
compatibility.

## Validation

-   Configure a global validation pipe deliberately.
-   Reject unexpected fields where appropriate.
-   Transform inputs only when intended.
-   Validate path/query/body values.
-   Use DTOs rather than accepting arbitrary objects.

## Pagination

Product, customer, order, and other potentially large lists must support
pagination and stable sorting. Validate page/limit bounds.

## Swagger

Document: - API tags. - DTO schemas. - Authentication requirements. -
Response codes. - Request and response examples where useful.

Keep Swagger descriptions aligned with actual behavior.

------------------------------------------------------------------------

# 16. Security checklist

Security must be considered in every module, not added only at the end.

-   Hash passwords.
-   Hash refresh tokens at rest.
-   Keep secrets in environment variables.
-   Validate environment variables at startup.
-   Do not commit `.env`.
-   Maintain `.env.example` with placeholders only.
-   Use authentication guards on protected routes.
-   Use role guards for admin routes.
-   Enforce customer ownership in service queries.
-   Validate all input.
-   Avoid mass assignment.
-   Never accept role/status/price/total/stock fields from untrusted
    clients unless the specific admin operation explicitly permits them.
-   Rate-limit login, registration, refresh, and other sensitive
    endpoints.
-   Avoid leaking stack traces or internal database errors to clients.
-   Do not log credentials or tokens.
-   Configure CORS for explicitly approved frontend origins; do not use
    unrestricted origins in production.
-   Use secure cookie settings if refresh tokens are transported in
    cookies.
-   Consider CSRF protections when cookie-based authentication is used.
-   Use safe Prisma queries and parameterized raw SQL only when
    necessary.
-   Preserve audit/history for critical business actions.

------------------------------------------------------------------------

# 17. Testing and quality gates

The project currently uses Vitest. Keep that runner unless the owner
approves a migration.

Use: - Unit tests for service business rules. - HTTP/e2e tests for
routes, guards, validation, and response behavior. - Supertest where
appropriate. - Postman for manual API verification.

## Minimum test expectations

Authentication: - Registration success. - Duplicate email. - Invalid
login. - Password hash not exposed. - Public registration cannot set
ADMIN. - Missing/invalid/expired access token. - Customer denied admin
route. - Refresh rotation. - Reuse of revoked refresh token rejected. -
Logout revocation.

Products: - Public listing excludes unpublished/archived products. -
Admin-only mutations are protected. - Invalid category/variant
references are rejected.

Inventory: - Cannot reserve more than available. - Concurrent checkout
cannot oversell. - Reservation release is correct. - Movement history is
recorded.

Cart/addresses: - Customer cannot access another customer's cart or
address. - Cart quantity validation. - Checkout recalculates prices. -
Address ownership is checked.

Orders/payments/shipping: - Checkout transaction rollback. - Duplicate
checkout idempotency. - Order snapshots remain unchanged after
product/address edits. - Invalid order/payment/shipment transitions are
rejected. - COD starts with pending payment. - Unverified payment
callbacks are rejected.

## Before declaring a task complete

Run the relevant available checks, for example: - TypeScript/build
command configured in the project. - Unit tests. - E2E tests. -
Lint/format checks when configured.

Report failures honestly. Do not hide failing tests or weaken tests just
to get a green result.

------------------------------------------------------------------------

# 18. Development roadmap and required order

Follow this sequence. Do not skip phases or implement later modules
prematurely.

## Phase 0 --- Existing NestJS foundation

-   Inspect the generated files.
-   Understand `main.ts`, `app.module.ts`, controller, and service.
-   Confirm the server starts.
-   Confirm the root endpoint responds.
-   Preserve existing ESM and Vitest setup.

**Exit gate:** server starts and baseline endpoint works.

## Phase 1 --- Project configuration and PostgreSQL

-   Decide/confirm local PostgreSQL installation and database
    credentials.
-   Create the development database.
-   Add environment configuration.
-   Create `.env.example`.
-   Ensure `.env` is ignored by Git.
-   Validate required environment variables.
-   Test database connectivity.

**Exit gate:** application can connect to the intended PostgreSQL
database without exposing credentials.

## Phase 2 --- Prisma foundation

-   Install a Prisma version compatible with the current
    Node/Nest/TypeScript setup.
-   Initialize Prisma.
-   Configure the PostgreSQL datasource according to the installed
    Prisma version.
-   Create a shared Prisma service and module.
-   Connect/disconnect safely with application lifecycle.
-   Create the first migration only after schema review.
-   Verify migration status and database access.

**Exit gate:** Prisma can query the development database and migrations
are reproducible.

## Phase 3 --- Initial user and session data model

-   Design User, Role, account status, and refresh-token/session models.
-   Review fields, relations, uniqueness, indexes, and deletion
    behavior.
-   Create migration.
-   Add safe seed/bootstrap approach for the first ADMIN.
-   Never create an open public admin-registration route.

**Exit gate:** schema and migrations are reviewed and verified.

## Phase 4 --- Authentication and authorization

Implement in small steps: 1. Configuration and password hashing. 2.
Registration. 3. Login. 4. JWT access strategy/guard. 5. Current-user
endpoint. 6. Role metadata/decorator and role guard. 7. Refresh-token
hashing and storage. 8. Refresh-token rotation and reuse handling. 9.
Logout/session revocation. 10. Password change and account-status
checks. 11. Rate limiting and security review. 12. Automated tests and
Postman verification.

**Exit gate:** all authentication acceptance checks pass.

## Phase 5 --- User management

-   Customer profile.
-   Profile update.
-   Account status.
-   Admin customer listing/detail and permitted management.

## Phase 6 --- Categories and products

-   Category CRUD/archive.
-   Product CRUD/archive.
-   Publish/unpublish.
-   Product images metadata.
-   Public catalog listing/detail/search/filter/pagination.

## Phase 7 --- Variants and inventory

-   Variant/SKU management.
-   Inventory initialization and adjustment.
-   Movement history.
-   Atomic reservations and releases.
-   Overselling tests.

## Phase 8 --- Customer addresses and cart

-   Address CRUD/default address.
-   Cart retrieval and item operations.
-   Server-side cart calculations.

## Phase 9 --- Checkout and orders

-   Checkout validation.
-   Idempotency.
-   Atomic stock reservation.
-   Order and order-item snapshots.
-   Customer order history/detail.
-   Cancellation rules and transitions.

## Phase 10 --- Payments

-   COD payment record.
-   Authorized payment-state updates.
-   Payment history.
-   Gateway integration only in a separately approved future phase.

## Phase 11 --- Admin order management and shipping

-   Admin order listing/detail.
-   Validated order transitions.
-   Shipment creation.
-   Tracking and shipment events.
-   Delivery confirmation.

## Phase 12 --- Reviews

-   Purchase eligibility.
-   Review create/update/delete.
-   Ownership and duplicate rules.

## Phase 13 --- Final hardening and deployment

-   Full tests.
-   Security review.
-   Logging and monitoring.
-   Swagger review.
-   Production environment validation.
-   Database backup/migration plan.
-   Deployment documentation.

------------------------------------------------------------------------

# 19. Current task instruction

At the time this file was prepared:

-   NestJS scaffold exists.
-   Dependencies installed successfully.
-   `npm run start:dev` starts successfully.
-   The root GET route is mapped.
-   ESM is selected.
-   Vitest is the generated test runner.
-   PostgreSQL and Prisma have not yet been confirmed as configured.
-   Authentication has not yet been implemented.

**The next task is Phase 1: PostgreSQL and environment configuration,
followed by Phase 2: Prisma foundation.**

Do not start implementing registration/login before the database and
Prisma foundation are working and the user/session schema has been
reviewed.

The agent must first inspect the actual repository and ask the owner for
any missing environment/setup decision. Do not assume PostgreSQL is
installed or invent credentials.

------------------------------------------------------------------------

# 20. Definition of done for every phase

A phase is complete only when:

1.  Its requirements are implemented.
2.  The owner understands the main flow.
3.  Relevant migrations are reviewed and applied successfully, if
    applicable.
4.  Build/type checks pass.
5.  Relevant tests pass.
6.  Manual API verification is documented where applicable.
7.  Security and authorization rules are checked.
8.  No unrelated behavior has been broken.
9.  The agent reports changed files and commands/results.
10. The owner approves moving to the next phase.

**Final rule:** Work as a careful engineering partner and teacher. Make
small, explainable, tested changes. Follow this document and the
approved business requirements. Ask before destructive actions or major
architecture changes.
