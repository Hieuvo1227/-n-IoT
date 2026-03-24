import { Injectable, NotFoundException, Inject, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClientProxy } from '@nestjs/microservices';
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
    @Inject('MQTT_CLIENT') private readonly mqttClient: ClientProxy,
  ) {}

  async create(createDeviceDto: CreateDeviceDto): Promise<Device> {
    // 1. Check if MAC address already exists
    const existing = await this.deviceRepo.findOne({ where: { mac_address: createDeviceDto.mac_address } });
    if (existing) {
      throw new ConflictException(`Thiết bị với mã MAC ${createDeviceDto.mac_address} đã tồn tại trong hệ thống.`);
    }

    if (createDeviceDto.mac_address && createDeviceDto.mac_address.length > 17) {
      throw new BadRequestException('Mã MAC không đúng định dạng (tối đa 17 ký tự).');
    }

    let zone: Zone | null = null;
    // 2. Safe zoneId handling (check for numeric conversion if it's sent as string)
    const zoneId = createDeviceDto.zoneId ? Number(createDeviceDto.zoneId) : null;
    
    if (zoneId && !isNaN(zoneId)) {
      zone = await this.zoneRepo.findOne({
        where: { id: zoneId },
      });
      if (!zone) {
        throw new NotFoundException(
          `Zone with id ${zoneId} not found`,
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

  async findAll(options: { page?: number; limit?: number; search?: string } = {}): Promise<{ data: Device[]; total: number; page: number; limit: number; totalPages: number; serverTime: string }> {
    const { page = 1, limit = 10, search } = options;
    const skip = (page - 1) * limit;

    const query = this.deviceRepo.createQueryBuilder('device')
      .leftJoinAndSelect('device.zone', 'zone');

    if (search) {
      query.andWhere('(device.device_name ILIKE :search OR device.mac_address ILIKE :search)', { search: `%${search}%` });
    }

    query.orderBy('device.id', 'ASC') // Or any other field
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
      totalPages: Math.ceil(total / limit),
      serverTime: new Date().toISOString()
    };
  }

  findOne(id: string) {
    return this.deviceRepo.findOne({
      where: { id: id as any },
      relations: ['zone'],
    });
  }

  async update(id: string, updateDeviceDto: UpdateDeviceDto) {
    const device = await this.deviceRepo.findOne({
      where: { id: id as any },
      relations: ['zone'],
    });

    if (!device) {
      throw new NotFoundException(`Device with id ${id} not found`);
    }

    if (updateDeviceDto.zoneId !== undefined) {
      const zoneId = updateDeviceDto.zoneId ? Number(updateDeviceDto.zoneId) : null;
      if (zoneId && !isNaN(zoneId)) {
        const zone = await this.zoneRepo.findOne({
          where: { id: zoneId },
        });
        if (!zone) {
          throw new NotFoundException(
            `Zone with id ${zoneId} not found`,
          );
        }
        device.zone = zone;
      } else {
        device.zone = null;
      }
    }

    if (updateDeviceDto.device_name) {
      device.device_name = updateDeviceDto.device_name;
    }

    if (updateDeviceDto.mac_address) {
      device.mac_address = updateDeviceDto.mac_address;
    }

    return this.deviceRepo.save(device);
  }

  remove(id: string) {
    return this.deviceRepo.delete(id as any);
  }

  async updateMetrics(mac: string, uptime: number, memory: number) {
    const device = await this.deviceRepo.findOne({ where: { mac_address: mac } });
    if (device) {
      device.uptime = uptime;
      device.memory_usage = memory;
      device.last_heartbeat = new Date();
      device.status = 'ONLINE';
      await this.deviceRepo.save(device);
    }
  }

  async reboot(id: string) {
    const device = await this.findOne(id);
    if (!device) throw new NotFoundException('Device not found');

    const topic = `sams/door/response/${device.mac_address}`;
    this.mqttClient.emit(topic, { command: 'REBOOT' });
    
    return { success: true, message: `Reboot command sent to ${device.device_name}` };
  }

  async rebootAll() {
    const devices = await this.deviceRepo.find();
    const results = [];
    
    for (const device of devices) {
      const topic = `sams/door/response/${device.mac_address}`;
      this.mqttClient.emit(topic, { command: 'REBOOT' });
      results.push(device.device_name);
    }
    
    return { 
      success: true, 
      message: `Reboot command sent to ${devices.length} devices: ${results.join(', ')}` 
    };
  }
}
