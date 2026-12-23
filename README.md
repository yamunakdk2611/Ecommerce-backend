<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

Requires Node.js 22.12 or newer and PostgreSQL.

1. Install dependencies:

   ```bash
   npm ci
   ```

2. Create the databases. Connect with `psql -U postgres` and run:

   ```sql
   CREATE ROLE ecommerce_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;
   \password ecommerce_app

   CREATE DATABASE ecommerce_db;
   GRANT CONNECT, CREATE, TEMPORARY ON DATABASE ecommerce_db TO ecommerce_app;

   \connect ecommerce_db
   GRANT USAGE, CREATE ON SCHEMA public TO ecommerce_app;
   ```

3. Copy `.env.example` to `.env` and fill in `DATABASE_URL`, `JWT_SECRET` and `ADMIN_SETUP_KEY`. Never commit `.env`.

4. Generate Prisma Client:

   ```bash
   npx prisma generate
   ```

   The generated code in `src/generated/prisma` is not stored in Git, so the project does not build without this step. Run it again whenever `prisma/schema.prisma` changes.

5. Check the installation:

   ```bash
   npm run build
   npm run lint
   ```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Authentication, products, and checkout API

All routes use the `/api` prefix and return
`{ "success": boolean, "statusCode": number, "message": string, "data": ... }`.
Send access tokens as `Authorization: Bearer <accessToken>`.

### Authentication

- `POST /api/auth/register` accepts `fullName`, `email`, `phone`, and
  `password`; it always creates a `CUSTOMER`.
- `POST /api/auth/admin-setup` accepts those fields plus `setupKey`. It
  creates the first `ADMIN` only when `setupKey` matches `ADMIN_SETUP_KEY`.
- `POST /api/auth/login` accepts `email` and `password`, and returns
  `accessToken`, `tokenType`, and safe user data.
- `GET /api/auth/me` returns the authenticated user's safe profile.

### Products

- Every product endpoint requires a bearer token; without one, or with an
  invalid or expired one, the response is `401`.
- `GET /api/products` and `GET /api/products/:id` allow both ADMIN and
  CUSTOMER. ADMIN sees all products, including archived ones; CUSTOMER sees
  active products only.
- `POST /api/products`, `PATCH /api/products/:id`, and
  `DELETE /api/products/:id` require an ADMIN bearer token. `DELETE` removes the
  product permanently. A product that is part of an existing order cannot be
  deleted (`409 Conflict`), so order history stays intact; deactivate it with
  `PATCH { "isActive": false }` instead.
- Product create/update data uses `name`, `description` (optional), `price`
  (decimal string), `stock` (non-negative integer), and for updates `isActive`.

### Customer checkout

`POST /api/orders/checkout` requires a CUSTOMER bearer token. Send an
`idempotencyKey` (UUID v4) and one or more `items` containing `productId` and
positive integer `quantity`. The server reads current product prices, reduces
stock atomically, records immutable item/price snapshots, and creates a COD
payment with `PENDING` status in one database transaction. Repeating the same
key and request returns the original order; reusing the key with a different
request returns `409 Conflict`.

To run the new schema migration against a dedicated development/test database:

```bash
npx prisma migrate deploy
npm run start:dev
```

Do not run the migration against a production database as part of local
verification. Use a disposable database and test ADMIN credentials for the
ADMIN-only routes.

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Observability

In production applications, observability is essential for understanding how your system behaves, detecting issues early, and maintaining reliable performance.

[NestJS Observe](https://observe.nestjs.com) automatically instruments your NestJS application, giving you deep visibility into your system with minimal setup:

- **Distributed tracing:** Follow requests across services and understand how they flow through your system.
- **Waterfall analysis:** Visualize request execution and identify slow operations, bottlenecks, and unexpected delays.
- **Performance analysis:** Analyze application performance in real time and quickly pinpoint areas that need optimization.
- **Metrics:** Track key application and infrastructure metrics to understand system health and performance trends.
- **Logging:** Centralize and correlate logs with traces and other telemetry to make debugging easier.
- **Error tracking:** Detect errors quickly and investigate their root causes with the surrounding context.
- **SLA monitoring:** Track service-level objectives and identify when your application is approaching or exceeding defined thresholds.
- **Alarms and alerts:** Set up alerts for critical errors, performance degradation, SLA violations, and other anomalies so your team can react quickly.

To add it to this project, run this and approve the code it prints at [observe.nestjs.com/link](https://observe.nestjs.com/link) - signing up for free if you have no account:

```bash
$ npx @nestjs/observe link
```

It installs `@nestjs/observe`, wires it into `AppModule` and `main.ts`, and writes the app key and secret into `.env`, which every `nest start` script (`start`, `start:dev`, `start:debug`) then loads. In production, set `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` in the environment instead.

Or do it by hand:

```bash
$ npm install @nestjs/observe
```

Then follow the [setup guide](https://docs.nestjs.com/observability/sdk) - it takes a single import and an app key.

The free plan needs no payment details and covers 300,000 events a month. You can also browse the [live demo](https://www.observe-demo.nestjs.com/dashboard) first - the whole dashboard over a busy service's data, with nothing to install.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Auto-instrument your application with [NestJS Observe](https://observe.nestjs.com). Distributed tracing, metrics, and logging made easy. Error tracking and performance monitoring for your NestJS applications.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
