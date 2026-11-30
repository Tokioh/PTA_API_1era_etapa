import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsInt,
  IsBoolean,
  IsOptional,
  MinLength,
  MaxLength,
  Min,
  Matches,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProductDto {
  @ApiProperty({
    description: 'Nombre único del producto tecnológico',
    example: 'Laptop ASUS ROG Strix G16',
    minLength: 3,
    maxLength: 150,
  })
  @IsString({ message: 'El nombre debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El nombre del producto es obligatorio' })
  @MinLength(3, { message: 'El nombre debe tener al menos 3 caracteres' })
  @MaxLength(150, { message: 'El nombre no puede exceder los 150 caracteres' })
  name: string;

  @ApiPropertyOptional({
    description: 'Descripción detallada de especificaciones técnicas',
    example: 'Intel Core i7-13650HX, RTX 4060, 16GB RAM, 512GB SSD',
  })
  @IsString({ message: 'La descripción debe ser una cadena de texto' })
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: 'Precio unitario en USD (mayor o igual a 0)',
    example: 1499.99,
    minimum: 0,
  })
  @IsNumber({}, { message: 'El precio debe ser un número válido' })
  @Min(0, { message: 'El precio no puede ser negativo' })
  @Type(() => Number)
  price: number;

  @ApiProperty({
    description: 'Unidades disponibles en inventario',
    example: 10,
    minimum: 0,
  })
  @IsInt({ message: 'El stock debe ser un número entero' })
  @Min(0, { message: 'El stock no puede ser negativo' })
  @Type(() => Number)
  stock: number;

  @ApiProperty({
    description: 'Código SKU único (solo letras, números y guiones)',
    example: 'LAP-ASUS-001',
    pattern: '^[A-Z0-9-]+$',
  })
  @IsString({ message: 'El SKU debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El SKU es obligatorio' })
  @Matches(/^[A-Z0-9-]+$/i, {
    message: 'El SKU solo debe contener letras, números y guiones (ej. PROD-101)',
  })
  sku: string;

  @ApiPropertyOptional({
    description: 'Categoría comercial del producto',
    example: 'Laptops',
    default: 'General',
  })
  @IsString({ message: 'La categoría debe ser una cadena de texto' })
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({
    description: 'Indica si el producto está disponible para la venta',
    example: true,
    default: true,
  })
  @IsBoolean({ message: 'isAvailable debe ser un valor booleano' })
  @IsOptional()
  isAvailable?: boolean;
}
