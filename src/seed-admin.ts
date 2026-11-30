import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from './app.module';
import { UsersService } from './users/users.service';
import { Role } from './common/enums/role.enum';

async function seedAdmin() {
  const logger = new Logger('SeedAdmin');
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const usersService = app.get(UsersService);
    const email = process.env.ADMIN_EMAIL || 'admin@techstore.ec';
    const password = process.env.ADMIN_PASSWORD || 'Admin2026!';
    const name = process.env.ADMIN_NAME || 'Administrador TechStore';

    const existing = await usersService.findByEmailWithPassword(email);
    if (existing) {
      logger.log(`El usuario administrador "${email}" ya existe (rol: ${existing.role}).`);
    } else {
      const admin = await usersService.create({
        name,
        email,
        password,
        role: Role.ADMIN,
      });
      logger.log(`Administrador creado exitosamente: ${admin.email} (ID: ${admin.id})`);
    }
  } finally {
    await app.close();
  }
}

seedAdmin().catch((err) => {
  console.error('Error al ejecutar seed:admin:', err);
  process.exit(1);
});
