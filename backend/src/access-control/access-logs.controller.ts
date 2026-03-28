import { Controller, Get, Req, UseGuards, Param, UnauthorizedException } from '@nestjs/common';
import { AccessControlService } from './access-control.service';
import { UsersService } from '../users/users.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/rbac';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Access Logs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('access-logs')
export class AccessLogsController {
  constructor(
    private readonly accessControlService: AccessControlService,
    private readonly usersService: UsersService
  ) {}

  @Get('my')
  @ApiOperation({ summary: 'Lấy lịch sử truy cập của chính bản thân' })
  async getMyLogs(@Req() req: any) {
    const userId = req.user.userId;
    return this.accessControlService.findUserLogs(userId);
  }

  @Get('user/:id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'HR', 'HR MANAGER', 'HR_MANAGER')
  @ApiOperation({ summary: 'Lấy lịch sử truy cập của một nhân viên (Admin/HR)' })
  async getUserLogs(@Param('id') id: string) {
    return this.accessControlService.findUserLogs(id);
  }

  @Get('attendance')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'HR', 'MANAGER', 'HR MANAGER', 'HR_MANAGER')
  @ApiOperation({ summary: 'Báo cáo chấm công tổng hợp' })
  async getAttendanceReport(@Req() req: any) {
    const user = await this.usersService.findOne(req.user.userId);
    const roleName = user?.roles?.[0]?.role_name;

    if (roleName === 'SUPER_ADMIN' || roleName === 'HR' || roleName === 'HR Manager' || roleName === 'HR MANAGER') {
      return this.accessControlService.getAttendanceReport();
    }

    if (roleName === 'MANAGER' && user?.dept) {
      const teamMembers = await this.usersService.findAllByDept(user.dept.id);
      const teamIds = teamMembers.map((u: any) => u.id);
      return this.accessControlService.getAttendanceReport(teamIds);
    }

    throw new UnauthorizedException('Bạn không có quyền truy cập báo cáo này.');
  }

  @Get('heatmap')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'HR', 'SECURITY', 'HR MANAGER', 'HR_MANAGER')
  @ApiOperation({ summary: 'Dữ liệu biểu đồ nhiệt mật độ truy cập' })
  async getHeatmap() {
    return this.accessControlService.getHeatmapData();
  }
}
