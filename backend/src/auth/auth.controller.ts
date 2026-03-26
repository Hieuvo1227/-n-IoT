import { Controller, Post, Get, Body, UnauthorizedException, UseGuards, Request, Query, ParseIntPipe, Req, Res } from '@nestjs/common';
import { Response, Request as ExpressRequest } from 'express';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private usersService: UsersService,
  ) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Lấy thông tin người dùng hiện tại từ JWT' })
  async getMe(@Request() req: any) {
    return this.usersService.findOne(req.user.userId);
  }

  @Post('login')
  @ApiOperation({ summary: 'Đăng nhập: Trả về access_token & set cookie cho refresh_token' })
  async login(@Body() body: any, @Res({ passthrough: true }) res: Response) {
    const user = await this.authService.validateUser(body.email, body.password);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    
    const tokens = await this.authService.login(user);
    
    // Cookie HTTP-Only bảo mật chống XSS
    res.cookie('refresh_token', tokens.refresh_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return { access_token: tokens.access_token };
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Lấy access token mới từ refresh token cookie' })
  async refresh(@Req() req: ExpressRequest, @Res({ passthrough: true }) res: Response) {
    const refreshToken = req.cookies?.refresh_token; // Dấu ? phòng khi cookie-parser gặp lỗi
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token không tồn tại trong cookie');
    }
    
    try {
      const tokens = await this.authService.refreshToken(refreshToken);
      
      // Khởi tạo lại cookie gia hạn thêm 7 ngày
      res.cookie('refresh_token', tokens.refresh_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      return { access_token: tokens.access_token };
    } catch (e) {
      res.clearCookie('refresh_token');
      throw new UnauthorizedException('Refresh token không hợp lệ hoặc đã hết hạn');
    }
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Đăng xuất, vô hiệu hóa refresh token trong DB và xóa cookie' })
  async logout(@Request() req: any, @Res({ passthrough: true }) res: Response) {
    await this.authService.logout(req.user.userId);
    res.clearCookie('refresh_token');
    return { message: 'Đăng xuất thành công' };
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
    return this.authService.generateQrToken(req.user.userId);
  }

  /**
   * Sinh token QR dài hạn (2-4 tiếng).
   * Yêu cầu JWT hợp lệ. Hành động này sẽ được báo cáo cho Admin.
   */
  @Get('qr-extended')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Sinh QR token dài hạn (2-4h) để mở cửa' })
  async getExtendedQrToken(
    @Request() req: any,
    @Query('hours', new ParseIntPipe()) hours: number,
  ) {
    return this.authService.generateExtendedQrToken(req.user.userId, hours);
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

