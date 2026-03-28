import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { parse } from 'csv-parse';
import * as bcrypt from 'bcrypt';
import { User } from '../domain/entities/user.entity';
import { Role } from '../domain/entities/role.entity';

interface CsvUserRow {
  full_name: string;
  email: string;
  employee_code?: string;
  role_name: string;
  department?: string;
  phone?: string;
}

@Injectable()
export class UsersImportService {
  private readonly logger = new Logger(UsersImportService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
  ) {}

  async importUsers(buffer: Buffer): Promise<{
    total: number;
    success: number;
    failed: number;
    errors: { row: number; reason: string }[];
  }> {
    const results = {
      total: 0,
      success: 0,
      failed: 0,
      errors: [] as { row: number; reason: string }[],
    };

    const records = await this.parseCsv(buffer);
    results.total = records.length;

    // Fetch all roles once to optimize lookup
    const roles = await this.roleRepo.find();
    const roleMap = new Map(roles.map(r => [r.role_name.toUpperCase(), r]));

    for (let i = 0; i < records.length; i++) {
      const row = records[i] as CsvUserRow;
      const rowNum = i + 2; // +1 for 0-index, +1 for header row

      try {
        await this.processRow(row, roleMap);
        results.success++;
      } catch (error: Error | any) {
        results.failed++;
        const errorMessage = error instanceof Error ? error.message : 'Unknown validation error';
        results.errors.push({
          row: rowNum,
          reason: errorMessage,
        });
        this.logger.warn(`Failed to import row ${rowNum}: ${errorMessage}`);
      }
    }

    return results;
  }

  private async processRow(row: CsvUserRow, roleMap: Map<string, Role>) {
    const { full_name, email, employee_code, role_name, department, phone } = row;

    // 1. Basic Validation
    if (!full_name || !email || !role_name) {
      throw new Error('Missing required fields: full_name, email, or role_name');
    }

    // 2. Validate Role
    const role = roleMap.get(role_name.trim().toUpperCase());
    if (!role) {
      throw new Error(`Invalid role name: ${role_name}`);
    }

    // 3. Validate Uniqueness (Email)
    const existingEmail = await this.userRepo.findOne({ where: { email: email.trim() } });
    if (existingEmail) {
      throw new Error(`Email ${email} already exists`);
    }

    // 4. Validate Uniqueness (Employee Code)
    if (employee_code) {
      const existingCode = await this.userRepo.findOne({ where: { employee_code: employee_code.trim() } });
      if (existingCode) {
        throw new Error(`Employee code ${employee_code} already exists`);
      }
    }

    // 5. Create User
    const defaultPassword = 'Sams@2024'; // Standard default for new imports
    const hashedPassword = await bcrypt.hash(defaultPassword, 10);

    const user = this.userRepo.create({
      full_name: full_name.trim(),
      email: email.trim(),
      employee_code: employee_code ? employee_code.trim() : null,
      department: department ? department.trim() : null,
      phone: phone ? phone.trim() : null,
      roles: [role],
      password: hashedPassword,
      status: 'ACTIVE',
    });

    await this.userRepo.save(user);
  }

  private parseCsv(buffer: Buffer): Promise<CsvUserRow[]> {
    return new Promise((resolve, reject) => {
      parse(
        buffer,
        {
          columns: true,
          skip_empty_lines: true,
          trim: true,
        },
        (err, records) => {
          if (err) reject(err);
          else resolve(records as CsvUserRow[]);
        },
      );
    });
  }
}
