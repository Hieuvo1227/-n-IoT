import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@Controller()
@UseGuards(JwtAuthGuard)
export class ProfileMeController {
  constructor(private readonly usersService: UsersService) {}

  @Get('hr/me')
  findHrMe(@Req() req: any) {
    return this.usersService.findOne(req.user.userId);
  }

  @Get('security/me')
  findSecurityMe(@Req() req: any) {
    return this.usersService.findOne(req.user.userId);
  }

  @Get('sysadmin/me')
  findSysAdminMe(@Req() req: any) {
    return this.usersService.findOne(req.user.userId);
  }
}
