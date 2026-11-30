import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from './app.module';
import { configureApp, setupSwagger } from './app.bootstrap';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  configureApp(app);
  setupSwagger(app);

  const port = process.env.PORT || 3000;
  await app.listen(port);
  logger.log(`🚀 API TechStore ejecutándose en: http://localhost:${port}/api/v1`);
  logger.log(`📚 Documentación Swagger OpenAPI en: http://localhost:${port}/api/docs`);
}
bootstrap();
