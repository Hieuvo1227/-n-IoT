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

  async updateProfile(userId: string, data: any) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new BadRequestException('User not found');

    const allowedFields = [
      'full_name', 'phone', 'address', 'secondary_email', 'administrative_bio',
      'emergency_contact_name', 'emergency_contact_phone', 'id_card_number',
      'id_card_date', 'id_card_location', 'tax_id', 'tax_id_date', 'gender',
      'hometown', 'nationality', 'ethnicity', 'religion', 'birthday',
      'birth_place', 'marital_status', 'education_level', 'degree'
    ];

    Object.keys(data).forEach(key => {
      if (allowedFields.includes(key)) {
        (user as any)[key] = data[key];
      }
    });

    if (data.name) user.full_name = data.name; // Mapping for frontend 'name' field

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
