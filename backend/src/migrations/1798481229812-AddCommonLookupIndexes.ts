import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCommonLookupIndexes1798481229812 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE INDEX "IDX_attendance_student_id" ON "attendance" ("student_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_exam_submissions_student_id" ON "exam_submissions" ("student_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_students_section" ON "students" ("section")`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_students_section"`);
    await queryRunner.query(`DROP INDEX "IDX_exam_submissions_student_id"`);
    await queryRunner.query(`DROP INDEX "IDX_attendance_student_id"`);
  }
}
