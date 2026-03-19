// Entity Device ánh xạ bảng devices trong PostgreSQL, đại diện cho thiết bị cửa / đầu đọc tại từng vùng.

import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Zone } from './zone.entity';

@Entity({ name: 'devices' })
export class Device {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 17, unique: true })
  mac_address: string;

  @Column({ type: 'varchar', length: 100 })
  device_name: string;

  @ManyToOne(() => Zone, (zone) => zone.devices, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'zone_id' })
  zone: Zone | null;

  @Column({ type: 'varchar', length: 20, default: 'OFFLINE' })
  status: string;

  @Column({ type: 'timestamp', nullable: true })
  last_heartbeat: Date | null;

  @Column({ type: 'int', default: 0 })
  uptime: number;

  @Column({ type: 'int', default: 0 })
  memory_usage: number;
}

