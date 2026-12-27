/**
 * Stateless Cloud Postgres Client (Neon Postgres / Supabase Postgres)
 * No in-memory or local-disk fallback state — strictly compliant with hackathon rules.
 */
import pg from "pg";

const { Pool } = pg;

const globalForPg = globalThis;

function getPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    const err = new Error(
      "DATABASE_URL is not configured. Add your Neon or Supabase Postgres connection string to environment variables."
    );
    err.code = "DB_NOT_CONFIGURED";
    throw err;
  }

  if (!globalForPg.__cloudwisePgPool) {
    const isLocal =
      connectionString.includes("localhost") || connectionString.includes("127.0.0.1");

    globalForPg.__cloudwisePgPool = new Pool({
      connectionString,
      max: 5, // Keep pool small for serverless concurrency (Neon/Supabase free tier)
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      ssl: isLocal ? false : { rejectUnauthorized: false },
    });
  }

  return globalForPg.__cloudwisePgPool;
}

export async function ensureSchema() {
  const pool = getPool();
  if (!globalForPg.__cloudwiseSchemaReady) {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS scenarios (
        id UUID PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        users INTEGER NOT NULL CHECK (users >= 1),
        hourly_rps JSONB NOT NULL,
        storage_gb NUMERIC(12, 2) NOT NULL CHECK (storage_gb >= 0),
        data_out_gb NUMERIC(12, 2) NOT NULL CHECK (data_out_gb >= 0),
        os_control_needed BOOLEAN NOT NULL DEFAULT FALSE,
        data_on_campus BOOLEAN NOT NULL DEFAULT FALSE,
        shared_community BOOLEAN NOT NULL DEFAULT FALSE,
        service_model VARCHAR(16) NOT NULL,
        deployment_model VARCHAR(24) NOT NULL,
        recommended_monthly_cost NUMERIC(14, 2) NOT NULL,
        result_json JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_scenarios_created_at ON scenarios (created_at DESC);
    `);
    globalForPg.__cloudwiseSchemaReady = true;
  }
  return pool;
}

export async function query(text, params = []) {
  const pool = await ensureSchema();
  return pool.query(text, params);
}

export function isDatabaseConfigured() {
  return Boolean(process.env.DATABASE_URL);
}
