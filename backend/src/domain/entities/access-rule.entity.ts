// Entity AccessRule ánh xạ bảng access_rules trong PostgreSQL, quy định quyền truy cập theo vai trò và vùng.

import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Zone } from './zone.entity';
import { Role } from './role.entity';

@Entity({ name: 'access_rules' })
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
  })
  @JoinColumn({ name: 'role_id' })
  role: Role;

  @Column({ type: 'varchar', length: 50 })
  allowed_days: string;

  @Column({ type: 'time' })
  start_time: string;

  @Column({ type: 'time' })
  end_time: string;
}
