import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/**
 * Aplica la configuración transversal de la aplicación (prefijo global,
 * ValidationPipe y CORS). Compartida entre main.ts y las pruebas E2E.
 */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api/v1');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  app.enableCors();
}

/**
 * Configura y publica la documentación Swagger OpenAPI 3 en /api/docs.
 */
export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('TechStore API - Backend NestJS')
    .setDescription(
      'API REST modular para comercio electrónico de tecnología (Etapa 3: Autorización por roles, protección de recursos propios, manejo transversal de errores/respuestas y documentación OpenAPI).\n\n' +
        '**Roles disponibles:**\n' +
        '- `admin`: gestión completa del catálogo de productos, usuarios y todos los pedidos.\n' +
        '- `customer`: consulta pública de catálogo y gestión exclusiva de sus propios pedidos.\n\n' +
        '**Uso de autenticación:** inicia sesión en `POST /api/v1/auth/login`, copia `data.access_token` y pégalo en el botón **Authorize**.',
    )
    .setVersion('3.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Introduce el token JWT obtenido en /api/v1/auth/login',
        in: 'header',
      },
      'JWT-auth',
    )
    .addTag('Health', 'Estado general de la API')
    .addTag('Auth', 'Registro, inicio de sesión JWT y perfil autenticado')
    .addTag('Users', 'Administración de usuarios y roles (Solo ADMIN)')
    .addTag('Products', 'Catálogo e inventario de productos tecnológicos')
    .addTag('Orders', 'Pedidos de clientes con control de stock y propiedad')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });
}
