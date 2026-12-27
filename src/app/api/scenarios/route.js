import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { parseWorkloadInput } from "@/lib/validation";
import { evaluateWorkload } from "@/lib/calculator";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

function mapRow(row, includeResult = false) {
  const base = {
    id: row.id,
    name: row.name,
    users: Number(row.users),
    hourlyRps: row.hourly_rps,
    storageGb: Number(row.storage_gb),
    dataOutGb: Number(row.data_out_gb),
    osControlNeeded: Boolean(row.os_control_needed),
    dataOnCampus: Boolean(row.data_on_campus),
    sharedCommunity: Boolean(row.shared_community),
    serviceModel: row.service_model,
    deploymentModel: row.deployment_model,
    recommendedMonthlyCost: Number(row.recommended_monthly_cost),
    createdAt: row.created_at,
    shareUrl: `/scenario/${row.id}`,
  };
  if (includeResult) {
    base.result = row.result_json;
  }
  return base;
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const full = searchParams.get("full") === "true";

    const sql = full
      ? `SELECT * FROM scenarios ORDER BY created_at DESC LIMIT 100`
      : `SELECT id, name, users, hourly_rps, storage_gb, data_out_gb,
                os_control_needed, data_on_campus, shared_community,
                service_model, deployment_model, recommended_monthly_cost, created_at
         FROM scenarios
         ORDER BY created_at DESC
         LIMIT 100`;

    const { rows } = await query(sql);
    return NextResponse.json(
      { scenarios: rows.map((r) => mapRow(r, full)) },
      { status: 200 }
    );
  } catch (err) {
    if (err.code === "DB_NOT_CONFIGURED") {
      return NextResponse.json(
        {
          error:
            "Cloud Postgres is not configured. Set DATABASE_URL in .env.local or Vercel Environment Variables.",
          code: "DB_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }
    console.error("GET /api/scenarios error:", err);
    return NextResponse.json(
      { error: "Failed to fetch scenarios from database." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = parseWorkloadInput(body);
  if (!parsed.ok) {
    return NextResponse.json(
      { error: "Validation failed.", details: parsed.errors },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const result = evaluateWorkload(input);
  const id = crypto.randomUUID();

  try {
    const { rows } = await query(
      `INSERT INTO scenarios (
        id, name, users, hourly_rps, storage_gb, data_out_gb,
        os_control_needed, data_on_campus, shared_community,
        service_model, deployment_model, recommended_monthly_cost, result_json
      ) VALUES (
        $1, $2, $3, $4::jsonb, $5, $6,
        $7, $8, $9,
        $10, $11, $12, $13::jsonb
      )
      RETURNING *`,
      [
        id,
        input.name,
        input.users,
        JSON.stringify(input.hourlyRps),
        input.storageGb,
        input.dataOutGb,
        input.osControlNeeded,
        input.dataOnCampus,
        input.sharedCommunity,
        result.recommendation.serviceModel,
        result.recommendation.deploymentModel,
        result.recommendation.recommendedMonthlyCost,
        JSON.stringify(result),
      ]
    );

    return NextResponse.json(
      {
        id,
        shareUrl: `/scenario/${id}`,
        scenario: mapRow(rows[0], true),
      },
      { status: 201 }
    );
  } catch (err) {
    if (err.code === "DB_NOT_CONFIGURED") {
      return NextResponse.json(
        {
          error:
            "Cloud Postgres is not configured. Set DATABASE_URL in .env.local or Vercel Environment Variables to save shareable scenarios.",
          code: "DB_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }
    console.error("POST /api/scenarios error:", err);
    return NextResponse.json(
      { error: "Failed to save scenario to database." },
      { status: 500 }
    );
  }
}
