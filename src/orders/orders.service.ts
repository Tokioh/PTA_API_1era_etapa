import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from './entities/order.entity';
import { Product } from '../products/entities/product.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { OrderStatus } from './enums/order-status.enum';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { Role } from '../common/enums/role.enum';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) {}

  async create(
    createOrderDto: CreateOrderDto,
    currentUser: AuthenticatedUser,
  ): Promise<Order> {
    const product = await this.productRepository.findOne({
      where: { id: createOrderDto.productId },
    });

    if (!product) {
      throw new NotFoundException(
        `El producto con el ID "${createOrderDto.productId}" no fue encontrado`,
      );
    }

    if (!product.isAvailable) {
      throw new BadRequestException(
        `El producto "${product.name}" no se encuentra disponible para la venta.`,
      );
    }

    if (product.stock < createOrderDto.quantity) {
      throw new BadRequestException(
        `Stock insuficiente para "${product.name}". Disponible: ${product.stock}, solicitado: ${createOrderDto.quantity}.`,
      );
    }

    product.stock -= createOrderDto.quantity;
    await this.productRepository.save(product);

    const unitPrice = Number(product.price);
    const total = Number((unitPrice * createOrderDto.quantity).toFixed(2));

    const order = this.orderRepository.create({
      userId: currentUser.id,
      productId: product.id,
      quantity: createOrderDto.quantity,
      unitPrice,
      total,
      status: OrderStatus.PENDING,
      notes: createOrderDto.notes,
    });

    return this.orderRepository.save(order);
  }

  async findAll(currentUser: AuthenticatedUser): Promise<Order[]> {
    if (currentUser.role === Role.ADMIN) {
      return this.orderRepository.find({
        relations: { product: true, user: true },
        order: { createdAt: 'DESC' },
      });
    }

    return this.orderRepository.find({
      where: { userId: currentUser.id },
      relations: { product: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string, currentUser: AuthenticatedUser): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id },
      relations: { product: true },
    });

    if (!order) {
      throw new NotFoundException(
        `El pedido con el ID "${id}" no fue encontrado`,
      );
    }

    this.assertOwnershipOrAdmin(order, currentUser);
    return order;
  }

  async update(
    id: string,
    updateOrderDto: UpdateOrderDto,
    currentUser: AuthenticatedUser,
  ): Promise<Order> {
    const order = await this.findOne(id, currentUser);

    if (order.status === OrderStatus.CANCELLED) {
      throw new BadRequestException(
        'No se puede modificar un pedido que ya fue cancelado.',
      );
    }

    if (
      updateOrderDto.status !== undefined &&
      currentUser.role !== Role.ADMIN &&
      updateOrderDto.status !== OrderStatus.CANCELLED
    ) {
      throw new ForbiddenException(
        'Solo un administrador puede cambiar el estado de un pedido a confirmado o pendiente.',
      );
    }

    if (
      updateOrderDto.quantity !== undefined &&
      updateOrderDto.quantity !== order.quantity
    ) {
      if (order.status !== OrderStatus.PENDING) {
        throw new BadRequestException(
          'Solo se puede modificar la cantidad mientras el pedido esté pendiente.',
        );
      }

      const product = await this.productRepository.findOne({
        where: { id: order.productId },
      });

      if (!product) {
        throw new NotFoundException(
          `El producto asociado al pedido ("${order.productId}") no fue encontrado`,
        );
      }

      const delta = updateOrderDto.quantity - order.quantity;
      if (delta > 0 && product.stock < delta) {
        throw new BadRequestException(
          `Stock insuficiente para incrementar el pedido. Disponible adicional: ${product.stock}.`,
        );
      }

      product.stock -= delta;
      await this.productRepository.save(product);

      order.quantity = updateOrderDto.quantity;
      order.total = Number((Number(order.unitPrice) * order.quantity).toFixed(2));
    }

    if (updateOrderDto.notes !== undefined) {
      order.notes = updateOrderDto.notes;
    }

    if (updateOrderDto.status === OrderStatus.CANCELLED) {
      const product = await this.productRepository.findOne({
        where: { id: order.productId },
      });
      if (product) {
        product.stock += order.quantity;
        await this.productRepository.save(product);
      }
      order.status = OrderStatus.CANCELLED;
    } else if (updateOrderDto.status !== undefined) {
      order.status = updateOrderDto.status;
    }

    return this.orderRepository.save(order);
  }

  async remove(
    id: string,
    currentUser: AuthenticatedUser,
  ): Promise<{ message: string; id: string }> {
    const order = await this.findOne(id, currentUser);

    if (
      currentUser.role !== Role.ADMIN &&
      order.status === OrderStatus.CONFIRMED
    ) {
      throw new ForbiddenException(
        'No puedes eliminar un pedido que ya fue confirmado. Contacta a un administrador.',
      );
    }

    if (order.status !== OrderStatus.CANCELLED) {
      const product = await this.productRepository.findOne({
        where: { id: order.productId },
      });
      if (product) {
        product.stock += order.quantity;
        await this.productRepository.save(product);
      }
    }

    await this.orderRepository.remove(order);
    return {
      message: `El pedido con ID "${id}" ha sido eliminado exitosamente.`,
      id,
    };
  }

  private assertOwnershipOrAdmin(
    order: Order,
    currentUser: AuthenticatedUser,
  ): void {
    if (currentUser.role !== Role.ADMIN && order.userId !== currentUser.id) {
      throw new ForbiddenException(
        'No tienes permisos para acceder o modificar un pedido perteneciente a otro usuario.',
      );
    }
  }
}
