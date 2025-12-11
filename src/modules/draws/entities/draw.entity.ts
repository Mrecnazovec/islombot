import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { DrawEntry } from './draw-entry.entity';

@Entity({ name: 'draws' })
export class Draw {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ type: 'timestamptz' })
  scheduledAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  executedAt?: Date | null;

  @Column({ type: 'int', default: 1 })
  winnersCount: number;

  @Column({ default: false })
  isCompleted: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => DrawEntry, (entry) => entry.draw)
  entries: DrawEntry[];
}
