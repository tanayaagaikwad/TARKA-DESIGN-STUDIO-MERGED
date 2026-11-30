
import { connectDb } from "./db";
import { dummyHash, verifyPassword } from "./password";
import { checkLimit, clearLimit, recordFailure } from "./rateLimit";
import { logActivity } from "./activity";
import { User } from "../models/User";

const WINDOW = 15 * 60 * 1000;
const MAX_FAILURES = 5;

export interface SignedInUser {
  id: string;
  name: string;
  email: string;
}

/**
 * Auth.js credentials verification.
 * Pending activation accounts cannot sign in until they create a password.
 */
export async function authorizeCredentials(
  rawEmail: unknown,
  rawPassword: unknown,
  ip = "unknown",
): Promise<SignedInUser | null> {
  if (typeof rawEmail !== "string" || typeof rawPassword !== "string") {
    return null;
  }

  if (rawEmail.length > 254 || rawPassword.length > 128) {
    return null;
  }

  const email = rawEmail.trim().toLowerCase();
  const key = `${email}|${ip}`;

  if (!checkLimit(key, MAX_FAILURES).allowed) {
    return null;
  }

  await connectDb();

  const user = await User.findOne({ email }).select("+passwordHash");

  // Use the dummy hash when the user or password hash is missing.
  // This preserves a bcrypt comparison for unknown and pending accounts.
  const passwordHash = user?.passwordHash;
  const hashToVerify =
    typeof passwordHash === "string" && passwordHash.length > 0
      ? passwordHash
      : await dummyHash();

  const passwordMatches = await verifyPassword(rawPassword, hashToVerify);

  if (!user || !passwordHash || !passwordMatches || !user.active) {
    recordFailure(key, WINDOW);
    return null;
  }

  clearLimit(key);

  user.lastLoginAt = new Date();
  await user.save();

  await logActivity(
    { id: String(user._id), name: user.name },
    { action: "auth.login" },
  );

  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
  };
}
