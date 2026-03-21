import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Role } from '../domain/entities/role.entity';
import { User } from '../domain/entities/user.entity';

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async onModuleInit() {
    await this.seedRoles();
    await this.seedUsers();
    
    // Debug: List all users
    const allUsers = await this.userRepo.find({ relations: ['role'] });
    this.logger.log(`Seeded users: ${allUsers.map(u => `${u.email} (${u.role?.role_name})`).join(', ')}`);
  }

  private async seedRoles() {
    const roles = [
      { role_name: 'SUPER_ADMIN', description: 'System owner with full configuration access' },
      { role_name: 'HR', description: 'HR Manager for user and access rules management' },
      { role_name: 'SECURITY', description: 'Security personnel for live monitoring' },
      { role_name: 'MANAGER', description: 'Department Head with access to internal team records' },
      { role_name: 'USER', description: 'Regular staff member' },
    ];

    for (const r of roles) {
      const exists = await this.roleRepo.findOne({ where: { role_name: r.role_name } });
      if (!exists) {
        await this.roleRepo.save(this.roleRepo.create(r));
        this.logger.log(`Role ${r.role_name} created.`);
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
      'SUPER_ADMIN'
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
      'SECURITY'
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

  private async createUserIfNotExist(email: string, full_name: string, code: string, pass: string, roleName: string) {
    const user = await this.userRepo.findOne({ where: { email }, relations: ['role'] });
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
        role,
        status: 'ACTIVE',
      });
      await this.userRepo.save(newUser);
      this.logger.log(`User created: ${email} (${roleName})`);
    } else if (user.role?.role_name !== roleName) {
      // Role mismatch logic (migration for SUPER_ADMIN refresh)
      user.role = role;
      await this.userRepo.save(user);
      this.logger.log(`User role synchronized: ${email} -> ${roleName}`);
    }
  }
}
