import { Controller, Patch, Post, Body, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { AccountService } from './account.service';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Account')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('account')
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  @Patch('profile')
  @ApiOperation({ summary: 'Cập nhật hồ sơ cá nhân' })
  async updateProfile(@Request() req: any, @Body() body: { name?: string; phone?: string; avatar_url?: string }) {
    return this.accountService.updateProfile(req.user.userId, body);
  }

  @Post('change-password')
  @ApiOperation({ summary: 'Thay đổi mật khẩu tài khoản' })
  async changePassword(@Request() req: any, @Body() body: { old_password: string; new_password: string }) {
    return this.accountService.changePassword(req.user.userId, body.old_password, body.new_password);
  }
}
