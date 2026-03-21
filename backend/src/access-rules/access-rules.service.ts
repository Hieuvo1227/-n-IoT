import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not, In } from 'typeorm';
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

  async findAll(actor: any): Promise<AccessRule[]> {
    const actorRole = actor?.role?.toUpperCase() || '';
    
    const findOptions: any = {
      relations: ['zone', 'role'],
      order: { id: 'DESC' }
    };

    if (actorRole === 'HR') {
      findOptions.where = {
        role: {
          role_name: Not(In(['ADMIN', 'SUPER_ADMIN']))
        }
      };
    }

    return this.ruleRepo.find(findOptions);
  }

  async findOne(id: number): Promise<AccessRule> {
    const rule = await this.ruleRepo.findOne({
      where: { id },
      relations: ['zone', 'role'],
    });
    if (!rule) throw new NotFoundException(`Access Rule #${id} not found`);
    return rule;
  }

  async create(dto: CreateAccessRuleDto, actor: any): Promise<AccessRule> {
    const { zone_id, role_id, ...rest } = dto;
    
    const zone = await this.zoneRepo.findOneBy({ id: zone_id as any });
    const role = await this.roleRepo.findOneBy({ id: role_id as any });
    
    if (!zone) throw new NotFoundException(`Zone #${zone_id} not found`);
    if (!role) throw new NotFoundException(`Role #${role_id} not found`);

    // ROLE HIERARCHY CHECK: HR cannot target ADMIN or SUPER_ADMIN
    const actorRole = actor.role?.toUpperCase() || '';
    const targetRoleName = role.role_name.toUpperCase();
    if (actorRole === 'HR' && ['ADMIN', 'SUPER_ADMIN'].includes(targetRoleName)) {
      throw new ForbiddenException(`HR users are not authorized to manage policies for ${targetRoleName} role.`);
    }

    const rule = this.ruleRepo.create({
      ...rest,
      zone,
      role
    });
    
    return this.ruleRepo.save(rule);
  }

  async update(id: number, dto: UpdateAccessRuleDto, actor: any): Promise<AccessRule> {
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
      
      // ROLE HIERARCHY CHECK: HR cannot target ADMIN or SUPER_ADMIN
      const actorRole = actor.role?.toUpperCase() || '';
      const targetRoleName = role.role_name.toUpperCase();
      if (actorRole === 'HR' && ['ADMIN', 'SUPER_ADMIN'].includes(targetRoleName)) {
        throw new ForbiddenException(`HR users are not authorized to manage policies for ${targetRoleName} role.`);
      }
      
      rule.role = role;
    }

    Object.assign(rule, rest);
    return this.ruleRepo.save(rule);
  }

  async remove(id: number, actor: any): Promise<void> {
    const rule = await this.findOne(id);
    
    // ROLE HIERARCHY CHECK: HR cannot delete rules targeting ADMIN or SUPER_ADMIN
    const actorRole = actor?.role?.toUpperCase() || '';
    const targetRoleName = rule.role?.role_name?.toUpperCase() || '';
    if (actorRole === 'HR' && ['ADMIN', 'SUPER_ADMIN'].includes(targetRoleName)) {
      throw new ForbiddenException(`HR users are not authorized to delete policies for ${targetRoleName} role.`);
    }

    await this.ruleRepo.delete(id);
  }
}
