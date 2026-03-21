import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Department } from '../domain/entities/department.entity';

@Injectable()
export class DepartmentsService {
  constructor(
    @InjectRepository(Department)
    private readonly departmentRepo: Repository<Department>,
  ) {}

  async findAll() {
    return this.departmentRepo.find({
      order: { name: 'ASC' },
      relations: ['users'],
    });
  }

  async findOne(id: string) {
    const dept = await this.departmentRepo.findOne({
      where: { id },
      relations: ['users'],
    });
    if (!dept) throw new NotFoundException('Phòng ban không tồn tại');
    return dept;
  }

  async create(data: { name: string; description?: string }) {
    const exists = await this.departmentRepo.findOne({ where: { name: data.name } });
    if (exists) throw new ConflictException('Phòng ban này đã tồn tại');

    const dept = this.departmentRepo.create(data);
    return this.departmentRepo.save(dept);
  }

  async update(id: string, data: { name?: string; description?: string }) {
    const dept = await this.findOne(id);
    
    if (data.name && data.name !== dept.name) {
      const exists = await this.departmentRepo.findOne({ where: { name: data.name } });
      if (exists) throw new ConflictException('Tên phòng ban này đã bị trùng');
    }

    Object.assign(dept, data);
    return this.departmentRepo.save(dept);
  }

  async remove(id: string) {
    const dept = await this.findOne(id);
    // Check if department has users
    if (dept.users && dept.users.length > 0) {
      throw new ConflictException('Không thể xóa phòng ban đang có nhân sự');
    }
    return this.departmentRepo.remove(dept);
  }
}
