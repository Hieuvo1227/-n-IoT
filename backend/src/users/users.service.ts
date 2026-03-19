// Service Users cung cấp API tạo và lấy danh sách người dùng, kiểm tra role_id hợp lệ trước khi lưu.

import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from '../domain/entities/user.entity';
import { Role } from '../domain/entities/role.entity';
import { Credential } from '../domain/entities/credential.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    @InjectRepository(Credential)
    private readonly credentialRepo: Repository<Credential>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    const role = await this.roleRepo.findOne({
      where: { id: createUserDto.roleId },
    });
    if (!role) {
      throw new NotFoundException(
        `Role with id ${createUserDto.roleId} not found`,
      );
    }

    const user = this.userRepo.create({
      full_name: createUserDto.full_name,
      email: createUserDto.email,
      employee_code: createUserDto.employee_code ?? null,
      phone: createUserDto.phone ?? null,
      address: createUserDto.address ?? null,
      secondary_email: createUserDto.secondary_email ?? null,
      administrative_bio: createUserDto.administrative_bio ?? null,
      emergency_contact_name: createUserDto.emergency_contact_name ?? null,
      emergency_contact_phone: createUserDto.emergency_contact_phone ?? null,
      id_card_number: createUserDto.id_card_number ?? null,
      id_card_date: createUserDto.id_card_date ?? null,
      id_card_location: createUserDto.id_card_location ?? null,
      tax_id: createUserDto.tax_id ?? null,
      tax_id_date: createUserDto.tax_id_date ?? null,
      gender: createUserDto.gender ?? null,
      hometown: createUserDto.hometown ?? null,
      nationality: createUserDto.nationality ?? null,
      ethnicity: createUserDto.ethnicity ?? null,
      religion: createUserDto.religion ?? null,
      birthday: createUserDto.birthday ?? null,
      birth_place: createUserDto.birth_place ?? null,
      marital_status: createUserDto.marital_status ?? null,
      education_level: createUserDto.education_level ?? null,
      degree: createUserDto.degree ?? null,
      role,
    });

    if (createUserDto.password) {
      user.password = await bcrypt.hash(createUserDto.password, 10);
    }

    return this.userRepo.save(user);
  }

  findAll(): Promise<User[]> {
    return this.userRepo.find({ relations: ['role', 'credentials'] });
  }

  findOneByEmail(email: string): Promise<User | null> {
    return this.userRepo.findOne({
      where: { email },
      relations: ['role'],
      select: ['id', 'email', 'password', 'full_name', 'role'], // include password for login
    });
  }

  findOne(id: string) {
    return this.userRepo.findOne({
      where: { id },
      relations: ['role'],
    });
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    // Special handling for password hashing
    if (updateUserDto.password) {
      updateUserDto.password = await bcrypt.hash(updateUserDto.password, 10);
    }

    Object.assign(user, updateUserDto);
    return this.userRepo.save(user);
  }

  async remove(id: string) {
    const user = await this.userRepo.findOne({ where: { id }, relations: ['role'] });
    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    if (user.email === 'admin@example.com') {
      throw new Error('Master Administrator account cannot be deleted.');
    }

    return this.userRepo.delete(id);
  }

  async findAdminLevelUsers(): Promise<User[]> {
    const adminRoles = ['SUPER_ADMIN', 'HR', 'SECURITY'];
    return this.userRepo.createQueryBuilder('user')
      .leftJoinAndSelect('user.role', 'role')
      .where('role.role_name IN (:...roles)', { roles: adminRoles })
      .getMany();
  }

  async revoke(id: string) {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    // 1. Update user status to SUSPENDED
    user.status = 'SUSPENDED';
    await this.userRepo.save(user);

    // 2. Deactivate all credentials associated with this user
    await this.credentialRepo.update({ user: { id } }, { is_active: false });

    return { message: `Access revoked for user ${user.full_name}`, status: 'SUSPENDED' };
  }

  /**
   * Vô hiệu hóa thẻ RFID bị mất của người dùng hiện tại.
   * Đặt rfid_uid = null và is_active = false cho tất cả credential liên quan.
   */
  async reportLostCard(userId: string): Promise<{ message: string }> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    // Nullify the RFID UID on user record (if stored directly)
    if ('rfid_uid' in user) {
      (user as any).rfid_uid = null;
      await this.userRepo.save(user);
    }

    // Deactivate all associated credentials
    await this.credentialRepo.update(
      { user: { id: userId } },
      { is_active: false },
    );

    return {
      message:
        'Thẻ RFID đã được vô hiệu hóa thành công. Vui lòng liên hệ HR để được cấp thẻ mới.',
    };
  }

  // ─────────────────────────────────────────────────────────────────────
  //  RFID MANAGEMENT
  // ─────────────────────────────────────────────────────────────────────

  /** Lấy danh sách toàn bộ credential của một user */
  async listCredentials(userId: string): Promise<Credential[]> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    return this.credentialRepo.find({ where: { user: { id: userId } } });
  }

  /**
   * Gán thẻ RFID mới cho user.
   * Hành động này tự động vô hiệu hóa tất cả thẻ RFID cũ của user này
   * và đảm bảo UID mới không bị trùng lặp với bất kỳ thẻ đang active nào khác.
   */
  async assignRfid(
    userId: string,
    rfidUid: string,
  ): Promise<Credential> {
    // 1. Kiểm tra UID có đang được sử dụng bởi ai đó khác không
    const existing = await this.credentialRepo.findOne({
      where: { cred_value: rfidUid, is_active: true },
      relations: ['user'],
    });

    if (existing && existing.user?.id !== userId) {
      throw new Error(`Thẻ RFID UID ${rfidUid} đang được sử dụng bởi nhân viên khác (${existing.user?.full_name}).`);
    }

    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    // 2. Vô hiệu hóa tất cả thẻ RFID cũ của user này
    await this.credentialRepo.update(
      { user: { id: userId }, cred_type: 'RFID', is_active: true },
      { is_active: false },
    );

    // 3. Tạo/Cập nhật credential mới
    const credential = this.credentialRepo.create({
      user,
      cred_type: 'RFID',
      cred_value: rfidUid,
      is_active: true,
    });
    return this.credentialRepo.save(credential);
  }

  /** Vô hiệu hóa một credential cụ thể theo ID */
  async revokeCredential(
    credentialId: string,
  ): Promise<{ message: string }> {
    const cred = await this.credentialRepo.findOne({ where: { id: credentialId } });
    if (!cred) throw new NotFoundException('Credential not found');
    cred.is_active = false;
    await this.credentialRepo.save(cred);
    return { message: `Credential ${cred.cred_type}:${cred.cred_value} đã bị vô hiệu hóa.` };
  }
}

