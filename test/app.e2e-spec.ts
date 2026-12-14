import { randomUUID } from 'crypto';
import { INestApplication } from '@nestjs/common';
import { ExpressAdapter } from '@nestjs/platform-express';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as supertestModule from 'supertest';
const request = (
  (supertestModule as unknown as { default?: typeof supertestModule }).default ??
  supertestModule
) as typeof supertestModule;
import { AppController } from '../src/app.controller';
import { AppService } from '../src/app.service';
import { configureApp, setupSwagger } from '../src/app.bootstrap';
import { AuthController } from '../src/auth/auth.controller';
import { AuthService } from '../src/auth/auth.service';
import { JwtStrategy } from '../src/auth/strategies/jwt.strategy';
import { UsersController } from '../src/users/users.controller';
import { UsersService } from '../src/users/users.service';
import { User } from '../src/users/entities/user.entity';
import { ProductsController } from '../src/products/products.controller';
import { ProductsService } from '../src/products/products.service';
import { Product } from '../src/products/entities/product.entity';
import { OrdersController } from '../src/orders/orders.controller';
import { OrdersService } from '../src/orders/orders.service';
import { Order } from '../src/orders/entities/order.entity';
import { JwtAuthGuard } from '../src/common/guards/jwt-auth.guard';
import { RolesGuard } from '../src/common/guards/roles.guard';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { ResponseTransformInterceptor } from '../src/common/interceptors/response-transform.interceptor';
import { Role } from '../src/common/enums/role.enum';
import { OrderStatus } from '../src/orders/enums/order-status.enum';

function createInMemoryRepository<T extends { id?: string; createdAt?: Date; updatedAt?: Date }>() {
  const store: T[] = [];

  const matchesWhere = (item: T, where?: Record<string, unknown>): boolean => {
    if (!where) return true;
    return Object.entries(where).every(
      ([key, value]) => (item as Record<string, unknown>)[key] === value,
    );
  };

  return {
    store,
    create: jest.fn((data: Partial<T>) => ({ ...data }) as T),
    save: jest.fn(async (entity: T) => {
      const now = new Date();
      const idx = entity.id ? store.findIndex((i) => i.id === entity.id) : -1;
      if (idx >= 0) {
        const updated = { ...store[idx], ...entity, updatedAt: now };
        store[idx] = updated;
        return { ...updated };
      }
      const created = {
        ...entity,
        id: entity.id || randomUUID(),
        createdAt: entity.createdAt || now,
        updatedAt: now,
      } as T;
      store.push(created);
      return { ...created };
    }),
    find: jest.fn(async (options?: { where?: Record<string, unknown> }) => {
      return store
        .filter((item) => matchesWhere(item, options?.where))
        .map((item) => ({ ...item }));
    }),
    findOne: jest.fn(async (options?: { where?: Record<string, unknown> }) => {
      const found = store.find((item) => matchesWhere(item, options?.where));
      return found ? { ...found } : null;
    }),
    merge: jest.fn((target: T, partial: Partial<T>) => ({
      ...target,
      ...partial,
    })),
    remove: jest.fn(async (entity: T) => {
      const idx = store.findIndex((i) => i.id === entity.id);
      if (idx >= 0) store.splice(idx, 1);
      return entity;
    }),
  };
}

