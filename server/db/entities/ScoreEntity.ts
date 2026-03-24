import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('scores')
@Index(['userId'])
export class ScoreEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 36 })
  userId!: string;

  @Column({ type: 'varchar', length: 36 })
  questionId!: string;

  @Column({ type: 'varchar', length: 200 })
  question!: string;

  @Column({ type: 'int' })
  correctAnswer!: number;

  @Column({ type: 'int' })
  solveTimeMs!: number;

  @CreateDateColumn()
  createdAt!: Date;
}
