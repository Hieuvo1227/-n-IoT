import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AlertsService } from './alerts.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { ResolveAlertDto } from './dto/resolve-alert.dto';

@ApiTags('Alerts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('alerts')
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  @Get()
  @Roles('SUPER_ADMIN', 'SECURITY')
  @ApiOperation({ summary: 'Lấy danh sách cảnh báo an ninh (phân trang)' })
  findAll(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
  ) {
    return this.alertsService.findAll(parseInt(page), parseInt(limit));
  }

  @Patch(':id/resolve')
  @Roles('ADMIN', 'SECURITY')
  @ApiOperation({ summary: 'Xử lý cảnh báo' })
  resolve(
    @Param('id') id: string,
    @Body() dto: ResolveAlertDto,
    @Req() req: any,
  ) {
    return this.alertsService.resolve(id, dto.status as any, dto.resolution_note || '', req.user.sub);
  }
}
