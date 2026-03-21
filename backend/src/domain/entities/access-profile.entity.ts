import {
  Column,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  CreateDateColumn,
} from 'typeorm';
import { AccessRule } from './access-rule.entity';
import { User } from './user.entity';

@Entity({ name: 'access_profiles' })
export class AccessProfile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @CreateDateColumn()
  created_at: Date;

  @OneToMany(() => AccessRule, (rule) => rule.profile)
  accessRules: AccessRule[];

  @OneToMany(() => User, (user) => user.access_profile)
  users: User[];
}
