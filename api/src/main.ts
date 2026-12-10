import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { setupSwagger } from './setup-swagger';

async function bootstrap() {
  // rawBody lets the Relay webhook verify its HMAC signature over the exact request bytes.
  const app = await NestFactory.create(AppModule, { rawBody: true });
  const logger = new Logger('bootstrap');
  const config = app.get(ConfigService);
  const port = config.get<number>('PORT', 3000);
  const nodeEnv = config.get<string>('NODE_ENV');

  configureApp(app);
  setupSwagger(app);

  await app.listen(port);
  logger.log(
    `Listening on port ${port} (${nodeEnv}, database env ${
      config.get('DB_ENV') ?? nodeEnv
    })`,
  );
}

void bootstrap();
