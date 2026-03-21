import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ShiftsService } from './shifts.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('Shifts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('shifts')
export class ShiftsController {
  constructor(private readonly shiftsService: ShiftsService) {}

  @Get('stats')
  @Roles('SECURITY', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Lấy dữ liệu thống kê tạm thời cho ca trực hiện tại' })
  getHandoverStats() {
    return this.shiftsService.getHandoverStats();
  }

  @Post('handover')
  @Roles('SECURITY', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Chốt ca trực hiện tại và bàn giao' })
  createHandover(
    @Req() req: any,
    @Body() dto: { equipment_status: string; handover_notes?: string },
  ) {
    return this.shiftsService.createHandover(req.user.sub, dto.equipment_status, dto.handover_notes);
  }

  @Patch(':id/takeover')
  @Roles('SECURITY', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Nhận bàn giao ca trực từ ca trước' })
  takeover(@Param('id') id: string, @Req() req: any) {
    return this.shiftsService.takeover(id, req.user.sub);
  }

  @Get()
  @Roles('SECURITY', 'SUPER_ADMIN')
  @ApiOperation({ summary: 'Xem lịch sử các ca trực (có phân trang)' })
  getShiftHistory(@Query('page') page: string = '1', @Query('limit') limit: string = '10') {
    return this.shiftsService.getShiftHistory(parseInt(page), parseInt(limit));
  }
}
