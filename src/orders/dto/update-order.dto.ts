import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { OrderStatus } from '../enums/order-status.enum';

export class UpdateOrderDto {
  @ApiPropertyOptional({
    description: 'Nueva cantidad de unidades (solo modificable mientras el pedido esté pendiente)',
    example: 3,
    minimum: 1,
  })
  @IsInt({ message: 'La cantidad debe ser un número entero' })
  @Min(1, { message: 'La cantidad mínima es 1 unidad' })
  @Type(() => Number)
  @IsOptional()
  quantity?: number;

  @ApiPropertyOptional({
    description: 'Notas actualizadas del pedido',
    example: 'Cambiar dirección de entrega a Manta Centro',
    maxLength: 255,
  })
  @IsString({ message: 'Las notas deben ser una cadena de texto' })
  @MaxLength(255, { message: 'Las notas no pueden exceder 255 caracteres' })
  @IsOptional()
  notes?: string;

  @ApiPropertyOptional({
    description:
      'Estado del pedido. Los clientes solo pueden cancelar (cancelled); solo ADMIN puede confirmar (confirmed).',
    enum: OrderStatus,
    example: OrderStatus.CANCELLED,
  })
  @IsEnum(OrderStatus, {
    message: 'El estado debe ser pending, confirmed o cancelled',
  })
  @IsOptional()
  status?: OrderStatus;
}
