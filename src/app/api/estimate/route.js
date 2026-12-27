import { NextResponse } from "next/server";
import { parseWorkloadInput } from "@/lib/validation";
import { evaluateWorkload } from "@/lib/calculator";

export const dynamic = "force-dynamic";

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
      {
        error: "Validation failed.",
        details: parsed.errors,
      },
      { status: 400 }
    );
  }

  try {
    const result = evaluateWorkload(parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Calculation error." },
      { status: 500 }
    );
  }
}
