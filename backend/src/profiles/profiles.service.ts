import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccessProfile } from '../domain/entities/access-profile.entity';
import { CreateAccessProfileDto, UpdateAccessProfileDto } from './dto/access-profile.dto';

@Injectable()
export class AccessProfilesService {
  constructor(
    @InjectRepository(AccessProfile)
    private readonly profileRepo: Repository<AccessProfile>,
  ) {}

  async create(createDto: CreateAccessProfileDto): Promise<AccessProfile> {
    const profile = this.profileRepo.create(createDto);
    return this.profileRepo.save(profile);
  }

  async findAll(): Promise<AccessProfile[]> {
    return this.profileRepo.find({ relations: ['accessRules', 'accessRules.zone'] });
  }

  async findOne(id: string): Promise<AccessProfile> {
    const profile = await this.profileRepo.findOne({
      where: { id },
      relations: ['accessRules', 'accessRules.zone'],
    });
    if (!profile) throw new NotFoundException(`Access Profile with ID ${id} not found`);
    return profile;
  }

  async update(id: string, updateDto: UpdateAccessProfileDto): Promise<AccessProfile> {
    const profile = await this.findOne(id);
    Object.assign(profile, updateDto);
    return this.profileRepo.save(profile);
  }

  async remove(id: string): Promise<void> {
    const profile = await this.findOne(id);
    await this.profileRepo.remove(profile);
  }
}
