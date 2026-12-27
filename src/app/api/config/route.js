import { NextResponse } from "next/server";
import DEFAULT_CONFIG from "@/config/cloudwise.config";
import { isDatabaseConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      ...DEFAULT_CONFIG,
      databaseConfigured: isDatabaseConfigured(),
    },
    { status: 200 }
  );
}
