// import {
//   BadRequestException,
//   ValidationPipe,
//   type ValidationError,
// } from '@nestjs/common';
// import { NestFactory, Reflector } from '@nestjs/core';

// import { AppModule } from './app.module.js';
// import { HttpExceptionFilter, ResponseInterceptor } from './response.js';

// /**
//  * Turns class-validator errors into one human-readable message. A problem with
//  * a real field (missing/invalid fullName) is reported before an unknown field
//  * (such as `name`), because fixing the real field is what the user needs.
//  */
// function toValidationMessage(errors: ValidationError[]): string {
//   const isUnknownField = (error: ValidationError) =>
//     error.constraints?.whitelistValidation !== undefined;

//   const fieldError = errors.find((error) => !isUnknownField(error));
//   if (fieldError) {
//     // class-validator lists failed rules bottom-up, so the last one is the
//     // top-most decorator in the DTO: the required/type check comes before
//     // length checks (a missing fullName fails both, but "not valid" is right).
//     return (
//       Object.values(fieldError.constraints ?? {}).at(-1) ??
//       'Invalid request data.'
//     );
//   }

//   const unknownField = errors.find(isUnknownField);
//   return unknownField
//     ? `The field "${unknownField.property}" is not allowed.`
//     : 'Invalid request data.';
// }

// async function bootstrap() {
//   const app = await NestFactory.create(AppModule);

//   app.setGlobalPrefix('api');
//   app.useGlobalPipes(
//     new ValidationPipe({
//       whitelist: true, // strip properties without validation decorators
//       forbidNonWhitelisted: true, // ...and reject the request if any are sent
//       transform: true, // run @Transform and return DTO class instances
//       exceptionFactory: (errors) =>
//         new BadRequestException(toValidationMessage(errors)),
//     }),
//   );
//   app.useGlobalInterceptors(new ResponseInterceptor(app.get(Reflector)));
//   app.useGlobalFilters(new HttpExceptionFilter());

//   await app.listen(process.env.PORT ?? 8008, '0.0.0.0');
// }
// await bootstrap();

import {
  BadRequestException,
  ValidationPipe,
  type ValidationError,
} from '@nestjs/common';
import { NestFactory, Reflector } from '@nestjs/core';

import { AppModule } from './app.module.js';
import { HttpExceptionFilter, ResponseInterceptor } from './response.js';

function toValidationMessage(errors: ValidationError[]): string {
  const isUnknownField = (error: ValidationError) =>
    error.constraints?.whitelistValidation !== undefined;

  const fieldError = errors.find((error) => !isUnknownField(error));

  if (fieldError) {
    return (
      Object.values(fieldError.constraints ?? {}).at(-1) ??
      'Invalid request data.'
    );
  }

  const unknownField = errors.find(isUnknownField);

  return unknownField
    ? `The field "${unknownField.property}" is not allowed.`
    : 'Invalid request data.';
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable CORS for React frontend
  app.enableCors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  app.setGlobalPrefix('api');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: (errors) =>
        new BadRequestException(toValidationMessage(errors)),
    }),
  );

  app.useGlobalInterceptors(new ResponseInterceptor(app.get(Reflector)));

  app.useGlobalFilters(new HttpExceptionFilter());

  await app.listen(process.env.PORT ?? 8008, '0.0.0.0');
}

await bootstrap();
