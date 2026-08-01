import "dotenv/config";

import pg from "pg";

async function verifyDatabase() {
  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await client.connect();

    const migrations = await client.query<{
      migration_name: string;
      applied: boolean;
    }>(
      `SELECT migration_name, finished_at IS NOT NULL AS applied
       FROM "_prisma_migrations"
       ORDER BY finished_at`,
    );
    const workerSchema = await client.query(
      `SELECT schema_name
       FROM information_schema.schemata
       WHERE schema_name = 'graphile_worker'`,
    );
    const tables = await client.query<{ table_count: number }>(
      `SELECT COUNT(table_name)::int AS table_count
       FROM information_schema.tables
       WHERE table_schema = 'public'`,
    );

    console.log({
      migrations: migrations.rows,
      graphileWorkerSchema: workerSchema.rowCount === 1,
      publicTableCount: tables.rows[0]?.table_count ?? 0,
    });
  } finally {
    await client.end();
  }
}

void verifyDatabase();
