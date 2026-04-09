
import { Controller, Get, UseGuards, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { StatsService } from './stats.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/rbac';

@Controller('stats')
@UseGuards(JwtAuthGuard, RolesGuard)
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @Get('overview')
  @Roles('SUPER_ADMIN', 'HR', 'SECURITY', 'EMPLOYEE')
  async getOverview() {
    return this.statsService.getOverview();
  }

  @Get('export-logs')
  @Roles('SUPER_ADMIN', 'HR')
  async exportLogs(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Res() res: Response
  ) {
    const csv = await this.statsService.exportAccessLogs(startDate, endDate);
    res.set('Content-Type', 'text/csv');
    res.set('Content-Disposition', 'attachment; filename=access-logs.csv');
    return res.send(csv);
  }
}
