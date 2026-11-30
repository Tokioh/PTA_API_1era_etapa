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
}
