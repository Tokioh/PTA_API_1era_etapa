import {
  Controller,
  Post,
  Get,
  Body,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { AuthService } from './auth.service';
import type { AuthResponse } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import type { SafeUser } from '../users/users.service';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Registrar un nuevo usuario cliente',
    description:
      'Crea una nueva cuenta con rol `customer` por defecto y retorna el token JWT de acceso.',
  })
  @ApiResponse({
    status: 201,
    description: 'Usuario registrado exitosamente.',
    schema: {
      example: {
        success: true,
        statusCode: 201,
        data: {
          user: {
            id: '550e8400-e29b-41d4-a716-446655440000',
            name: 'Kevin Alonso',
            email: 'cliente@techstore.ec',
            role: 'customer',
            isActive: true,
          },
          access_token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          token_type: 'Bearer',
        },
        timestamp: '2026-11-29T22:00:00.000Z',
        path: '/api/v1/auth/register',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Datos de registro inválidos (validación DTO).',
  })
  @ApiResponse({
    status: 409,
    description: 'El correo electrónico ya se encuentra registrado.',
  })
  register(@Body() registerDto: RegisterDto): Promise<AuthResponse> {
    return this.authService.register(registerDto);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Iniciar sesión y obtener JWT Bearer',
    description:
      'Valida correo y contraseña y retorna un token JWT para autorizar endpoints protegidos.',
  })
  @ApiResponse({
    status: 200,
    description: 'Autenticación exitosa.',
    schema: {
      example: {
        success: true,
        statusCode: 200,
        data: {
          user: {
            id: '550e8400-e29b-41d4-a716-446655440000',
            name: 'Administrador TechStore',
            email: 'admin@techstore.ec',
            role: 'admin',
            isActive: true,
          },
          access_token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          token_type: 'Bearer',
        },
        timestamp: '2026-11-29T22:00:00.000Z',
        path: '/api/v1/auth/login',
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Formato de credenciales inválido.' })
  @ApiResponse({ status: 401, description: 'Credenciales inválidas.' })
  login(@Body() loginDto: LoginDto): Promise<AuthResponse> {
    return this.authService.login(loginDto);
  }

  @Get('profile')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Obtener el perfil del usuario autenticado',
    description: 'Requiere un token JWT válido en el encabezado Authorization.',
  })
  @ApiResponse({
    status: 200,
    description: 'Perfil del usuario autenticado.',
  })
  @ApiResponse({
    status: 401,
    description: 'Token JWT ausente, inválido o expirado.',
  })
  getProfile(@CurrentUser() user: AuthenticatedUser): Promise<SafeUser> {
    return this.authService.getProfile(user.id);
  }
}
