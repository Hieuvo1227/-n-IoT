import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Role } from '../domain/entities/role.entity';
import { User } from '../domain/entities/user.entity';
import { Credential } from '../domain/entities/credential.entity';

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Credential)
    private readonly credentialRepo: Repository<Credential>,
  ) {}

  async onModuleInit() {
    this.logger.log('Starting SAMS Seed sequence...');
    await this.seedRoles();
    await this.seedUsers();
    
    // Debug: List all users
    const allUsers = await this.userRepo.find({ relations: ['roles'] });
    this.logger.log(`Seeded users: ${allUsers.map(u => `${u.email} (${u.roles?.map(r => r.role_name).join('/')})`).join(', ')}`);
  }

  private async seedRoles() {
    const roles = [
      { role_name: 'SUPER_ADMIN', description: 'System owner with full configuration access' },
      { role_name: 'HR', description: 'HR Manager for user and access rules management' },
      { role_name: 'SECURITY', description: 'Security personnel for live monitoring' },
      { role_name: 'MANAGER', description: 'Department Head with access to internal team records' },
      { role_name: 'EMPLOYEE', description: 'Regular staff member' },
    ];

    for (const r of roles) {
      const exists = await this.roleRepo.findOne({ where: { role_name: r.role_name } });
      if (!exists) {
        await this.roleRepo.save(this.roleRepo.create(r));
        this.logger.log(`[Seed] Role ${r.role_name} created.`);
      }
    }
  }

  private async seedUsers() {
    // 1. Super Admin
    await this.createUserIfNotExist(
      'admin@example.com', 
      'SAMS Super Admin', 
      'SYS001', 
      'admin123', 
      'SUPER_ADMIN',
      'RFID_ADMIN_001'
    );

    // 2. HR Manager
    await this.createUserIfNotExist(
      'hr@example.com', 
      'HR Manager', 
      'HR001', 
      'hr123', 
      'HR'
    );

    // 3. Security Guard
    await this.createUserIfNotExist(
      'guard@example.com', 
      'Security Guard', 
      'SEC001', 
      'guard123', 
      'SECURITY',
      'RFID_GUARD_001'
    );

    // 4. Regular User
    await this.createUserIfNotExist(
      'user@example.com', 
      'Regular Staff', 
      'EMP001', 
      'user123', 
      'USER'
    );
  }

  private async createUserIfNotExist(
    email: string, 
    full_name: string, 
    code: string, 
    pass: string, 
    roleName: string,
    defaultCredential?: string
  ) {
    let user = await this.userRepo.findOne({ 
      where: { email }, 
      relations: ['roles', 'credentials'] 
    });
    const role = await this.roleRepo.findOne({ where: { role_name: roleName } });
    
    if (!role) {
      this.logger.error(`Role ${roleName} not found during seeding!`);
      return;
    }

    if (!user) {
      const newUser = this.userRepo.create({
        full_name,
        email,
        employee_code: code,
        password: await bcrypt.hash(pass, 10),
        roles: [role],
        status: 'ACTIVE',
      });
      user = await this.userRepo.save(newUser);
      this.logger.log(`[Seed] User created: ${email} (${roleName})`);
    } else if (!user.roles?.some(r => r.role_name === roleName)) {
      user.roles = [...(user.roles || []), role];
      user = await this.userRepo.save(user);
      this.logger.log(`[Seed] User role synchronized: ${email} -> ${roleName}`);
    }

    // Handle Credential for VIP (SUPER_ADMIN, SECURITY)
    if (defaultCredential && user) {
      const hasActiveCred = user.credentials?.some(c => c.is_active);
      if (!hasActiveCred) {
        const newCred = this.credentialRepo.create({
          user,
          cred_type: 'RFID',
          cred_value: defaultCredential,
          is_active: true,
        });
        await this.credentialRepo.save(newCred);
        this.logger.log(`[Seed] Primary Credential assigned to ${email}: ${defaultCredential}`);
      }
    }
  }
}
