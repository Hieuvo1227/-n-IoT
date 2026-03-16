// Service Devices cung cấp API tạo và lấy danh sách thiết bị, gắn thiết bị với zone nếu có zoneId hợp lệ.

import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateDeviceDto } from './dto/create-device.dto';
import { UpdateDeviceDto } from './dto/update-device.dto';
import { Device } from '../domain/entities/device.entity';
import { Zone } from '../domain/entities/zone.entity';

@Injectable()
export class DevicesService {
  constructor(
    @InjectRepository(Device)
    private readonly deviceRepo: Repository<Device>,
    @InjectRepository(Zone)
    private readonly zoneRepo: Repository<Zone>,
  ) {}

  async create(createDeviceDto: CreateDeviceDto): Promise<Device> {
    let zone: Zone | null = null;
    if (createDeviceDto.zoneId !== undefined) {
      zone = await this.zoneRepo.findOne({
        where: { id: createDeviceDto.zoneId },
      });
      if (!zone) {
        throw new NotFoundException(
          `Zone with id ${createDeviceDto.zoneId} not found`,
        );
      }
    }

    const device = this.deviceRepo.create({
      mac_address: createDeviceDto.mac_address,
      device_name: createDeviceDto.device_name,
      zone: zone ?? null,
    });

    return this.deviceRepo.save(device);
  }

  findAll(): Promise<Device[]> {
    return this.deviceRepo.find({ relations: ['zone'] });
  }

  findOne(id: number) {
    return this.deviceRepo.findOne({
      where: { id: id as any },
      relations: ['zone'],
    });
  }

  update(id: number, updateDeviceDto: UpdateDeviceDto) {
    return this.deviceRepo.update(id as any, updateDeviceDto);
  }

  remove(id: number) {
    return this.deviceRepo.delete(id as any);
  }
}
