import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccessRulesService } from './access-rules.service';
import { AccessRulesController } from './access-rules.controller';
import { AccessRule } from '../domain/entities/access-rule.entity';
import { Zone } from '../domain/entities/zone.entity';
import { Role } from '../domain/entities/role.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AccessRule, Zone, Role])],
  providers: [AccessRulesService],
  controllers: [AccessRulesController],
  exports: [AccessRulesService],
})
export class AccessRulesModule {}
