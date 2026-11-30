
import { z } from "zod";

const schema = z
  .object({
    MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
    AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
    ALLOWED_ORIGINS: z.string().default("http://localhost:5173"),
    NODE_ENV: z.string().default("development"),

    GOOGLE_CLIENT_ID: z.string().min(1).optional(),
    GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),

    OWNER_SETUP_SECRET: z.string().min(32).optional(),
    OWNER_SETUP_EMAIL: z.email().max(254).optional(),
  })
  .superRefine((value, ctx) => {
    if (Boolean(value.GOOGLE_CLIENT_ID) !== Boolean(value.GOOGLE_CLIENT_SECRET)) {
      ctx.addIssue({
        code: "custom",
        message: "Both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be configured together.",
        path: ["GOOGLE_CLIENT_ID"],
      });
    }

    if (Boolean(value.OWNER_SETUP_SECRET) !== Boolean(value.OWNER_SETUP_EMAIL)) {
      ctx.addIssue({
        code: "custom",
        message: "Both OWNER_SETUP_SECRET and OWNER_SETUP_EMAIL must be configured together.",
        path: ["OWNER_SETUP_SECRET"],
      });
    }
  });

export type Env = z.infer<typeof schema> & {
  allowedOrigins: string[];
};

let cached: Env | undefined;

/** Validated server environment. Never import from client code. */
export function env(): Env {
  if (!cached) {
    const parsed = schema.parse(process.env);

    cached = {
      ...parsed,
      allowedOrigins: parsed.ALLOWED_ORIGINS.split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
    };
  }

  return cached;
}
