import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { UsersService } from '../users/users.service';
import { EmailService } from '../common/services/email.service';
import { User } from '../domain/entities/user.entity';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private emailService: EmailService,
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
      } else {
        console.log(`Login failed for ${trimmedEmail}: Password mismatch`);
      }
    } else {
      console.log(`Login failed for ${trimmedEmail}: User not found or no password`);
    }
    return null;
  }

  async login(user: any) {
    const payload = { 
      email: user.email, 
      sub: user.id, 
      role: user.role?.role_name || 'USER',
      full_name: user.full_name,
    };
    return {
      access_token: this.jwtService.sign(payload),
    };
  }

  /**
   * Tạo token QR ngắn hạn 30 giây dùng để mở cửa.
   * Payload có trường `purpose: 'door_access'` để phân biệt với
   * access token thông thường — token này KHÔNG được dùng để gọi API.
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
   * Bước 1 Quên mật khẩu: Tạo token reset 15 phút và gửi email.
   * Luôn trả về success kể cả khi email không tồn tại (tránh user enumeration).
   */
  async forgotPassword(email: string): Promise<{ message: string }> {
    const user = await this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.password_reset_token')
      .addSelect('user.reset_token_expires')
      .where('user.email = :email', { email: email.trim().toLowerCase() })
      .getOne();

    if (!user) {
      // Trả về success để tránh information leak
      return { message: 'Nếu email tồn tại trong hệ thống, bạn sẽ nhận được hướng dẫn qua email.' };
    }

    // Sinh token ngẫu nhiên 32 bytes
    const rawToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 phút

    // Lưu hash vào DB (không bao giờ lưu rawToken)
    user.password_reset_token = hashedToken;
    user.reset_token_expires = expiresAt;
    await this.userRepo.save(user);

    // Gửi email với rawToken (link chứa rawToken, không phải hash)
    await this.emailService.sendPasswordReset(user.email, user.full_name, rawToken);

    return { message: 'Nếu email tồn tại trong hệ thống, bạn sẽ nhận được hướng dẫn qua email.' };
  }

  /**
   * Bước 2 Đặt lại mật khẩu: Kiểm tra token và cập nhật password mới.
   */
  async resetPassword(rawToken: string, newPassword: string): Promise<{ message: string }> {
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    // Tìm user có token hợp lệ và chưa hết hạn
    const user = await this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.password')
      .addSelect('user.password_reset_token')
      .addSelect('user.reset_token_expires')
      .where('user.password_reset_token = :token', { token: hashedToken })
      .andWhere('user.reset_token_expires > :now', { now: new Date() })
      .getOne();

    if (!user) {
      throw new BadRequestException('Token không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu đặt lại mật khẩu lại.');
    }

    // Hash mật khẩu mới
    const hashed = await bcrypt.hash(newPassword, 10);
    user.password = hashed;
    user.password_reset_token = null;
    user.reset_token_expires = null;
    await this.userRepo.save(user);

    return { message: 'Mật khẩu đã được cập nhật thành công!' };
  }
}

