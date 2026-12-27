import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(_request, context) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Invalid scenario ID format." }, { status: 400 });
  }

  try {
    const { rows } = await query(`SELECT * FROM scenarios WHERE id = $1 LIMIT 1`, [id]);
    if (rows.length === 0) {
      return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
    }
    const row = rows[0];
    return NextResponse.json(
      {
        scenario: {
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
          result: row.result_json,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    if (err.code === "DB_NOT_CONFIGURED") {
      return NextResponse.json(
        { error: "Cloud Postgres is not configured (DATABASE_URL missing)." },
        { status: 503 }
      );
    }
    console.error("GET /api/scenarios/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to load scenario from database." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, context) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Invalid scenario ID format." }, { status: 400 });
  }

  try {
    const { rowCount } = await query(`DELETE FROM scenarios WHERE id = $1`, [id]);
    if (rowCount === 0) {
      return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (err) {
    if (err.code === "DB_NOT_CONFIGURED") {
      return NextResponse.json(
        { error: "Cloud Postgres is not configured (DATABASE_URL missing)." },
        { status: 503 }
      );
    }
    console.error("DELETE /api/scenarios/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete scenario." },
      { status: 500 }
    );
  }
}
