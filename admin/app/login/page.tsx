
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { connectDb } from "../../lib/db";
import { getSessionUser } from "../../lib/session";
import { User } from "../../models/User";

import LoginForm from "./LoginForm";

export const metadata: Metadata = {
  title: "Sign in",
};

export default async function LoginPage() {
  if (await getSessionUser()) {
    redirect("/dashboard");
  }

  await connectDb();

  const ownerExists = Boolean(await User.exists({ role: "owner" }));

  return (
    <main className="login">
      <section className="login__art">
        <span className="brand">
          TARKA<sup>ADMIN</sup>
        </span>

        <h2 className="display login__headline">
          Run the studio, <em>not the code.</em>
        </h2>

        <p className="eyebrow">Portfolio · Clients · Media</p>
      </section>

      <section className="login__panel">
        <LoginForm />

        {!ownerExists && (
          <div className="login__form">
            <p>
              Setting up Tarka Admin for the first time?
            </p>
            <Link href="/setup/owner" className="btn btn--primary">
              Activate Owner Account
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
