// Entity Role ánh xạ bảng roles trong PostgreSQL, lưu vai trò người dùng (admin, staff,...).

import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { User } from './user.entity';
import { AccessRule } from './access-rule.entity';

@Entity({ name: 'roles' })
export class Role {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  role_name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @OneToMany(() => User, (user) => user.role)
  users: User[];

  @OneToMany(() => AccessRule, (accessRule) => accessRule.role)
  accessRules: AccessRule[];
}

