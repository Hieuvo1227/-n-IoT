// Entity Zone ánh xạ bảng zones trong PostgreSQL, biểu diễn khu vực / vùng truy cập và mức độ rủi ro.

import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { AccessRule } from './access-rule.entity';
import { Device } from './device.entity';

@Entity({ name: 'zones' })
export class Zone {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 100 })
  zone_name: string;

  @Column({ type: 'varchar', length: 20, default: 'LOW' })
  risk_level: string;

  @OneToMany(() => AccessRule, (accessRule) => accessRule.zone)
  accessRules: AccessRule[];

  @OneToMany(() => Device, (device) => device.zone)
  devices: Device[];
}

