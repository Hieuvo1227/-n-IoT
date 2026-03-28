import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { UsersService } from '../users/users.service';
import { User } from '../domain/entities/user.entity';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private eventEmitter: EventEmitter2,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async validateUser(email: string, pass: string): Promise<any> {
    const trimmedEmail = email.trim();
    const user = await this.usersService.findOneByEmail(trimmedEmail);
    if (user && user.password) {
      const isMatch = await bcrypt.compare(pass, user.password);
      if (isMatch) {
         // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { password, ...result } = user;
        return result;
      }
    }
    return null;
  }

  async login(user: any) {
    const roles = user.roles?.map((r: any) => (typeof r === 'string' ? r : r.role_name)) || ['USER'];
    const payload = { 
      email: user.email, 
      sub: user.id, 
      roles: roles.length > 0 ? roles : ['USER'],
      full_name: user.full_name,
      avatar_url: user.avatar_url,
    };
    
    // Refresh Token payload (chỉ cần ID để truy vấn lại DB khi cần thiết)
    const refreshPayload = { sub: user.id };

    const refreshToken = this.jwtService.sign(refreshPayload, { expiresIn: '7d' });
    
    // Lưu hashed_refresh_token vào DB
    const userModel = await this.userRepo.findOne({ where: { id: user.id } });
    if (userModel) {
      userModel.hashed_refresh_token = await bcrypt.hash(refreshToken, 10);
      await this.userRepo.save(userModel);
    }

    return {
      access_token: this.jwtService.sign(payload, { expiresIn: '1h' }), // 1 giờ
      refresh_token: refreshToken, // 7 ngày
    };
  }

  /**
   * Tạo Access Token mới từ Refresh Token
   */
  async refreshToken(refreshToken: string) {
    try {
      // Xác thực refresh token (sẽ quăng lỗi nếu hết hạn hoặc invalid)
      const decoded = this.jwtService.verify(refreshToken);
      
      // Tìm lại user từ DB để đảm bảo user chưa bị block hoặc xóa
      // Truy vấn rõ ràng hashed_refresh_token (vốn bị select: false)
      const user = await this.userRepo.createQueryBuilder('user')
        .addSelect('user.hashed_refresh_token')
        .leftJoinAndSelect('user.roles', 'roles')
        .where('user.id = :id', { id: decoded.sub })
        .getOne();

      if (!user || !user.hashed_refresh_token) {
         throw new UnauthorizedException('Người dùng không tồn tại hoặc đã đăng xuất.');
      }

      // So khớp Hash
      const isMatch = await bcrypt.compare(refreshToken, user.hashed_refresh_token);
      if (!isMatch) {
         throw new UnauthorizedException('Kỳ hạn token không hợp lệ / Bị vô hiệu hóa.');
      }

      // Ký lại bộ token mới
      return this.login(user);
    } catch (e) {
      throw new UnauthorizedException('Refresh token không hợp lệ hoặc đã hết hạn.');
    }
  }

  /**
   * Đăng xuất: Vô hiệu hóa refresh token bằng cách gán null trong DB
   */
  async logout(userId: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (user) {
      user.hashed_refresh_token = null;
      await this.userRepo.save(user);
    }
  }

  /**
   * Tạo token QR ngắn hạn 30 giây dùng để mở cửa.
   */
  async generateQrToken(userId: string): Promise<{ token: string; expires_in: number }> {
    const payload = {
      sub: userId,
      purpose: 'door_access',
    };
    const token = this.jwtService.sign(payload, { expiresIn: '30s' });
    return { token, expires_in: 30 };
  }

  /**
   * Tạo token QR dài hạn (2-4 tiếng) dùng cho các trường hợp đặc biệt.
   * Hành động này sẽ được ghi nhật ký và báo cáo cho Admin.
   */
  async generateExtendedQrToken(userId: string, hours: number): Promise<{ token: string; expires_in: number }> {
    if (![2, 3, 4].includes(hours)) {
      throw new BadRequestException('Thời gian QR dài hạn chỉ hỗ trợ 2, 3 hoặc 4 tiếng.');
    }

    const payload = {
      sub: userId,
      purpose: 'door_access_extended',
    };

    const seconds = hours * 3600;
    const token = this.jwtService.sign(payload, { expiresIn: `${hours}h` });

    // Phát sự kiện để AlertsService ghi log (Tránh Circular Dependency)
    this.eventEmitter.emit('security.qr.extended', { userId, hours });

    return { token, expires_in: seconds };
  }

  /**
   * Bước 1 Quên mật khẩu: Tạo token reset 15 phút và phát sự kiện gửi email.
   */
  async forgotPassword(email: string): Promise<{ message: string }> {
    const user = await this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.reset_password_token')
      .addSelect('user.reset_password_expires')
      .where('user.email = :email', { email: email.trim().toLowerCase() })
      .getOne();

    if (!user) {
      return { message: 'Nếu email tồn tại trong hệ thống, bạn sẽ nhận được hướng dẫn qua email.' };
    }

    // Sinh token ngẫu nhiên
    const rawToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 phút

    user.reset_password_token = hashedToken;
    user.reset_password_expires = expiresAt;
    await this.userRepo.save(user);

    // Phát sự kiện async để EmailService xử lý gửi mail ngầm
    this.eventEmitter.emit('auth.password_reset', {
      to: user.email,
      fullName: user.full_name,
      resetToken: rawToken,
    });

    return { message: 'Nếu email tồn tại trong hệ thống, bạn sẽ nhận được hướng dẫn qua email.' };
  }

  /**
   * Bước 2 Đặt lại mật khẩu: Kiểm tra token và cập nhật password mới.
   */
  async resetPassword(rawToken: string, newPassword: string): Promise<{ message: string }> {
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    const user = await this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.password')
      .addSelect('user.reset_password_token')
      .addSelect('user.reset_password_expires')
      .where('user.reset_password_token = :token', { token: hashedToken })
      .andWhere('user.reset_password_expires > :now', { now: new Date() })
      .getOne();

    if (!user) {
      throw new BadRequestException('Token không hợp lệ hoặc đã hết hạn.');
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.reset_password_token = null; // Invalidate after use
    user.reset_password_expires = null;
    await this.userRepo.save(user);

    return { message: 'Mật khẩu đã được cập nhật thành công!' };
  }
}

