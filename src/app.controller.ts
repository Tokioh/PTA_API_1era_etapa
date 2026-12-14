import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service';
import { Public } from './common/decorators/public.decorator';

@ApiTags('Health')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Verificar estado operativo de TechStore API' })
  @ApiResponse({ status: 200, description: 'API activa y respondiendo.' })
  getHello(): string {
    return this.appService.getHello();
  }

  @Public()
  @Get('health')
  @ApiOperation({
    summary: 'Endpoint de healthcheck para contenedores y monitoreo',
  })
  @ApiResponse({
    status: 200,
    description: 'Servicio saludable.',
    schema: {
      example: {
        success: true,
        statusCode: 200,
        data: {
          status: 'ok',
          service: 'techstore-backend-api',
          version: '4.0.0',
          environment: 'development',
        },
        timestamp: '2026-12-08T21:00:00.000Z',
        path: '/api/v1/health',
      },
    },
  })
  getHealth() {
    return {
      status: 'ok',
      service: 'techstore-backend-api',
      version: '4.0.0',
      environment: process.env.NODE_ENV || 'development',
    };
  }
}
