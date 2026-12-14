import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

const DEFAULT_CORS_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:4173',
  'http://localhost:8080',
  'http://localhost:3000',
];

/**
 * Normaliza una lista de orígenes CORS separados por coma desde variables de entorno.
 */
export function parseCorsOrigins(rawOrigins?: string): string[] {
  if (!rawOrigins || rawOrigins.trim() === '') {
    return DEFAULT_CORS_ORIGINS;
  }

  return rawOrigins
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin.length > 0);
}

/**
 * Aplica la configuración transversal de la aplicación (prefijo global,
 * ValidationPipe y CORS gobernado por variables de entorno).
 * Compartida entre main.ts y las pruebas E2E.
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

  const allowedOrigins = parseCorsOrigins(process.env.CORS_ORIGINS);
  const allowAll = allowedOrigins.includes('*');

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      // Permitir peticiones sin cabecera Origin (Postman, curl, Swagger local, Supertest)
      if (!origin || allowAll) {
        callback(null, true);
        return;
      }

      const normalized = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes(normalized)) {
        callback(null, true);
        return;
      }

      callback(null, false);
    },
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    credentials: true,
  });
}

/**
 * Configura y publica la documentación Swagger OpenAPI 3 en /api/docs.
 */
export function setupSwagger(app: INestApplication): void {
  const port = process.env.PORT || '3000';
  const localUrl = process.env.APP_URL || `http://localhost:${port}`;
  const prodUrl =
    process.env.PRODUCTION_API_URL || 'https://techstore-api.onrender.com';

  const builder = new DocumentBuilder()
    .setTitle('TechStore API - Backend NestJS')
    .setDescription(
      'API REST modular para comercio electrónico de tecnología (Etapa 4: Integración web React+Vite+TS, CORS por variables de entorno, Docker Compose, CI con GitHub Actions y despliegue).\n\n' +
        '**Roles disponibles:**\n' +
        '- `admin`: gestión completa del catálogo de productos, usuarios y todos los pedidos.\n' +
        '- `customer`: consulta pública de catálogo y gestión exclusiva de sus propios pedidos.\n\n' +
        '**Uso de autenticación:** inicia sesión en `POST /api/v1/auth/login`, copia `data.access_token` y pégalo en el botón **Authorize**.\n\n' +
        '**CORS:** configurado dinámicamente mediante la variable de entorno `CORS_ORIGINS`.',
    )
    .setVersion('4.0.0')
    .addServer(localUrl, 'Entorno Local / Contenedor')
    .addServer(prodUrl, 'Entorno de Producción')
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
    .addTag('Health', 'Estado general y monitoreo de la API')
    .addTag('Auth', 'Registro, inicio de sesión JWT y perfil autenticado')
    .addTag('Users', 'Administración de usuarios y roles (Solo ADMIN)')
    .addTag('Products', 'Catálogo e inventario de productos tecnológicos')
    .addTag('Orders', 'Pedidos de clientes con control de stock y propiedad');

  const config = builder.build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });
}
