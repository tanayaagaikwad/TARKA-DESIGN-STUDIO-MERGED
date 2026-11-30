
"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";

import { connectDb } from "../../../lib/db";
import { env } from "../../../lib/env";
import { hashPassword } from "../../../lib/password";
import {
  emailSchema,
  nameSchema,
  passwordSchema,
} from "../../../lib/schemas";
import {
  checkLimit,
  recordFailure,
  clearLimit,
} from "../../../lib/rateLimit";
import { User } from "../../../models/User";

export type OwnerSetupState = {
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

const setupSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    setupCode: z.string().min(32).max(256),
    password: passwordSchema,
    confirmPassword: z.string().min(1),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

function safeSecretMatch(provided: string, expected: string) {
  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);

  if (providedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(providedBuffer, expectedBuffer);
}

export async function activateOwner(
  _previousState: OwnerSetupState,
  formData: FormData,
): Promise<OwnerSetupState> {
  const parsed = setupSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    setupCode: formData.get("setupCode"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      error: "Please correct the details and try again.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { name, email, setupCode, password } = parsed.data;
  const normalizedEmail = email.trim().toLowerCase();

  let configuration;

  try {
    configuration = env();
  } catch {
    return { error: "Owner setup is not configured correctly." };
  }

  const expectedSecret = configuration.OWNER_SETUP_SECRET;
  const allowedEmail = configuration.OWNER_SETUP_EMAIL?.trim().toLowerCase();

  if (!expectedSecret || !allowedEmail) {
    return { error: "Owner setup is currently unavailable." };
  }

  const requestHeaders = await headers();
  const forwardedFor = requestHeaders.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() || "unknown";
  const limitKey = `owner-setup:${ip}`;

  const limit = checkLimit(limitKey, 5);

  if (!limit.allowed) {
    return {
      error: "Too many attempts. Please try again later.",
    };
  }

  const validSecret = safeSecretMatch(setupCode, expectedSecret);
  const validEmail = normalizedEmail === allowedEmail;

  if (!validSecret || !validEmail) {
    recordFailure(limitKey, 15 * 60 * 1000);

    return {
      error: "The setup code or authorized email is incorrect.",
    };
  }

  try {
    await connectDb();
    await User.init();

    const existingOwner = await User.exists({ role: "owner" });

    if (existingOwner) {
      return {
        error: "Owner account has already been activated. Setup is disabled.",
      };
    }

    await User.create({
      name,
      email: normalizedEmail,
      passwordHash: await hashPassword(password),
      role: "owner",
      active: true,
      ownerSlot: "owner",
    });

    clearLimit(limitKey);
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === 11000
    ) {
      return {
        error: "An Owner account or this email already exists.",
      };
    }

    console.error("Owner activation failed.");

    return {
      error: "Unable to activate the Owner account. Please try again.",
    };
  }

  redirect("/login?ownerActivated=1");
}
