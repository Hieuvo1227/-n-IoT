import { Controller, Get, Req, UseGuards, Param } from '@nestjs/common';
import { AccessControlService } from './access-control.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Access Logs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('access-logs')
export class AccessLogsController {
  constructor(private readonly accessControlService: AccessControlService) {}

  @Get('my')
  @ApiOperation({ summary: 'Lấy lịch sử truy cập của chính bản thân' })
  async getMyLogs(@Req() req: any) {
    const userId = req.user.sub;
    return this.accessControlService.findUserLogs(userId);
  }

  @Get('user/:id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR')
  @ApiOperation({ summary: 'Lấy lịch sử truy cập của một nhân viên (Admin/HR)' })
  async getUserLogs(@Param('id') id: string) {
    return this.accessControlService.findUserLogs(id);
  }
}
