import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ProductsService } from './products.service';
import { Product } from './entities/product.entity';

describe('ProductsService (Unit)', () => {
  let service: ProductsService;
  let productRepository: Record<string, jest.Mock>;

  const mockProduct: Product = {
    id: 'e4b8a2c1-8d3f-4e9a-9b1c-7d5a3e2f1b0a',
    name: 'Laptop ASUS ROG Strix G16',
    description: 'Intel Core i7, RTX 4060, 16GB RAM',
    price: 1499.99,
    stock: 10,
    sku: 'LAP-ASUS-001',
    category: 'Laptops',
    isAvailable: true,
    createdAt: new Date('2026-11-01T10:00:00Z'),
    updatedAt: new Date('2026-11-01T10:00:00Z'),
  };

  beforeEach(async () => {
    productRepository = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      merge: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        {
          provide: getRepositoryToken(Product),
          useValue: productRepository,
        },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
  });

  it('debe crear un producto cuando el SKU y nombre son únicos', async () => {
    productRepository.findOne.mockResolvedValue(null);
    productRepository.create.mockReturnValue(mockProduct);
    productRepository.save.mockResolvedValue(mockProduct);

    const result = await service.create({
      name: mockProduct.name,
      description: mockProduct.description,
      price: mockProduct.price,
      stock: mockProduct.stock,
      sku: mockProduct.sku,
      category: mockProduct.category,
      isAvailable: true,
    });

    expect(result).toEqual(mockProduct);
    expect(productRepository.save).toHaveBeenCalledWith(mockProduct);
  });

  it('debe lanzar BadRequestException si el SKU ya existe', async () => {
    productRepository.findOne.mockResolvedValueOnce(mockProduct);

    await expect(
      service.create({
        name: 'Otro Producto',
        price: 500,
        stock: 5,
        sku: 'LAP-ASUS-001',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(productRepository.save).not.toHaveBeenCalled();
  });

  it('debe lanzar BadRequestException si el nombre del producto ya existe', async () => {
    productRepository.findOne
      .mockResolvedValueOnce(null) // SKU libre
      .mockResolvedValueOnce(mockProduct); // Nombre duplicado

    await expect(
      service.create({
        name: mockProduct.name,
        price: 1200,
        stock: 3,
        sku: 'LAP-ASUS-999',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('debe filtrar productos por categoría, búsqueda y disponibilidad', async () => {
    const secondProduct: Product = {
      ...mockProduct,
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Mouse Logitech MX Master 3S',
      sku: 'MOU-LOG-002',
      category: 'Accesorios',
      isAvailable: false,
    };
    productRepository.find.mockResolvedValue([mockProduct, secondProduct]);

    const filtered = await service.findAll({
      category: 'laptops',
      search: 'asus',
      isAvailable: true,
    });

    expect(filtered).toHaveLength(1);
    expect(filtered[0].sku).toBe('LAP-ASUS-001');
  });

  it('debe lanzar NotFoundException al consultar un ID inexistente', async () => {
    productRepository.findOne.mockResolvedValue(null);

    await expect(
      service.findOne('00000000-0000-4000-8000-000000000000'),
    ).rejects.toThrow(NotFoundException);
  });

  it('debe impedir actualizar a un SKU ya usado por otro producto', async () => {
    productRepository.findOne
      .mockResolvedValueOnce(mockProduct) // findOne(id)
      .mockResolvedValueOnce({ ...mockProduct, id: 'other-id', sku: 'SKU-DUP' }); // existingSku

    await expect(
      service.update(mockProduct.id, { sku: 'SKU-DUP' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('debe eliminar un producto existente y retornar mensaje de confirmación', async () => {
    productRepository.findOne.mockResolvedValue(mockProduct);
    productRepository.remove.mockResolvedValue(mockProduct);

    const result = await service.remove(mockProduct.id);

    expect(result.id).toBe(mockProduct.id);
    expect(result.message).toContain('eliminado exitosamente');
    expect(productRepository.remove).toHaveBeenCalledWith(mockProduct);
  });
});
