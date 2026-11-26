import { Logger, type INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { writeFileSync } from 'fs';
import { join } from 'path';

export function setupSwagger(app: INestApplication): void {
  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT', 3000);
  const appVersion = configService.get<string>('APP_VERSION');

  const documentBuilder = new DocumentBuilder()
    .setTitle('Tekrem ERP API')
    .setDescription(
      'REST API for the Tekrem ERP web client. Conventions (paths, list query, ' +
        'pagination, error shape) are defined in ' +
        'client/specs/002-remove-supabase/contracts/api-conventions.md.',
    )
    .addBearerAuth();

  if (appVersion) {
    documentBuilder.setVersion(appVersion);
  }

  const document = SwaggerModule.createDocument(app, documentBuilder.build());

  const logger = new Logger('Swagger');
  // swagger.json is the committed API contract (Constitution IV); tests must not rewrite it.
  if (configService.get<string>('NODE_ENV') !== 'test') {
    const swaggerPath = join(process.cwd(), 'swagger.json');
    writeFileSync(swaggerPath, JSON.stringify(document, null, 2), {
      encoding: 'utf8',
    });
    logger.log(`Swagger JSON written to: ${swaggerPath}`);
  }

  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  logger.log(`Documentation: http://localhost:${port}/api/docs`);
}
