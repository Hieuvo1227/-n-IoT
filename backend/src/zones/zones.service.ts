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

  findAll(): Promise<Zone[]> {
    return this.zoneRepo.find();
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
