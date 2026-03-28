// Entity User ánh xạ bảng users trong PostgreSQL, lưu thông tin người dùng trong hệ thống.

import {
  Column,
  Entity,
  Index,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Role } from './role.entity';
import { Credential } from './credential.entity';
import { Department } from './department.entity';
import { AccessProfile } from './access-profile.entity';

@Entity({ name: 'users' })
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 20, unique: true, nullable: true })
  employee_code: string | null;

  @Column({ type: 'varchar', length: 100 })
  full_name: string;

  @Index()
  @Column({ type: 'varchar', length: 100, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  secondary_email: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string | null;

  @Column({ type: 'text', nullable: true })
  address: string | null;

  @Column({ type: 'text', nullable: true })
  administrative_bio: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  emergency_contact_name: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  emergency_contact_phone: string | null;

  // HRIS Detailed Fields
  @Column({ type: 'varchar', length: 50, nullable: true })
  id_card_number: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  id_card_date: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  id_card_location: string | null;

  @Index()
  @ManyToOne(() => Department, (dept) => dept.users, { nullable: true })
  @JoinColumn({ name: 'dept_id' })
  dept: Department | null;

  @Index()
  @Column({ type: 'varchar', length: 100, nullable: true })
  department: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  tax_id: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  tax_id_date: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  gender: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  hometown: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  nationality: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  ethnicity: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  religion: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  birthday: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  birth_place: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  marital_status: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  education_level: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  degree: string | null;

  @ManyToMany(() => Role, (role) => role.users)
  @JoinTable({
    name: 'user_roles',
    joinColumn: { name: 'user_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'role_id', referencedColumnName: 'id' },
  })
  roles: Role[];

  @Column({ type: 'varchar', length: 255, nullable: true, select: false })
  password: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true, select: false })
  reset_password_token: string | null;

  @Column({ type: 'timestamp', nullable: true, select: false })
  reset_password_expires: Date | null;

  @Column({ type: 'varchar', length: 255, nullable: true, select: false })
  hashed_refresh_token: string | null;

  @Index()
  @Column({ type: 'varchar', length: 20, default: 'ACTIVE' })
  status: string;

  @Column({ type: 'text', nullable: true })
  avatar_url: string | null;

  @Index()
  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_at: Date;

  @OneToMany(() => Credential, (credential) => credential.user)
  credentials: Credential[];

  @ManyToOne(() => AccessProfile, (profile) => profile.users, { nullable: true })
  @JoinColumn({ name: 'access_profile_id' })
  access_profile: AccessProfile | null;
}

