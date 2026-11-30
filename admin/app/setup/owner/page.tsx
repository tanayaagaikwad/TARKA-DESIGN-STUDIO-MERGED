
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { connectDb } from "../../../lib/db";
import { env } from "../../../lib/env";
import { User } from "../../../models/User";

import OwnerSetupForm from "./OwnerSetupForm";

export const metadata: Metadata = {
  title: "Owner Account Setup",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function OwnerSetupPage() {
  const configuration = env();

  if (!configuration.OWNER_SETUP_SECRET || !configuration.OWNER_SETUP_EMAIL) {
    return (
      <main className="login">
        <section className="login__panel">
          <div className="login__form">
            <h1>Owner Setup Unavailable</h1>
            <p>
              Owner activation is not configured. Please check the server
              configuration.
            </p>
          </div>
        </section>
      </main>
    );
  }

  await connectDb();

  const existingOwner = await User.exists({ role: "owner" });

  if (existingOwner) {
    redirect("/login");
  }

  return (
    <main className="login">
      <section className="login__art">
        <span className="brand">
          TARKA<sup>ADMIN</sup>
        </span>

        <h2 className="display login__headline">
          One studio.
          <br />
          <em>One Owner.</em>
        </h2>

        <p className="eyebrow">SECURE ACCOUNT ACTIVATION</p>
      </section>

      <section className="login__panel">
        <div className="login__form">
          <p className="eyebrow">INITIAL SETUP</p>
          <h1>Activate Owner Account</h1>
          <p>
            Create the primary administrator account for Tarka Design Studio.
          </p>

          <OwnerSetupForm />

          <p className="eyebrow">
            This setup is available only until the first Owner account is
            created.
          </p>
        </div>
      </section>
    </main>
  );
}
