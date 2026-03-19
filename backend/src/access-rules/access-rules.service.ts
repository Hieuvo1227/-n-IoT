import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccessRule } from '../domain/entities/access-rule.entity';
import { CreateAccessRuleDto } from './dto/create-access-rule.dto';
import { UpdateAccessRuleDto } from './dto/update-access-rule.dto';
import { Zone } from '../domain/entities/zone.entity';
import { Role } from '../domain/entities/role.entity';

@Injectable()
export class AccessRulesService {
  constructor(
    @InjectRepository(AccessRule)
    private readonly ruleRepo: Repository<AccessRule>,
    @InjectRepository(Zone)
    private readonly zoneRepo: Repository<Zone>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
  ) {}

  findAll(): Promise<AccessRule[]> {
    return this.ruleRepo.find({ 
      relations: ['zone', 'role'],
      order: { id: 'DESC' }
    });
  }

  async findOne(id: number): Promise<AccessRule> {
    const rule = await this.ruleRepo.findOne({
      where: { id },
      relations: ['zone', 'role'],
    });
    if (!rule) throw new NotFoundException(`Access Rule #${id} not found`);
    return rule;
  }

  async create(dto: CreateAccessRuleDto): Promise<AccessRule> {
    const { zone_id, role_id, ...rest } = dto;
    
    const zone = await this.zoneRepo.findOneBy({ id: zone_id as any });
    const role = await this.roleRepo.findOneBy({ id: role_id as any });
    
    if (!zone) throw new NotFoundException(`Zone #${zone_id} not found`);
    if (!role) throw new NotFoundException(`Role #${role_id} not found`);

    const rule = this.ruleRepo.create({
      ...rest,
      zone,
      role
    });
    
    return this.ruleRepo.save(rule);
  }

  async update(id: number, dto: UpdateAccessRuleDto): Promise<AccessRule> {
    const rule = await this.findOne(id);
    const { zone_id, role_id, ...rest } = dto;

    if (zone_id) {
      const zone = await this.zoneRepo.findOneBy({ id: zone_id as any });
      if (!zone) throw new NotFoundException(`Zone #${zone_id} not found`);
      rule.zone = zone;
    }

    if (role_id) {
      const role = await this.roleRepo.findOneBy({ id: role_id as any });
      if (!role) throw new NotFoundException(`Role #${role_id} not found`);
      rule.role = role;
    }

    Object.assign(rule, rest);
    return this.ruleRepo.save(rule);
  }

  async remove(id: number): Promise<void> {
    const result = await this.ruleRepo.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Access Rule #${id} not found`);
    }
  }
}
