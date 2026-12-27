import { NextResponse } from "next/server";
import { PROJECT_META } from "@/config/cloudwise.config";

export const dynamic = "force-dynamic";

export async function GET() {
  const commit = process.env.VERCEL_GIT_COMMIT_SHA
    ? process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 7)
    : process.env.GIT_COMMIT_SHA
    ? process.env.GIT_COMMIT_SHA.slice(0, 7)
    : "local";

  return NextResponse.json(
    {
      roll_no: process.env.ROLL_NO || PROJECT_META.rollNumber,
      problem: PROJECT_META.problemNumber,
      commit,
    },
    { status: 200 }
  );
}
