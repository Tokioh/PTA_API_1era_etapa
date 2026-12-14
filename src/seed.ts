import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { seedInitialData } from './seed-data';

async function runSeed() {
  const app = await NestFactory.createApplicationContext(AppModule);
  try {
    await seedInitialData(app);
  } finally {
    await app.close();
  }
}

runSeed().catch((err) => {
  console.error('Error al ejecutar seed inicial:', err);
  process.exit(1);
});