describe('TechStore API - Flujos HTTP Críticos (E2E)', () => {
  let app: INestApplication;
  let usersService: UsersService;
  let adminToken: string;
  let customerAToken: string;
  let customerBToken: string;
  let createdProductId: string;
  let createdOrderId: string;

  const userRepo = createInMemoryRepository<User>();
  const productRepo = createInMemoryRepository<Product>();
  const orderRepo = createInMemoryRepository<Order>();

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        PassportModule.register({ defaultStrategy: 'jwt' }),
        JwtModule.registerAsync({
          imports: [ConfigModule],
          inject: [ConfigService],
          useFactory: () => ({
            secret: 'test-e2e-jwt-secret',
            signOptions: { expiresIn: '1h' },
          }),
        }),
      ],
      controllers: [
        AppController,
        AuthController,
        UsersController,
        ProductsController,
        OrdersController,
      ],
      providers: [
        AppService,
        UsersService,
        AuthService,
        ProductsService,
        OrdersService,
        JwtStrategy,
        {
          provide: ConfigService,
          useValue: {
            get: (key: string, defaultVal?: string) =>
              key === 'JWT_SECRET' ? 'test-e2e-jwt-secret' : defaultVal,
          },
        },
        { provide: getRepositoryToken(User), useValue: userRepo },
        { provide: getRepositoryToken(Product), useValue: productRepo },
        { provide: getRepositoryToken(Order), useValue: orderRepo },
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
        { provide: APP_FILTER, useClass: AllExceptionsFilter },
        { provide: APP_INTERCEPTOR, useClass: ResponseTransformInterceptor },
      ],
    }).compile();

    process.env.CORS_ORIGINS =
      'http://localhost:5173,https://techstore-web.onrender.com';

    app = moduleFixture.createNestApplication(new ExpressAdapter());
    configureApp(app);
    setupSwagger(app);
    await app.init();

    usersService = moduleFixture.get<UsersService>(UsersService);

    // Seed inicial de administrador para pruebas de roles
    await usersService.create({
      name: 'Administrador TechStore',
      email: 'admin@techstore.ec',
      password: 'Admin2026!',
      role: Role.ADMIN,
    });
  });

  afterAll(async () => {
    await app.close();
  });

  describe('1. Estado de la API y Swagger OpenAPI', () => {
    it('GET /api/v1 debe responder con formato estandarizado del interceptor global', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1')
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.statusCode).toBe(200);
      expect(res.body.data).toBe('Hello World!');
      expect(res.body.path).toBe('/api/v1');
      expect(res.body.timestamp).toBeDefined();
    });

    it('GET /api/v1/health debe responder 200 con metadatos operativos', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/health')
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('ok');
      expect(res.body.data.version).toBe('4.0.0');
    });

    it('CORS por variable de entorno debe permitir orígenes autorizados y bloquear no autorizados', async () => {
      const allowedRes = await request(app.getHttpServer())
        .get('/api/v1/health')
        .set('Origin', 'http://localhost:5173')
        .expect(200);

      expect(allowedRes.headers['access-control-allow-origin']).toBe(
        'http://localhost:5173',
      );
      expect(allowedRes.headers['access-control-allow-credentials']).toBe(
        'true',
      );

      const blockedRes = await request(app.getHttpServer())
        .get('/api/v1/health')
        .set('Origin', 'https://evil-domain.example')
        .expect(200);

      expect(blockedRes.headers['access-control-allow-origin']).toBeUndefined();
    });

    it('GET /api/docs-json debe publicar especificación OpenAPI con Bearer auth y endpoints', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/docs-json')
        .expect(200);

      expect(res.body.info.title).toContain('TechStore API');
      expect(res.body.info.version).toBe('4.0.0');
      expect(Array.isArray(res.body.servers)).toBe(true);
      expect(res.body.servers.length).toBeGreaterThanOrEqual(2);
      expect(res.body.components.securitySchemes['JWT-auth']).toBeDefined();
      expect(res.body.paths['/api/v1/health']).toBeDefined();
      expect(res.body.paths['/api/v1/auth/login']).toBeDefined();
      expect(res.body.paths['/api/v1/products']).toBeDefined();
      expect(res.body.paths['/api/v1/orders']).toBeDefined();
    });
  });

  describe('2. Validación inválida (DTO + AllExceptionsFilter)', () => {
    it('POST /api/v1/auth/register con datos inválidos debe retornar 400 con formato uniforme', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({
          name: 'A',
          email: 'correo-no-valido',
          password: '123',
          campoNoPermitido: true,
        })
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.statusCode).toBe(400);
      expect(res.body.error).toBe('Bad Request');
      expect(Array.isArray(res.body.message)).toBe(true);
      expect(res.body.path).toBe('/api/v1/auth/register');
      expect(res.body.timestamp).toBeDefined();
    });
  });

  describe('3. Registro y Login JWT', () => {
    it('POST /api/v1/auth/register crea clientes con rol customer y retorna token JWT', async () => {
      const resA = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({
          name: 'Cliente Uno',
          email: 'cliente.uno@techstore.ec',
          password: 'Cliente2026!',
        })
        .expect(201);

      expect(resA.body.success).toBe(true);
      expect(resA.body.data.user.role).toBe(Role.CUSTOMER);
      expect(resA.body.data.access_token).toBeTruthy();
      customerAToken = resA.body.data.access_token;

      const resB = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({
          name: 'Cliente Dos',
          email: 'cliente.dos@techstore.ec',
          password: 'Cliente2026!',
        })
        .expect(201);

      customerBToken = resB.body.data.access_token;
    });

    it('POST /api/v1/auth/login autentica al administrador y rechaza contraseña errónea', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          email: 'admin@techstore.ec',
          password: 'WrongPassword!',
        })
        .expect(401);

      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          email: 'admin@techstore.ec',
          password: 'Admin2026!',
        })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.user.role).toBe(Role.ADMIN);
      expect(res.body.data.access_token).toBeTruthy();
      adminToken = res.body.data.access_token;
    });
  });

  describe('4. Rutas protegidas sin token (401 Unauthorized)', () => {
    it('debe rechazar con 401 el acceso sin token a /auth/profile, /products (POST), /orders y /users', async () => {
      const profileRes = await request(app.getHttpServer())
        .get('/api/v1/auth/profile')
        .expect(401);
      expect(profileRes.body.success).toBe(false);
      expect(profileRes.body.statusCode).toBe(401);

      await request(app.getHttpServer())
        .post('/api/v1/products')
        .send({ name: 'Sin Token', price: 100, stock: 2, sku: 'NO-TOK-01' })
        .expect(401);

      await request(app.getHttpServer()).get('/api/v1/orders').expect(401);
      await request(app.getHttpServer()).get('/api/v1/users').expect(401);
    });
  });

  describe('5. Control de acceso por roles (RolesGuard - 403 vs 201/200)', () => {
    it('CUSTOMER recibe 403 Forbidden en endpoints exclusivos de ADMIN', async () => {
      const resProduct = await request(app.getHttpServer())
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${customerAToken}`)
        .send({
          name: 'Teclado Mecánico Keychron',
          price: 120,
          stock: 15,
          sku: 'TEC-KEY-001',
        })
        .expect(403);

      expect(resProduct.body.success).toBe(false);
      expect(resProduct.body.statusCode).toBe(403);

      await request(app.getHttpServer())
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${customerAToken}`)
        .expect(403);
    });

    it('ADMIN puede acceder a /users y crear productos en /products', async () => {
      const usersRes = await request(app.getHttpServer())
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(usersRes.body.data.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe('6. Operación CRUD crítica de Productos y filtros de consulta', () => {
    it('POST /api/v1/products valida DTO inválido incluso con rol ADMIN (400)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'L',
          price: -50,
          stock: -1,
          sku: 'sku invalido!',
        })
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.statusCode).toBe(400);
    });

    it('POST -> GET (con query params) -> GET /:id -> PATCH /:id en /api/v1/products', async () => {
      // CREATE
      const createRes = await request(app.getHttpServer())
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Laptop ASUS ROG Strix G16',
          description: 'Intel Core i7, RTX 4060, 16GB RAM',
          price: 1499.99,
          stock: 10,
          sku: 'LAP-ASUS-001',
          category: 'Laptops',
          isAvailable: true,
        })
        .expect(201);

      createdProductId = createRes.body.data.id;
      expect(createdProductId).toBeDefined();

      // READ ALL con filtros (público)
      const listRes = await request(app.getHttpServer())
        .get('/api/v1/products?category=Laptops&search=ASUS&isAvailable=true')
        .expect(200);

      expect(listRes.body.data).toHaveLength(1);
      expect(listRes.body.data[0].sku).toBe('LAP-ASUS-001');

      // READ ONE (público)
      const oneRes = await request(app.getHttpServer())
        .get(`/api/v1/products/${createdProductId}`)
        .expect(200);
      expect(oneRes.body.data.name).toBe('Laptop ASUS ROG Strix G16');

      // UPDATE (ADMIN)
      const patchRes = await request(app.getHttpServer())
        .patch(`/api/v1/products/${createdProductId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ price: 1399.99, stock: 8 })
        .expect(200);

      expect(patchRes.body.data.price).toBe(1399.99);
      expect(patchRes.body.data.stock).toBe(8);
    });
  });

  describe('7. Protección de recursos propios (Orders ownership + stock)', () => {
    it('CUSTOMER A crea un pedido, descuenta stock y CUSTOMER B recibe 403 al intentar acceder/modificar/eliminar', async () => {
      const orderRes = await request(app.getHttpServer())
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${customerAToken}`)
        .send({
          productId: createdProductId,
          quantity: 2,
          notes: 'Entrega oficina Manta',
        })
        .expect(201);

      createdOrderId = orderRes.body.data.id;
      expect(orderRes.body.data.total).toBe(2799.98);
      expect(orderRes.body.data.status).toBe(OrderStatus.PENDING);

      // Verificar descuento de stock (8 -> 6)
      const prodAfterOrder = await request(app.getHttpServer())
        .get(`/api/v1/products/${createdProductId}`)
        .expect(200);
      expect(prodAfterOrder.body.data.stock).toBe(6);

      // CUSTOMER B no puede ver, editar ni eliminar el pedido de CUSTOMER A
      await request(app.getHttpServer())
        .get(`/api/v1/orders/${createdOrderId}`)
        .set('Authorization', `Bearer ${customerBToken}`)
        .expect(403);

      await request(app.getHttpServer())
        .patch(`/api/v1/orders/${createdOrderId}`)
        .set('Authorization', `Bearer ${customerBToken}`)
        .send({ notes: 'Hackeo ajeno' })
        .expect(403);

      await request(app.getHttpServer())
        .delete(`/api/v1/orders/${createdOrderId}`)
        .set('Authorization', `Bearer ${customerBToken}`)
        .expect(403);

      // CUSTOMER A no puede auto-confirmar su pedido (solo ADMIN)
      await request(app.getHttpServer())
        .patch(`/api/v1/orders/${createdOrderId}`)
        .set('Authorization', `Bearer ${customerAToken}`)
        .send({ status: OrderStatus.CONFIRMED })
        .expect(403);

      // CUSTOMER A sí puede actualizar las notas de su propio pedido
      const ownPatch = await request(app.getHttpServer())
        .patch(`/api/v1/orders/${createdOrderId}`)
        .set('Authorization', `Bearer ${customerAToken}`)
        .send({ notes: 'Entregar después de las 15:00' })
        .expect(200);
      expect(ownPatch.body.data.notes).toBe('Entregar después de las 15:00');

      // CUSTOMER A elimina su pedido pendiente y se repone el stock (6 -> 8)
      await request(app.getHttpServer())
        .delete(`/api/v1/orders/${createdOrderId}`)
        .set('Authorization', `Bearer ${customerAToken}`)
        .expect(200);

      const prodAfterDelete = await request(app.getHttpServer())
        .get(`/api/v1/products/${createdProductId}`)
        .expect(200);
      expect(prodAfterDelete.body.data.stock).toBe(8);
    });

    it('ADMIN elimina el producto y la consulta posterior retorna 404 Not Found', async () => {
      await request(app.getHttpServer())
        .delete(`/api/v1/products/${createdProductId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const notFoundRes = await request(app.getHttpServer())
        .get(`/api/v1/products/${createdProductId}`)
        .expect(404);

      expect(notFoundRes.body.success).toBe(false);
      expect(notFoundRes.body.statusCode).toBe(404);
    });
  });
});
