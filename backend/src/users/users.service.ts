// Service Users cung cấp API tạo và lấy danh sách người dùng, kiểm tra role_id hợp lệ trước khi lưu.

import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from '../domain/entities/user.entity';
import { Role } from '../domain/entities/role.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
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
      role,
    });

    if (createUserDto.password) {
      user.password = await bcrypt.hash(createUserDto.password, 10);
    }

    return this.userRepo.save(user);
  }

  findAll(): Promise<User[]> {
    return this.userRepo.find({ relations: ['role'] });
  }

  findOneByEmail(email: string): Promise<User | null> {
    return this.userRepo.findOne({
      where: { email },
      relations: ['role'],
      select: ['id', 'email', 'password', 'full_name', 'role'], // include password for login
    });
  }

  findOne(id: number) {
    return this.userRepo.findOne({
      where: { id: id as any },
      relations: ['role'],
    });
  }

  update(id: number, updateUserDto: UpdateUserDto) {
    return this.userRepo.update(id as any, updateUserDto);
  }

  remove(id: number) {
    return this.userRepo.delete(id as any);
  }
}
