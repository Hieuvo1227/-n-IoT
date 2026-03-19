import { Controller, Get, UseGuards, Query } from '@nestjs/common';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('audit')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get('logs')
  @Roles('SUPER_ADMIN')
  getLogs(
    @Query('role') role?: string,
    @Query('actor') actor?: string,
    @Query('start') start?: string,
    @Query('end') end?: string,
    @Query('method') method?: string,
    @Query('status') status?: string,
  ) {
    return this.auditService.findAllLogs({
      actor_role: role,
      actor_name: actor,
      startDate: start,
      endDate: end,
      method,
      status_code: status,
    });
  }
}
