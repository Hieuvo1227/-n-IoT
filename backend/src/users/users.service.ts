// Service Users cung cấp API tạo và lấy danh sách người dùng, kiểm tra role_id hợp lệ trước khi lưu.

import { Injectable, OnModuleInit, NotFoundException, ForbiddenException, ConflictException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not, Like, ILike, In } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { CreateUserDto, UpdateUserDto } from './dto/user.dto';
import { User } from '../domain/entities/user.entity';
import { Role } from '../domain/entities/role.entity';
import { Credential } from '../domain/entities/credential.entity';
import { Department } from '../domain/entities/department.entity';
import { AccessProfile } from '../domain/entities/access-profile.entity';
import { MqttService } from '../mqtt/mqtt.service';

@Injectable()
export class UsersService implements OnModuleInit {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    @InjectRepository(Credential)
    private readonly credentialRepo: Repository<Credential>,
    @InjectRepository(Department)
    private readonly departmentRepo: Repository<Department>,
    @InjectRepository(AccessProfile)
    private readonly profileRepo: Repository<AccessProfile>,
    private readonly eventEmitter: EventEmitter2,
    private readonly mqttService: MqttService,
  ) {}

  async onModuleInit() {
    try {
      // 1. Seed default roles if table is empty
      const roleCount = await this.roleRepo.count();
      if (roleCount === 0) {
        const defaultRoles = [
          { role_name: 'SUPER_ADMIN', description: 'Quản trị viên cao cấp có toàn quyền hệ thống' },
          { role_name: 'HR', description: 'Quản lý nhân sự' },
          { role_name: 'SECURITY', description: 'Nhân viên bảo vệ' },
          { role_name: 'EMPLOYEE', description: 'Nhân viên thông thường' },
        ];
        await this.roleRepo.save(this.roleRepo.create(defaultRoles));
        console.log('[Seed] Đã tạo 4 roles mặc định.');
      }

      // 1.1 Seed default departments if table is empty
      const deptCount = await this.departmentRepo.count();
      if (deptCount === 0) {
        const defaultDepts = [
          { name: 'Engineering', description: 'Hạ tầng kỹ thuật & Phần mềm' },
          { name: 'Human Resources', description: 'Quản trị nguồn nhân lực' },
          { name: 'Security', description: 'Đội ngũ an ninh tòa nhà' },
          { name: 'Finance', description: 'Tài chính & Thanh toán' },
        ];
        await this.departmentRepo.save(this.departmentRepo.create(defaultDepts));
        this.logger.log('[Seed] Đã tạo 4 phòng ban mặc định.');
      }

      // 2. Seed SUPER_ADMIN user from .env if not exists
      const adminEmail = process.env.SEED_ADMIN_EMAIL;
      const adminPassword = process.env.SEED_ADMIN_PASSWORD;
      const adminName = process.env.SEED_ADMIN_NAME ?? 'System Administrator';

      if (adminEmail && adminPassword) {
        const adminRole = await this.roleRepo.findOne({ where: { role_name: 'SUPER_ADMIN' } });
        if (adminRole) {
          const existing = await this.userRepo.findOne({ where: { email: adminEmail }, relations: ['roles'] });
          if (!existing) {
            const hashedPwd = await bcrypt.hash(adminPassword, 10);
            const admin = this.userRepo.create({
              full_name: adminName,
              email: adminEmail,
              password: hashedPwd,
              roles: [adminRole],
              status: 'ACTIVE',
            });
            await this.userRepo.save(admin);
            this.logger.log(`Ensured SUPER_ADMIN role for ${adminEmail}`);
          } else if (!existing.roles || existing.roles.length === 0 || !existing.roles.some(r => r.role_name === 'SUPER_ADMIN')) {
            // Fix: If user exists but lacks SUPER_ADMIN role (post-migration), assign it.
            existing.roles = existing.roles || [];
            if (!existing.roles.some(r => r.role_name === 'SUPER_ADMIN')) {
               existing.roles.push(adminRole);
               await this.userRepo.save(existing);
               console.log(`[Seed] Assigned SUPER_ADMIN role to existing user: ${adminEmail}`);
            }
          }
        }
      }
    } catch (error: any) {
      console.warn('[UsersService] onModuleInit seed skipped:', error.message);
    }
  }
  async create(createUserDto: CreateUserDto): Promise<User> {
    // 0. Check if email already exists
    const existingUser = await this.userRepo.findOne({ where: { email: createUserDto.email } });
    if (existingUser) {
      throw new ConflictException(`Email ${createUserDto.email} đã được sử dụng trong hệ thống.`);
    }

    const result = await this.userRepo.manager.transaction(async (transactionalEntityManager) => {
      const roles = await transactionalEntityManager.find(Role, {
        where: { id: In(createUserDto.roleIds) },
      });
      if (!roles || roles.length === 0) {
        throw new NotFoundException(`No valid roles found for provided IDs`);
      }

      let dept = null;
      if (createUserDto.deptId) {
        dept = await transactionalEntityManager.findOne(Department, { where: { id: createUserDto.deptId } });
      }

      let profile = null;
      if (createUserDto.access_profile_id) {
        profile = await transactionalEntityManager.findOne(AccessProfile, { where: { id: createUserDto.access_profile_id } });
      }

      // 1. Create User
      const user = transactionalEntityManager.create(User, {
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
        roles,
        dept,
        access_profile: profile,
        department: dept ? dept.name : (createUserDto.department ?? null),
      });

      // Handle Password
      const plainPassword = createUserDto.password || this.generateRandomPassword();
      user.password = await bcrypt.hash(plainPassword, 10);

      const savedUser = await transactionalEntityManager.save(user);

      // Emit event for email service (outside transaction but tracked logic)
      this.eventEmitter.emit('user.created', {
        email: savedUser.email,
        password: plainPassword,
        full_name: savedUser.full_name,
      });

      // 2. Provision RFID if included in wizard
      if (createUserDto.rfid_uid) {
        const normalizedUid = createUserDto.rfid_uid.trim().toUpperCase(); // always store uppercase
        const existingRfid = await transactionalEntityManager.findOne(Credential, {
          where: { cred_value: normalizedUid, is_active: true }
        });
        if (existingRfid) {
          throw new Error(`RFID ${normalizedUid} is already active for another user.`);
        }

        const cred = transactionalEntityManager.create(Credential, {
          user: savedUser,
          cred_type: 'RFID',
          cred_value: normalizedUid,
          is_active: true
        });
        await transactionalEntityManager.save(cred);
      }

      return savedUser;
    });

    // Broadcast VIPs after transaction completes
    await this.mqttService.broadcastVips();
    
    return result;
  }

  async findAll(
    requesterRoles?: string[],
    options: { page?: number; limit?: number; search?: string } = {}
  ): Promise<{ data: User[]; total: number; page: number; limit: number; totalPages: number }> {
    const { page = 1, limit = 10, search } = options;
    const skip = (page - 1) * limit;

    const query = this.userRepo.createQueryBuilder('user')
      .leftJoinAndSelect('user.roles', 'roles')
      .leftJoinAndSelect('user.dept', 'dept')
      .leftJoinAndSelect('user.credentials', 'credentials')
      .orderBy('user.created_at', 'DESC')
      .skip(skip)
      .take(limit);

    // Filter HR access
    if (requesterRoles?.includes('HR') && !requesterRoles?.includes('SUPER_ADMIN')) {
      query.andWhere(':restrictedRole NOT IN (SELECT r.role_name FROM roles r INNER JOIN user_roles ur ON r.id = ur.role_id WHERE ur.user_id = user.id)', { restrictedRole: 'SUPER_ADMIN' });
    }

    if (search) {
      query.andWhere('(user.full_name ILIKE :search OR user.employee_code ILIKE :search)', { search: `%${search}%` });
    }

    // Projection Optimization: Only select needed fields instead of SELECT *
    query.select([
      'user.id', 'user.full_name', 'user.email', 'user.employee_code', 
      'user.status', 'user.department', 'user.avatar_url', 'user.created_at',
      'roles.id', 'roles.role_name',
      'dept.id', 'dept.name',
      'credentials.id', 'credentials.cred_type', 'credentials.cred_value', 'credentials.is_active'
    ]);

    // Parallel Execution Optimization
    const [data, total] = await Promise.all([
      query.getMany(),
      query.getCount()
    ]);

    return { 
      data, 
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  async getDepartments(): Promise<Department[]> {
    return this.departmentRepo.find({ order: { name: 'ASC' } });
  }

  async getRoles(): Promise<Role[]> {
    return this.roleRepo.find({ order: { role_name: 'ASC' } });
  }

  findOneByEmail(email: string): Promise<User | null> {
    return this.userRepo.findOne({
      where: { email },
      relations: ['roles'],
      select: ['id', 'email', 'password', 'full_name', 'roles', 'avatar_url'], // include password for login
    });
  }

  async update(id: string, updateUserDto: UpdateUserDto, requesterRoles?: string[]) {
    const user = await this.userRepo.findOne({ where: { id }, relations: ['roles', 'dept'] });
    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    // Security check: HR cannot modify SUPER_ADMIN
    if (requesterRoles?.includes('HR') && !requesterRoles?.includes('SUPER_ADMIN') && user.roles?.some(r => r.role_name === 'SUPER_ADMIN')) {
      throw new ForbiddenException('HR are not allowed to manage Administrator level accounts.');
    }

    // Special handling for password hashing
    if (updateUserDto.password) {
      updateUserDto.password = await bcrypt.hash(updateUserDto.password, 10);
    }

    if (updateUserDto.deptId) {
      const dept = await this.departmentRepo.findOne({ where: { id: updateUserDto.deptId } });
      if (dept) {
        user.dept = dept;
        user.department = dept.name;
      }
    }

    if (updateUserDto.roleIds) {
      const roles = await this.roleRepo.find({ where: { id: In(updateUserDto.roleIds) } });
      if (roles && roles.length > 0) {
        user.roles = roles;
      }
    }

    Object.assign(user, updateUserDto);
    return this.userRepo.save(user);
  }

  async findOne(id: string): Promise<User | null> {
    return this.userRepo.findOne({
      where: { id },
      relations: ['roles', 'dept', 'access_profile'],
    });
  }

  async findAllByDept(deptId: string): Promise<User[]> {
    return this.userRepo.find({
      where: { dept: { id: deptId } },
      relations: ['roles'],
    });
  }

  async remove(id: string, requesterRoles?: string[]) {
    const user = await this.userRepo.findOne({ where: { id }, relations: ['roles'] });
    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    // Security check: HR cannot delete SUPER_ADMIN
    if (requesterRoles?.includes('HR') && !requesterRoles?.includes('SUPER_ADMIN') && user.roles?.some(r => r.role_name === 'SUPER_ADMIN')) {
      throw new ForbiddenException('HR are not allowed to delete Administrator level accounts.');
    }

    if (user.email === 'admin@example.com') {
      throw new Error('Master Administrator account cannot be deleted.');
    }

    return this.userRepo.delete(id);
  }

  async findAdminLevelUsers(options: { page?: number; limit?: number; search?: string; role?: string; status?: string } = {}): Promise<{ data: User[]; total: number; page: number; limit: number; totalPages: number }> {
    const adminRoles = ['SUPER_ADMIN', 'HR', 'SECURITY'];
    const { page = 1, limit = 10, search, role, status } = options;
    const skip = (page - 1) * limit;

    const query = this.userRepo.createQueryBuilder('user')
      .leftJoinAndSelect('user.roles', 'roles')
      .leftJoinAndSelect('user.dept', 'dept')
      .select([
        'user.id', 'user.full_name', 'user.email', 'user.employee_code', 
        'user.status', 'user.department', 'user.avatar_url', 'user.created_at',
        'roles.id', 'roles.role_name',
        'dept.id', 'dept.name'
      ])
      // Use subquery for role filtering to avoid TypeORM 'collection filtering' gotcha
      .where((qb) => {
        const subQuery = qb.subQuery()
          .select('1')
          .from('user_roles', 'ur')
          .innerJoin(Role, 'r', 'r.id = ur.role_id')
          .where('ur.user_id = user.id')
          .andWhere('r.role_name IN (:...roles)', { roles: adminRoles })
          .getQuery();
        return `EXISTS ${subQuery}`;
      });

    if (search) {
      query.andWhere('(user.full_name ILIKE :search OR user.employee_code ILIKE :search OR user.email ILIKE :search)', { search: `%${search}%` });
    }

    if (role && role !== 'ALL') {
      query.andWhere((qb) => {
        const subQuery = qb.subQuery()
          .select('1')
          .from('user_roles', 'ur')
          .innerJoin(Role, 'r', 'r.id = ur.role_id')
          .where('ur.user_id = user.id')
          .andWhere('r.role_name = :role', { role })
          .getQuery();
        return `EXISTS ${subQuery}`;
      });
    }

    if (status && status !== 'ALL') {
      query.andWhere('user.status = :status', { status });
    }

    query.orderBy('user.created_at', 'DESC')
      .skip(skip)
      .take(limit);

    const [data, total] = await Promise.all([
      query.getMany(),
      query.getCount()
    ]);

    return { 
      data, 
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  async revoke(id: string, requesterRoles?: string[]) {
    const user = await this.userRepo.findOne({ where: { id }, relations: ['roles'] });
    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    // Security check
    if (requesterRoles?.includes('HR') && !requesterRoles?.includes('SUPER_ADMIN') && user.roles?.some(r => r.role_name === 'SUPER_ADMIN')) {
      throw new ForbiddenException('HR are not allowed to revoke Administrator access.');
    }

    // 1. Update user status to SUSPENDED
    user.status = 'SUSPENDED';
    await this.userRepo.save(user);

    // 2. Deactivate all credentials associated with this user
    await this.credentialRepo.update({ user: { id } }, { is_active: false });

    await this.mqttService.broadcastVips();

    return { message: `Access revoked for user ${user.full_name}`, status: 'SUSPENDED' };
  }

  async offboard(id: string, requesterRoles?: string[]) {
    const result = await this.userRepo.manager.transaction(async (transactionalEntityManager) => {
      const user = await transactionalEntityManager.findOne(User, { 
        where: { id }, 
        relations: ['roles'] 
      });

      if (!user) {
        throw new NotFoundException(`User with id ${id} not found`);
      }

      // Security check
      if (requesterRoles?.includes('HR') && !requesterRoles?.includes('SUPER_ADMIN') && user.roles?.some(r => r.role_name === 'SUPER_ADMIN')) {
        throw new ForbiddenException('HR are not allowed to offboard Administrator accounts.');
      }

      // 1. Update user status to SUSPENDED/TERMINATED
      user.status = 'SUSPENDED';
      await transactionalEntityManager.save(user);

      // 2. Deactivate all credentials associated with this user
      await transactionalEntityManager.update(Credential, { user: { id } }, { is_active: false });

      // 3. Emit Event so MQTT can catch it and propagate to ESP32s
      this.eventEmitter.emit('user.offboarded', { userId: user.id, username: user.full_name });

      return { 
        message: `Tài khoản ${user.full_name} đã bị đình chỉ hoạt động và gỡ bỏ toàn bộ quyền truy cập.`, 
        status: 'SUSPENDED' 
      };
    });
    
    await this.mqttService.broadcastVips();
    return result;
  }


  async reportLostCard(userId: string): Promise<{ message: string }> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    // Deactivate all associated credentials
    await this.credentialRepo.update(
      { user: { id: userId } },
      { is_active: false },
    );

    await this.mqttService.broadcastVips();

    return {
      message:
        'Thẻ RFID đã được vô hiệu hóa thành công. Vui lòng liên hệ HR để được cấp thẻ mới.',
    };
  }

  // ─────────────────────────────────────────────────────────────────────
  //  RFID MANAGEMENT
  // ─────────────────────────────────────────────────────────────────────

  /** Lấy danh sách toàn bộ credential của một user */
  async listCredentials(userId: string, requesterRoles?: string[]): Promise<Credential[]> {
    const user = await this.userRepo.findOne({ where: { id: userId }, relations: ['roles'] });
    if (!user) throw new NotFoundException('User not found');

    // Security check
    if (requesterRoles?.includes('HR') && !requesterRoles?.includes('SUPER_ADMIN') && user.roles?.some(r => r.role_name === 'SUPER_ADMIN')) {
      throw new ForbiddenException('Unauthorized to view Administrator credentials.');
    }

    return this.credentialRepo.find({ where: { user: { id: userId } } });
  }

  /**
   * Gán thẻ RFID mới cho user.
   */
  async assignRfid(
    userId: string,
    rfidUid: string,
    requesterRoles?: string[],
  ): Promise<Credential> {
    // Normalize to uppercase — ESP32 always sends hex UIDs in uppercase
    rfidUid = rfidUid.trim().toUpperCase();

    const user = await this.userRepo.findOne({ where: { id: userId }, relations: ['roles'] });
    if (!user) throw new NotFoundException('User not found');

    // Security check: HR cannot provision cards for SUPER_ADMIN
    if (requesterRoles?.includes('HR') && !requesterRoles?.includes('SUPER_ADMIN') && user.roles?.some(r => r.role_name === 'SUPER_ADMIN')) {
      throw new ForbiddenException('HR are not allowed to provision RFID credentials for Administrators.');
    }

    // 1. Kiểm tra UID có đang được sử dụng bởi ai đó khác không
    const existing = await this.credentialRepo.findOne({
      where: { cred_value: rfidUid, is_active: true },
      relations: ['user'],
    });

    if (existing && existing.user?.id !== userId) {
      throw new Error(`Thẻ RFID UID ${rfidUid} đang được sử dụng bởi nhân viên khác (${existing.user?.full_name}).`);
    }

    // 2. Vô hiệu hóa tất cả thẻ RFID cũ của user này (Sử dụng QueryBuilder để chính xác hơn với relation)
    await this.credentialRepo.createQueryBuilder()
      .update(Credential)
      .set({ is_active: false })
      .where('user_id = :userId AND cred_type = :type AND is_active = :active', {
        userId,
        type: 'RFID',
        active: true
      })
      .execute();

    // 3. Tìm thẻ hiện có trong DB (đã exist nhưng inactive) hoặc tạo mới
    const maybeExisting = await this.credentialRepo.findOne({
      where: { cred_value: rfidUid },
      relations: ['user']
    });

    if (maybeExisting) {
      maybeExisting.user = user;
      maybeExisting.is_active = true;
      const saved = await this.credentialRepo.save(maybeExisting);
      await this.mqttService.broadcastVips();
      return saved;
    }

    const credential = this.credentialRepo.create({
      user,
      cred_type: 'RFID',
      cred_value: rfidUid,
      is_active: true,
    });
    const saved = await this.credentialRepo.save(credential);
    await this.mqttService.broadcastVips();
    return saved;
  }

  /** Vô hiệu hóa một credential cụ thể theo ID */
  async revokeCredential(
    credentialId: string,
    requesterRoles?: string[],
  ): Promise<{ message: string }> {
    const cred = await this.credentialRepo.findOne({ 
      where: { id: credentialId },
      relations: ['user', 'user.roles']
    });
    if (!cred) throw new NotFoundException('Credential not found');

    // Security check
    if (requesterRoles?.includes('HR') && !requesterRoles?.includes('SUPER_ADMIN') && cred.user?.roles?.some(r => r.role_name === 'SUPER_ADMIN')) {
      throw new ForbiddenException('HR cannot revoke Administrator credentials.');
    }

    cred.is_active = false;
    await this.credentialRepo.save(cred);
    await this.mqttService.broadcastVips();
    return { message: `Credential ${cred.cred_type}:${cred.cred_value} đã bị vô hiệu hóa.` };
  }

  /**
   * Sinh mật khẩu ngẫu nhiên cho nhân viên mới
   */
  private generateRandomPassword(length = 12): string {
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+';
    let retVal = '';
    for (let i = 0, n = charset.length; i < length; ++i) {
      retVal += charset.charAt(Math.floor(Math.random() * n));
    }
    return retVal;
  }
}
