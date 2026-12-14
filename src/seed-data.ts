import { INestApplicationContext, Logger } from '@nestjs/common';
import { UsersService } from './users/users.service';
import { ProductsService } from './products/products.service';
import { Role } from './common/enums/role.enum';
import { CreateProductDto } from './products/dto/create-product.dto';

const DEMO_PRODUCTS: CreateProductDto[] = [
  {
    name: 'Laptop ASUS ROG Strix G16',
    description:
      'Procesador Intel Core i7-13650HX, NVIDIA RTX 4060 8GB, 16GB DDR5, 512GB NVMe SSD, pantalla 165Hz.',
    price: 1499.99,
    stock: 12,
    sku: 'LAP-ASUS-001',
    category: 'Laptops',
    isAvailable: true,
  },
  {
    name: 'Monitor LG UltraGear 27 QHD',
    description:
      'Panel Nano IPS 27 pulgadas, resolución 2560x1440, 165Hz, 1ms GtG, compatible con G-Sync y FreeSync.',
    price: 349.5,
    stock: 18,
    sku: 'MON-LG-027',
    category: 'Monitores',
    isAvailable: true,
  },
  {
    name: 'Teclado Mecánico Keychron K2 Pro',
    description:
      'Layout compacto 75%, switches táctiles hot-swap, retroiluminación RGB, Bluetooth 5.1 y USB-C.',
    price: 119.0,
    stock: 25,
    sku: 'PER-KEY-002',
    category: 'Perifericos',
    isAvailable: true,
  },
  {
    name: 'Mouse Logitech MX Master 3S',
    description:
      'Sensor óptico 8000 DPI, clics silenciosos, rueda electromagnética MagSpeed y carga rápida USB-C.',
    price: 99.99,
    stock: 30,
    sku: 'PER-LOG-003',
    category: 'Perifericos',
    isAvailable: true,
  },
  {
    name: 'SSD Samsung 990 PRO 2TB NVMe',
    description:
      'Almacenamiento PCIe 4.0 M.2 con lectura secuencial hasta 7450 MB/s ideal para estaciones de trabajo.',
    price: 189.9,
    stock: 15,
    sku: 'ALM-SAM-990',
    category: 'Almacenamiento',
    isAvailable: true,
  },
  {
    name: 'Audífonos Sony WH-1000XM5',
    description:
      'Cancelación activa de ruido líder en su categoría, hasta 30 horas de batería y conexión multipunto.',
    price: 379.0,
    stock: 8,
    sku: 'AUD-SON-005',
    category: 'Audio',
    isAvailable: true,
  },
];

/**
 * Crea de forma idempotente el administrador inicial, un cliente demo
 * y un catálogo base de productos si aún no existen en la base de datos.
 */
export async function seedInitialData(
  app: INestApplicationContext,
): Promise<void> {
  const logger = new Logger('SeedData');
  const usersService = app.get(UsersService);
  const productsService = app.get(ProductsService);

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@techstore.ec';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin2026!';
  const adminName = process.env.ADMIN_NAME || 'Administrador TechStore';

  const existingAdmin = await usersService.findByEmailWithPassword(adminEmail);
  if (!existingAdmin) {
    const admin = await usersService.create({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      role: Role.ADMIN,
    });
    logger.log(`Administrador creado: ${admin.email} (rol: ${admin.role})`);
  } else {
    logger.log(`Administrador ya existente: ${existingAdmin.email}`);
  }

  const demoEmail = process.env.DEMO_CUSTOMER_EMAIL || 'cliente@techstore.ec';
  const demoPassword = process.env.DEMO_CUSTOMER_PASSWORD || 'Cliente2026!';
  const demoName = process.env.DEMO_CUSTOMER_NAME || 'Cliente Demo TechStore';

  const existingCustomer =
    await usersService.findByEmailWithPassword(demoEmail);
  if (!existingCustomer) {
    const customer = await usersService.create({
      name: demoName,
      email: demoEmail,
      password: demoPassword,
      role: Role.CUSTOMER,
    });
    logger.log(`Cliente demo creado: ${customer.email} (rol: ${customer.role})`);
  } else {
    logger.log(`Cliente demo ya existente: ${existingCustomer.email}`);
  }

  const existingProducts = await productsService.findAll();
  if (existingProducts.length === 0) {
    for (const productDto of DEMO_PRODUCTS) {
      await productsService.create(productDto);
    }
    logger.log(
      `Catálogo inicial sembrado con ${DEMO_PRODUCTS.length} productos tecnológicos.`,
    );
  } else {
    logger.log(
      `Catálogo ya contiene ${existingProducts.length} producto(s); se omite la siembra inicial.`,
    );
  }
}
