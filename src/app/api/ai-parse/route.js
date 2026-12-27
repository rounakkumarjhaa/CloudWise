import { NextResponse } from "next/server";
import { z } from "zod";
import {
  parseWorkloadLocally,
  parseWorkloadWithHuggingFace,
} from "@/lib/nlParser";
import { parseWorkloadInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  description: z
    .string()
    .trim()
    .min(5, "Please describe your workload in at least 5 characters.")
    .max(600, "Description must be 600 characters or fewer."),
});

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

  const parsedBody = bodySchema.safeParse(body);
  if (!parsedBody.success) {
    return NextResponse.json(
      { error: parsedBody.error.issues[0]?.message || "Invalid description." },
      { status: 400 }
    );
  }

  const { description } = parsedBody.data;

  // 1. Try free, card-free Hugging Face Inference API if HF_API_TOKEN is configured
  const hfResult = await parseWorkloadWithHuggingFace(description);
  if (hfResult) {
    return NextResponse.json(
      {
        source: "huggingface",
        sourceLabel: `Hugging Face AI (${hfResult.model})`,
        workload: hfResult.workload,
      },
      { status: 200 }
    );
  }

  // 2. Honest fallback: deterministic Smart Local Parser (no token required)
  const localCandidate = parseWorkloadLocally(description);
  const validated = parseWorkloadInput(localCandidate);
  if (!validated.ok) {
    return NextResponse.json(
      { error: "Could not parse workload description.", details: validated.errors },
      { status: 422 }
    );
  }

  return NextResponse.json(
    {
      source: "local-nlp",
      sourceLabel: "Smart Local Parser (add HF_API_TOKEN for Hugging Face LLM)",
      workload: validated.data,
    },
    { status: 200 }
  );
}
