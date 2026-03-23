import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccessRequestsService } from './access-requests.service';
import { AccessRequestsController } from './access-requests.controller';
import { AccessRequest } from '../domain/entities/access-request.entity';
import { User } from '../domain/entities/user.entity';
import { Zone } from '../domain/entities/zone.entity';
import { AccessRule } from '../domain/entities/access-rule.entity';
import { AccessProfile } from '../domain/entities/access-profile.entity';
import { GuestsModule } from '../guests/guests.module';


@Module({
  imports: [
    TypeOrmModule.forFeature([
      AccessRequest,
      User,
      Zone,
      AccessRule,
      AccessProfile,
    ]),
    GuestsModule,
  ],
  providers: [AccessRequestsService],
  controllers: [AccessRequestsController],
  exports: [AccessRequestsService],
})
export class AccessRequestsModule {}
