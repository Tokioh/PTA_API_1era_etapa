import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { QueryProductDto } from './dto/query-product.dto';
import { Product } from './entities/product.entity';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';

@ApiTags('Products')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  @Roles(Role.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Crear un nuevo producto en el catálogo (Solo ADMIN)',
    description:
      'Registra un producto validando unicidad de nombre y SKU. Requiere JWT con rol `admin`.',
  })
  @ApiResponse({
    status: 201,
    description: 'Producto creado exitosamente.',
    schema: {
      example: {
        success: true,
        statusCode: 201,
        data: {
          id: 'e4b8a2c1-8d3f-4e9a-9b1c-7d5a3e2f1b0a',
          name: 'Laptop ASUS ROG Strix G16',
          description: 'Intel Core i7-13650HX, RTX 4060, 16GB RAM, 512GB SSD',
          price: 1499.99,
          stock: 10,
          sku: 'LAP-ASUS-001',
          category: 'Laptops',
          isAvailable: true,
        },
        timestamp: '2026-11-29T22:00:00.000Z',
        path: '/api/v1/products',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Error de validación DTO o SKU/nombre duplicado.',
  })
  @ApiResponse({ status: 401, description: 'Token JWT ausente o inválido.' })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado: se requiere rol admin.',
  })
  create(@Body() createProductDto: CreateProductDto): Promise<Product> {
    return this.productsService.create(createProductDto);
  }

  @Public()
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Consultar catálogo de productos (Público)',
    description:
      'Retorna los productos ordenados del más reciente al más antiguo. Admite filtros por categoría, búsqueda, disponibilidad y paginación.',
  })
  @ApiResponse({
    status: 200,
    description: 'Listado de productos filtrado.',
  })
  @ApiResponse({ status: 400, description: 'Parámetros de consulta inválidos.' })
  findAll(@Query() query: QueryProductDto): Promise<Product[]> {
    return this.productsService.findAll(query);
  }

  @Public()
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Obtener detalle de un producto por UUID (Público)',
  })
  @ApiParam({ name: 'id', description: 'UUID v4 del producto' })
  @ApiResponse({ status: 200, description: 'Producto encontrado.' })
  @ApiResponse({ status: 400, description: 'UUID inválido.' })
  @ApiResponse({ status: 404, description: 'Producto no encontrado.' })
  findOne(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): Promise<Product> {
    return this.productsService.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Actualizar parcialmente un producto (Solo ADMIN)',
    description: 'Modifica precio, stock, disponibilidad u otros atributos.',
  })
  @ApiParam({ name: 'id', description: 'UUID v4 del producto' })
  @ApiResponse({ status: 200, description: 'Producto actualizado.' })
  @ApiResponse({
    status: 400,
    description: 'Datos inválidos o conflicto de SKU/nombre.',
  })
  @ApiResponse({ status: 401, description: 'Token JWT ausente o inválido.' })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado: se requiere rol admin.',
  })
  @ApiResponse({ status: 404, description: 'Producto no encontrado.' })
  update(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() updateProductDto: UpdateProductDto,
  ): Promise<Product> {
    return this.productsService.update(id, updateProductDto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Eliminar un producto del catálogo (Solo ADMIN)',
  })
  @ApiParam({ name: 'id', description: 'UUID v4 del producto' })
  @ApiResponse({
    status: 200,
    description: 'Producto eliminado exitosamente.',
    schema: {
      example: {
        success: true,
        statusCode: 200,
        data: {
          message:
            'El producto con ID "e4b8a2c1-8d3f-4e9a-9b1c-7d5a3e2f1b0a" ha sido eliminado exitosamente.',
          id: 'e4b8a2c1-8d3f-4e9a-9b1c-7d5a3e2f1b0a',
        },
        timestamp: '2026-11-29T22:00:00.000Z',
        path: '/api/v1/products/e4b8a2c1-8d3f-4e9a-9b1c-7d5a3e2f1b0a',
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Token JWT ausente o inválido.' })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado: se requiere rol admin.',
  })
  @ApiResponse({ status: 404, description: 'Producto no encontrado.' })
  remove(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): Promise<{ message: string; id: string }> {
    return this.productsService.remove(id);
  }
}
