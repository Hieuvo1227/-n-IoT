// Entity Credential ánh xạ bảng credentials trong PostgreSQL, lưu thông tin định danh (RFID, QR,...) gắn với người dùng.

import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from './user.entity';

@Entity({ name: 'credentials' })
export class Credential {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Index()
  @ManyToOne(() => User, (user) => user.credentials, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'varchar', length: 20 })
  cred_type: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  cred_value: string;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;
}
