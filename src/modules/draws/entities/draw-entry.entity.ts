import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Code } from '../../codes/entities/code.entity';
import { Draw } from './draw.entity';

@Entity({ name: 'draw_entries' })
export class DrawEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  drawId: string;

  @Column()
  codeId: string;

  @Column({ default: false })
  isWinner: boolean;

  @ManyToOne(() => Draw, (draw) => draw.entries, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'drawId' })
  draw: Draw;

  @ManyToOne(() => Code, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'codeId' })
  code: Code;
}
