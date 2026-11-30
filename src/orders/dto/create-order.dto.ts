import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateOrderDto {
  @ApiProperty({
    description: 'UUID v4 del producto a solicitar',
    example: 'e4b8a2c1-8d3f-4e9a-9b1c-7d5a3e2f1b0a',
  })
  @IsUUID('4', { message: 'productId debe ser un UUID v4 válido' })
  @IsNotEmpty({ message: 'productId es obligatorio' })
  productId: string;

  @ApiProperty({
    description: 'Cantidad de unidades del producto (entero mayor o igual a 1)',
    example: 2,
    minimum: 1,
  })
  @IsInt({ message: 'La cantidad debe ser un número entero' })
  @Min(1, { message: 'La cantidad mínima por pedido es 1 unidad' })
  @Type(() => Number)
  quantity: number;

  @ApiPropertyOptional({
    description: 'Notas opcionales de entrega o especificaciones del pedido',
    example: 'Entregar en horario de oficina (09:00 - 17:00)',
    maxLength: 255,
  })
  @IsString({ message: 'Las notas deben ser una cadena de texto' })
  @MaxLength(255, { message: 'Las notas no pueden exceder 255 caracteres' })
  @IsOptional()
  notes?: string;
}
