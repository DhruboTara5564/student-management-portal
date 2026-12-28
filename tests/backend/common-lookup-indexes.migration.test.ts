import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { DataSource } from 'typeorm';
import { createDb } from '../../backend/src/db';

const indexes = [
  { table: 'attendance', column: 'student_id', name: 'IDX_attendance_student_id' },
  { table: 'exam_submissions', column: 'student_id', name: 'IDX_exam_submissions_student_id' },
  { table: 'students', column: 'section', name: 'IDX_students_section' },
];

describe('Common lookup indexes migration', () => {
  let db: DataSource;

  beforeEach(async () => {
    db = await createDb(':memory:');
  });

  afterEach(async () => {
    await db.destroy();
  });

  it.each(indexes)('creates the non-unique index $name', async ({ table, column, name }) => {
    const list = await db.query(`PRAGMA index_list("${table}")`);
    expect(list).toContainEqual(expect.objectContaining({ name, unique: 0 }));
    const columns = await db.query(`PRAGMA index_info("${name}")`);
    expect(columns.map((entry: { name: string }) => entry.name)).toEqual([column]);
  });

  it.each(indexes)('declares $name in ORM metadata', async ({ table, column, name }) => {
    const entity = db.entityMetadatas.find((metadata) => metadata.tableName === table);
    const index = entity?.indices.find((metadata) => metadata.name === name);

    expect(index).toMatchObject({
      name,
      isUnique: false,
      columns: [expect.objectContaining({ databaseName: column })],
    });
    const columns = await db.query(`PRAGMA index_info("${name}")`);
    expect(columns.map((entry: { name: string }) => entry.name)).toEqual([column]);
  });

  it('removes only the new indexes on revert and can apply them again', async () => {
    const before = await db.query(`SELECT name, sql FROM sqlite_master WHERE type = 'index' ORDER BY name`);

    await db.undoLastMigration();

    const reverted = await db.query(`SELECT name, sql FROM sqlite_master WHERE type = 'index' ORDER BY name`);
    const original = before.filter((entry: { name: string }) =>
      !indexes.some((index) => index.name === entry.name));
    expect(reverted).toEqual(original);

    const applied = await db.runMigrations();
    expect(applied.map((migration) => migration.name)).toEqual(['AddCommonLookupIndexes1798481229812']);
    expect(await db.query(`SELECT name, sql FROM sqlite_master WHERE type = 'index' ORDER BY name`)).toEqual(before);
  });

  it('preserves existing rows when migrating and reverting a populated database', async () => {
    await db.undoLastMigration();
    await db.query(`
      INSERT INTO students (id, roll_number, name, section) VALUES
        (1, 'TEST-001', 'Test Student One', 'A1'),
        (2, 'TEST-002', 'Test Student Two', 'A1')
    `);
    await db.query(`INSERT INTO sessions (id, section, max_marks) VALUES (1, 'A1', 5), (2, 'A1', 5)`);
    await db.query(`INSERT INTO attendance (session_id, student_id) VALUES (1, 1), (2, 1)`);
    await db.query(`
      INSERT INTO exams (id, title, questions, share_token) VALUES
        (1, 'Test exam one', '[]', 'test-token-one'),
        (2, 'Test exam two', '[]', 'test-token-two')
    `);
    await db.query(`
      INSERT INTO exam_submissions (exam_id, student_id, answers, score) VALUES
        (1, 1, '[]', 0), (2, 1, '[]', 0)
    `);

    const snapshot = async () => Promise.all(
      ['students', 'sessions', 'attendance', 'exams', 'exam_submissions'].map((table) =>
        db.query(`SELECT * FROM "${table}" ORDER BY id`)),
    );
    const before = await snapshot();

    await db.runMigrations();
    expect(await snapshot()).toEqual(before);
    // Repeated lookup values remain allowed; the indexes must not add uniqueness constraints.
    await db.query(`INSERT INTO students (roll_number, name, section) VALUES ('TEST-003', 'Test Student Three', 'A1')`);
    await db.query(`INSERT INTO attendance (session_id, student_id) VALUES (1, 2)`);
    await db.query(`INSERT INTO exam_submissions (exam_id, student_id, answers, score) VALUES (1, 2, '[]', 0)`);
    const afterInsert = await snapshot();

    await db.undoLastMigration();
    expect(await snapshot()).toEqual(afterInsert);
    expect(await db.query('PRAGMA foreign_key_check')).toEqual([]);
  });
});
