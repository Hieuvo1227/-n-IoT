import { Entity, Column, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity({ name: 'system_settings' })
export class SystemSetting {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int', default: 30 })
  qr_token_ttl: number;

  @Column({ type: 'int', default: 5 })
  max_failed_attempts: number;

  @Column({ type: 'boolean', default: false })
  system_maintenance_mode: boolean;

  /**
   * Khi is_system_locked = true, AccessControlService sẽ từ chối TẤT CẢ các yêu cầu.
   * Giá trị này được lưu vào DB để ESP32 mới kết nối lại cũng biết trạng thái khóa.
   */
  @Column({ type: 'boolean', default: false })
  is_system_locked: boolean;

  @Column({ type: 'varchar', length: 100, default: 'sams/system/broadcast' })
  mqtt_broadcast_topic: string;

  @UpdateDateColumn()
  updated_at: Date;
}
