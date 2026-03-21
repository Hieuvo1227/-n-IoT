import { Controller, Get, Query, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('HR', 'SUPER_ADMIN')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Tổng hợp hoạt động truy cập theo nhân sự trong tháng' })
  @ApiResponse({ status: 200, description: 'Danh sách tổng hợp lượt vào thành công/thất bị.' })
  getSummary(
    @Query('month') month?: string, 
    @Query('department') department?: string
  ) {
    return this.reportsService.getSummary(month, department);
  }

  @Get('export')
  @ApiOperation({ summary: 'Xuất báo cáo CSV' })
  @ApiResponse({ status: 200, description: 'File CSV tải xuống thành công.' })
  async exportCsv(
    @Query('month') month: string | undefined, 
    @Query('department') department: string | undefined,
    @Res() res: Response
  ) {
    const csv = await this.reportsService.exportCsv(month, department);
    let filename = `bao-cao-nhan-su-${month || 'thang-nay'}`;
    if (department && department !== 'ALL') filename += `-${department}`;
    filename += '.csv';

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    // UTF-8 BOM for Excel compatibility  
    res.send('\uFEFF' + csv);
  }
}
