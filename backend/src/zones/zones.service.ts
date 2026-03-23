// Service Zones cung cấp các thao tác CRUD cơ bản trên bảng zones qua TypeORM repository.

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateZoneDto } from './dto/create-zone.dto';
import { UpdateZoneDto } from './dto/update-zone.dto';
import { Zone } from '../domain/entities/zone.entity';

@Injectable()
export class ZonesService {
  constructor(
    @InjectRepository(Zone)
    private readonly zoneRepo: Repository<Zone>,
  ) {}

  async create(createZoneDto: CreateZoneDto): Promise<Zone> {
    const zone = this.zoneRepo.create(createZoneDto);
    return this.zoneRepo.save(zone);
  }

  async findAllPublic(): Promise<Zone[]> {
    return this.zoneRepo.find({
      select: ['id', 'zone_name', 'risk_level'],
      order: { id: 'ASC' }
    });
  }

  async findAll(options: { page?: number; limit?: number; search?: string } = {}): Promise<{ data: Zone[]; total: number; page: number; limit: number; totalPages: number }> {
    const { page = 1, limit = 10, search } = options;
    const skip = (page - 1) * limit;

    const query = this.zoneRepo.createQueryBuilder('zone');

    if (search) {
      query.andWhere('zone.zone_name ILIKE :search', { search: `%${search}%` });
    }

    query.orderBy('zone.id', 'ASC')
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

  findOne(id: number) {
    return this.zoneRepo.findOne({ where: { id } });
  }

  update(id: number, updateZoneDto: UpdateZoneDto) {
    return this.zoneRepo.update(id, updateZoneDto);
  }

  remove(id: number) {
    return this.zoneRepo.delete(id);
  }
}
