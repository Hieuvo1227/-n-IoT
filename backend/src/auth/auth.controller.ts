import { Controller, Post, Get, Body, UnauthorizedException, UseGuards, Request } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
  async login(@Body() body: any) {
    const user = await this.authService.validateUser(body.email, body.password);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.authService.login(user);
  }

  /**
   * Sinh token QR ngắn hạn 30 giây dùng để mở cửa vật lý.
   * Token này có payload riêng biệt (purpose: door_access)
   * và KHÔNG thể dùng để gọi các API hệ thống khác.
   */
  @Get('qr-token')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Sinh QR token ngắn hạn 30s để mở cửa' })
  async getQrToken(@Request() req: any) {
    return this.authService.generateQrToken(req.user.sub);
  }

  /**
   * Bước 1: Yêu cầu đặt lại mật khẩu — gửi email với link reset.
   * Endpoint public, không cần JWT.
   */
  @Post('forgot-password')
  @ApiOperation({ summary: 'Gửi email đặt lại mật khẩu' })
  async forgotPassword(@Body('email') email: string) {
    return this.authService.forgotPassword(email);
  }

  /**
   * Bước 2: Đặt lại mật khẩu bằng token từ email.
   * Endpoint public, không cần JWT.
   */
  @Post('reset-password')
  @ApiOperation({ summary: 'Xác nhận đặt lại mật khẩu bằng token' })
  async resetPassword(
    @Body('token') token: string,
    @Body('password') password: string,
  ) {
    return this.authService.resetPassword(token, password);
  }
}

