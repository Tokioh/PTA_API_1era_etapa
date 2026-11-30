import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { Order } from './entities/order.entity';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';

@ApiTags('Orders')
@ApiBearerAuth('JWT-auth')
@Roles(Role.ADMIN, Role.CUSTOMER)
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Crear un nuevo pedido (ADMIN o CUSTOMER)',
    description:
      'Descuenta automáticamente el stock del producto y asocia el pedido al usuario autenticado.',
  })
  @ApiResponse({
    status: 201,
    description: 'Pedido creado exitosamente.',
    schema: {
      example: {
        success: true,
        statusCode: 201,
        data: {
          id: 'a7c9e210-1f42-4c9a-9f1b-6d5a3e2f1b0a',
          userId: '550e8400-e29b-41d4-a716-446655440000',
          productId: 'e4b8a2c1-8d3f-4e9a-9b1c-7d5a3e2f1b0a',
          quantity: 2,
          unitPrice: 1499.99,
          total: 2999.98,
          status: 'pending',
          notes: 'Entregar en horario de oficina',
        },
        timestamp: '2026-11-29T22:00:00.000Z',
        path: '/api/v1/orders',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Stock insuficiente, producto no disponible o DTO inválido.',
  })
  @ApiResponse({ status: 401, description: 'Token JWT ausente o inválido.' })
  @ApiResponse({ status: 404, description: 'Producto no encontrado.' })
  create(
    @Body() createOrderDto: CreateOrderDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Order> {
    return this.ordersService.create(createOrderDto, user);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Listar pedidos',
    description:
      'Los usuarios `customer` ven únicamente sus propios pedidos; `admin` visualiza todos los pedidos del sistema.',
  })
  @ApiResponse({ status: 200, description: 'Listado de pedidos.' })
  @ApiResponse({ status: 401, description: 'Token JWT ausente o inválido.' })
  findAll(@CurrentUser() user: AuthenticatedUser): Promise<Order[]> {
    return this.ordersService.findAll(user);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Obtener detalle de un pedido por UUID',
    description:
      'Solo el propietario del pedido o un `admin` pueden consultar este recurso.',
  })
  @ApiParam({ name: 'id', description: 'UUID v4 del pedido' })
  @ApiResponse({ status: 200, description: 'Detalle del pedido.' })
  @ApiResponse({
    status: 403,
    description: 'El pedido pertenece a otro usuario.',
  })
  @ApiResponse({ status: 404, description: 'Pedido no encontrado.' })
  findOne(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Order> {
    return this.ordersService.findOne(id, user);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Actualizar un pedido (Propietario o ADMIN)',
    description:
      'El cliente solo puede modificar notas, cantidad (en estado pending) o cancelar sus propios pedidos. Solo ADMIN puede confirmar pedidos.',
  })
  @ApiParam({ name: 'id', description: 'UUID v4 del pedido' })
  @ApiResponse({ status: 200, description: 'Pedido actualizado.' })
  @ApiResponse({
    status: 400,
    description: 'Stock insuficiente o pedido ya cancelado.',
  })
  @ApiResponse({
    status: 403,
    description: 'Sin permiso sobre recurso ajeno o cambio de estado restringido.',
  })
  @ApiResponse({ status: 404, description: 'Pedido no encontrado.' })
  update(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() updateOrderDto: UpdateOrderDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<Order> {
    return this.ordersService.update(id, updateOrderDto, user);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Eliminar un pedido (Propietario si está pendiente, o ADMIN)',
    description:
      'Repone el stock del producto si el pedido no estaba cancelado. Protegido contra eliminación de recursos ajenos.',
  })
  @ApiParam({ name: 'id', description: 'UUID v4 del pedido' })
  @ApiResponse({ status: 200, description: 'Pedido eliminado exitosamente.' })
  @ApiResponse({
    status: 403,
    description: 'El pedido pertenece a otro usuario o ya fue confirmado.',
  })
  @ApiResponse({ status: 404, description: 'Pedido no encontrado.' })
  remove(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<{ message: string; id: string }> {
    return this.ordersService.remove(id, user);
  }
}
