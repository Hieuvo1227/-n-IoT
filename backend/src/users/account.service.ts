import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../domain/entities/user.entity';

@Injectable()
export class AccountService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async updateProfile(userId: string, data: { name?: string; phone?: string; avatar_url?: string }) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new BadRequestException('User not found');

    if (data.name) user.full_name = data.name;
    if (data.phone) user.phone = data.phone;
    if (data.avatar_url) user.avatar_url = data.avatar_url;

    return this.userRepo.save(user);
  }

  async updateAvatar(userId: string, avatarUrl: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new BadRequestException('User not found');

    user.avatar_url = avatarUrl;
    return this.userRepo.save(user);
  }

  async changePassword(userId: string, oldPass: string, newPass: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new BadRequestException('User not found');

    const isMatch = await bcrypt.compare(oldPass, user.password || '');
    if (!isMatch) throw new BadRequestException('Mật khẩu cũ không chính xác');

    user.password = await bcrypt.hash(newPass, 10);
    await this.userRepo.save(user);

    return { message: 'Đổi mật khẩu thành công' };
  }
}
