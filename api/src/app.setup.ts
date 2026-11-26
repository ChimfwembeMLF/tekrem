import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as cookieParser from 'cookie-parser';
import helmet from 'helmet';
import * as morgan from 'morgan';

/**
 * HTTP pipeline shared by the server (main.ts) and the e2e tests, so tests exercise exactly
 * what runs in production.
 */
export function configureApp(app: INestApplication): void {
  const config = app.get(ConfigService);

  app.setGlobalPrefix('api/v1');
  app.use(cookieParser());
  app.enableCors({
    origin: config.getOrThrow<string[]>('CORS_ORIGINS'),
    credentials: true,
  });
  app.use(helmet());
  if (config.get<string>('NODE_ENV') !== 'test') {
    app.use(morgan('combined'));
  }
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      // Report every invalid field at once (contracts/api-conventions.md § Errors).
      stopAtFirstError: false,
    }),
  );
}
