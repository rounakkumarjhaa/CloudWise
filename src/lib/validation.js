import { z } from "zod";

export const workloadSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Scenario name is required")
    .max(120, "Scenario name must be 120 characters or fewer")
    .optional()
    .default("Custom Workload"),
  users: z.coerce
    .number({ invalid_type_error: "users must be a number" })
    .finite()
    .int("users must be a whole number")
    .min(1, "users must be at least 1")
    .max(10000000, "users exceeds supported limit"),
  hourlyRps: z
    .array(
      z.coerce
        .number({ invalid_type_error: "Each hourly req/s value must be a number" })
        .finite()
        .min(0, "req/s cannot be negative")
        .max(1000000, "req/s exceeds supported limit")
    )
    .length(24, "hourlyRps must contain exactly 24 hourly values (00:00–23:00)"),
  storageGb: z.coerce
    .number({ invalid_type_error: "storageGb must be a number" })
    .finite()
    .min(0, "storageGb cannot be negative")
    .max(10000000, "storageGb exceeds supported limit"),
  dataOutGb: z.coerce
    .number({ invalid_type_error: "dataOutGb must be a number" })
    .finite()
    .min(0, "dataOutGb cannot be negative")
    .max(10000000, "dataOutGb exceeds supported limit"),
  osControlNeeded: z.boolean({
    invalid_type_error: "osControlNeeded must be a boolean",
  }),
  dataOnCampus: z.boolean({
    invalid_type_error: "dataOnCampus must be a boolean",
  }),
  sharedCommunity: z.boolean().optional().default(false),
});

export function parseWorkloadInput(body) {
  const result = workloadSchema.safeParse(body);
  if (!result.success) {
    return {
      ok: false,
      errors: result.error.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
        message: issue.message,
      })),
    };
  }
  return { ok: true, data: result.data };
}
