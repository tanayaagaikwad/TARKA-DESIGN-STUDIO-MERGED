
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const grantSchema = new Schema(
  {
    scope: { type: String, required: true },
    actions: { type: [String], default: [] },
  },
  { _id: false },
);

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    // Optional only to support newly created accounts awaiting activation.
    // Existing accounts retain their password hashes and login functionality.
    passwordHash: {
      type: String,
      required: false,
      select: false,
    },

    // One-time activation credentials.
    // Only the hash is stored, never the original activation code.
    activationCodeHash: {
      type: String,
      required: false,
      select: false,
    },

    // Activation code expires 24 hours after generation.
    activationExpiresAt: {
      type: Date,
      required: false,
    },

    // Role is immutable: nobody can be promoted/demoted through the API.
    role: {
      type: String,
      enum: ["owner", "manager"],
      required: true,
      immutable: true,
    },

    active: { type: Boolean, default: true },

    permissions: { type: [grantSchema], default: [] },

    lastLoginAt: { type: Date },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      immutable: true,
    },

    ownerSlot: {
      type: String,
      unique: true,
      sparse: true,
      immutable: true,
    },
  },
  { timestamps: true },
);

// Database-level guarantee that only one Owner can ever exist.
userSchema.pre("validate", function () {
  if (this.isNew && this.role === "owner") {
    this.ownerSlot = "owner";
  }
});

export type UserDoc = InferSchemaType<typeof userSchema>;

export const User: Model<UserDoc> =
  (mongoose.models.User as Model<UserDoc>) ||
  mongoose.model<UserDoc>("User", userSchema);
