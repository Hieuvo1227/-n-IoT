import { Controller, Get, Query, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('HR', 'ADMIN')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Tổng hợp hoạt động truy cập theo tháng' })
  getSummary(@Query('month') month?: string) {
    return this.reportsService.getSummary(month);
  }

  @Get('export')
  @ApiOperation({ summary: 'Xuất báo cáo CSV' })
  async exportCsv(@Query('month') month: string | undefined, @Res() res: Response) {
    const csv = await this.reportsService.exportCsv(month);
    const filename = `bao-cao-${month || 'thang-nay'}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    // UTF-8 BOM for Excel compatibility  
    res.send('\uFEFF' + csv);
  }
}
