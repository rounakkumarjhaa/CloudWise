-- CloudWise (ABES Cloud Hackathon 2026 - Problem 2)
-- Works identically on Neon Postgres and Supabase Postgres (100% Free Tier)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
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

CREATE INDEX IF NOT EXISTS idx_scenarios_created_at ON scenarios (created_at DESC);
