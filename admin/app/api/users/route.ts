
import { randomBytes, createHash } from "node:crypto";
import { z } from "zod";

import { api, json, parseBody } from "../../../lib/http";
import { User } from "../../../models/User";
import {
  emailSchema,
  grantsSchema,
  nameSchema,
} from "../../../lib/schemas";
import { normalizePermissions } from "../../../lib/permissions";
import { publicUser } from "../../../lib/serialize";
import { logActivity } from "../../../lib/activity";

export const GET = api("owner", async () => {
  const users = await User.find({ role: "manager" })
    .sort({ createdAt: -1 })
    .lean();

  return json({ users: users.map(publicUser) });
});

const createBody = z.object({
  name: nameSchema,
  email: emailSchema,
  permissions: grantsSchema.default([]),
});

const ACTIVATION_VALIDITY = 24 * 60 * 60 * 1000;

function hashActivationCode(code: string): string {
  return createHash("sha256").update(code).digest("hex");
}

// Only Owners can create Managers.
// The Manager creates their own password through account activation.
export const POST = api("owner", async ({ req, user }) => {
  const input = await parseBody(req, createBody);

  const permissions = normalizePermissions(input.permissions);

  // Generate a cryptographically secure, one-time activation code.
  const activationCode = randomBytes(32).toString("base64url");

  // Store only the hash, never the original activation code.
  const activationCodeHash = hashActivationCode(activationCode);

  const activationExpiresAt = new Date(
    Date.now() + ACTIVATION_VALIDITY,
  );

  const doc = await User.create({
    name: input.name,
    email: input.email,
    role: "manager",
    active: true,
    permissions,
    createdBy: user.id,
    activationCodeHash,
    activationExpiresAt,
  });

  await logActivity(user, {
    action: "manager.created",
    resourceType: "user",
    resourceId: String(doc._id),
    resourceLabel: doc.name,
    details: {
      email: doc.email,
      activationPending: true,
    },
  });

  if (permissions.length) {
    await logActivity(user, {
      action: "permission.granted",
      resourceType: "user",
      resourceId: String(doc._id),
      resourceLabel: doc.name,
      details: {
        granted: permissions.flatMap((p) =>
          p.actions.map((a) => `${p.scope}:${a}`),
        ),
      },
    });
  }

  // The original code is returned only once to the Owner.
  // It is not stored in MongoDB or written to the activity log.
  return json(
    {
      user: publicUser(doc.toObject()),
      activationCode,
      activationExpiresAt: activationExpiresAt.toISOString(),
    },
    { status: 201 },
  );
});
