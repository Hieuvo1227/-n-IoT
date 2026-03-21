// Entity AccessRule ánh xạ bảng access_rules trong PostgreSQL, quy định quyền truy cập theo vai trò và vùng.

import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Zone } from './zone.entity';
import { Role } from './role.entity';
import { AccessProfile } from './access-profile.entity';

@Entity({ name: 'access_rules' })
@Index(['zone', 'role']) 
@Index(['zone', 'profile'])
export class AccessRule {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Zone, (zone) => zone.accessRules, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'zone_id' })
  zone: Zone;

  @ManyToOne(() => Role, (role) => role.accessRules, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'role_id' })
  role: Role | null;

  @ManyToOne(() => AccessProfile, (profile) => profile.accessRules, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'profile_id' })
  profile: AccessProfile | null;

  @Column({ type: 'simple-array' })
  allowed_days: string[];

  @Column({ type: 'time' })
  start_time: string;

  @Column({ type: 'time' })
  end_time: string;
}
