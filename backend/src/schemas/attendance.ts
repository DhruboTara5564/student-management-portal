import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { SessionEntity } from './sessions';
import { StudentEntity } from './students';

@Entity('attendance')
@Index('IDX_attendance_student_id', ['student_id'])
@Unique(['session_id', 'student_id'])
export class AttendanceEntity {
  @PrimaryGeneratedColumn({ type: 'integer' })
  id!: number;

  @Column({ type: 'integer' })
  session_id!: number;

  @Column({ type: 'integer' })
  student_id!: number;

  @Column({ type: 'text', default: () => 'CURRENT_TIMESTAMP' })
  marked_at!: string;

  @ManyToOne(() => SessionEntity)
  @JoinColumn({ name: 'session_id' })
  session?: SessionEntity;

  @ManyToOne(() => StudentEntity)
  @JoinColumn({ name: 'student_id' })
  student?: StudentEntity;
}
