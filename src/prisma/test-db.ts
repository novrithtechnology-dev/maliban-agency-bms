import { db } from './db';

async function main() {
  try {
    console.log('Testing PostgreSQL connection...');

    const query = db.raw.sql`
      SELECT NOW() AS current_time
    `.returnsRow({
      current_time: 'pg/timestamptz-string@1',
    }).build();

    const result = await db.query(query);

    console.log('Database connection successful!');
    console.log(result);
  } catch (error) {
    console.error('Database connection failed:', error);
    process.exitCode = 1;
  } finally {
    await db.close();
  }
}

main();