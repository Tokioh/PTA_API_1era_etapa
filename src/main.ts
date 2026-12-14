import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from './app.module';
import { configureApp, parseCorsOrigins, setupSwagger } from './app.bootstrap';
import { seedInitialData } from './seed-data';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  configureApp(app);
  setupSwagger(app);

  if (process.env.SEED_ON_STARTUP === 'true') {
    await seedInitialData(app);
  }

  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '0.0.0.0';
  await app.listen(port, host);

  const origins = parseCorsOrigins(process.env.CORS_ORIGINS);
  logger.log(`🚀 API TechStore ejecutándose en: http://localhost:${port}/api/v1`);
  logger.log(`🩺 Healthcheck disponible en: http://localhost:${port}/api/v1/health`);
  logger.log(`📚 Documentación Swagger OpenAPI en: http://localhost:${port}/api/docs`);
  logger.log(`🌐 Orígenes CORS permitidos: ${origins.join(', ')}`);
}
bootstrap();
