import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { Order } from './entities/order.entity';
import { Product } from '../products/entities/product.entity';
import { OrderStatus } from './enums/order-status.enum';
import { Role } from '../common/enums/role.enum';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';

describe('OrdersService (Unit)', () => {
  let service: OrdersService;
  let orderRepository: Record<string, jest.Mock>;
  let productRepository: Record<string, jest.Mock>;

  const customerA: AuthenticatedUser = {
    id: '11111111-1111-4111-8111-111111111111',
    email: 'clienteA@techstore.ec',
    name: 'Cliente A',
    role: Role.CUSTOMER,
  };

  const customerB: AuthenticatedUser = {
    id: '22222222-2222-4222-8222-222222222222',
    email: 'clienteB@techstore.ec',
    name: 'Cliente B',
    role: Role.CUSTOMER,
  };

  const adminUser: AuthenticatedUser = {
    id: '99999999-9999-4999-8999-999999999999',
    email: 'admin@techstore.ec',
    name: 'Admin',
    role: Role.ADMIN,
  };

  const baseProduct = (): Product => ({
    id: 'e4b8a2c1-8d3f-4e9a-9b1c-7d5a3e2f1b0a',
    name: 'Monitor LG UltraGear 27"',
    description: '144Hz IPS QHD',
    price: 350.5,
    stock: 5,
    sku: 'MON-LG-001',
    category: 'Monitores',
    isAvailable: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const baseOrder = (overrides: Partial<Order> = {}): Order => ({
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    userId: customerA.id,
    user: undefined as any,
    productId: 'e4b8a2c1-8d3f-4e9a-9b1c-7d5a3e2f1b0a',
    product: baseProduct(),
    quantity: 2,
    unitPrice: 350.5,
    total: 701,
    status: OrderStatus.PENDING,
    notes: 'Pedido inicial',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  beforeEach(async () => {
    orderRepository = {
      find: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn((data) => ({ id: 'new-order-id', ...data })),
      save: jest.fn((entity) => Promise.resolve(entity)),
      remove: jest.fn((entity) => Promise.resolve(entity)),
    };

    productRepository = {
      findOne: jest.fn(),
      save: jest.fn((entity) => Promise.resolve(entity)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: getRepositoryToken(Order), useValue: orderRepository },
        { provide: getRepositoryToken(Product), useValue: productRepository },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
  });

  it('debe crear un pedido, calcular el total y descontar stock del producto', async () => {
    const product = baseProduct();
    productRepository.findOne.mockResolvedValue(product);

    const created = await service.create(
      { productId: product.id, quantity: 2, notes: 'Envío urgente' },
      customerA,
    );

    expect(product.stock).toBe(3);
    expect(productRepository.save).toHaveBeenCalledWith(product);
    expect(created.total).toBe(701);
    expect(created.userId).toBe(customerA.id);
    expect(created.status).toBe(OrderStatus.PENDING);
  });

  it('debe lanzar BadRequestException si el stock es insuficiente', async () => {
    productRepository.findOne.mockResolvedValue(baseProduct());

    await expect(
      service.create(
        { productId: 'e4b8a2c1-8d3f-4e9a-9b1c-7d5a3e2f1b0a', quantity: 10 },
        customerA,
      ),
    ).rejects.toThrow(BadRequestException);

    expect(orderRepository.save).not.toHaveBeenCalled();
  });

  it('debe lanzar BadRequestException si el producto no está disponible', async () => {
    const unavailable = { ...baseProduct(), isAvailable: false };
    productRepository.findOne.mockResolvedValue(unavailable);

    await expect(
      service.create({ productId: unavailable.id, quantity: 1 }, customerA),
    ).rejects.toThrow(BadRequestException);
  });

  it('debe lanzar NotFoundException si el producto solicitado no existe', async () => {
    productRepository.findOne.mockResolvedValue(null);

    await expect(
      service.create(
        { productId: '00000000-0000-4000-8000-000000000000', quantity: 1 },
        customerA,
      ),
    ).rejects.toThrow(NotFoundException);
  });

  it('debe prohibir (ForbiddenException) que otro cliente acceda o modifique un pedido ajeno', async () => {
    orderRepository.findOne.mockResolvedValue(baseOrder());

    await expect(
      service.findOne('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', customerB),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      service.update(
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        { notes: 'Intento no autorizado' },
        customerB,
      ),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      service.remove('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', customerB),
    ).rejects.toThrow(ForbiddenException);
  });

  it('debe prohibir que un cliente confirme su propio pedido (solo ADMIN)', async () => {
    orderRepository.findOne.mockResolvedValue(baseOrder());

    await expect(
      service.update(
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        { status: OrderStatus.CONFIRMED },
        customerA,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('debe permitir que un ADMIN confirme el pedido de cualquier cliente', async () => {
    const order = baseOrder();
    orderRepository.findOne.mockResolvedValue(order);

    const updated = await service.update(
      order.id,
      { status: OrderStatus.CONFIRMED },
      adminUser,
    );

    expect(updated.status).toBe(OrderStatus.CONFIRMED);
  });

  it('debe reponer el stock cuando el propietario elimina un pedido pendiente', async () => {
    const product = baseProduct();
    const order = baseOrder({ quantity: 2, status: OrderStatus.PENDING });
    orderRepository.findOne.mockResolvedValue(order);
    productRepository.findOne.mockResolvedValue(product);

    const result = await service.remove(order.id, customerA);

    expect(product.stock).toBe(7);
    expect(productRepository.save).toHaveBeenCalledWith(product);
    expect(orderRepository.remove).toHaveBeenCalledWith(order);
    expect(result.id).toBe(order.id);
  });
});
