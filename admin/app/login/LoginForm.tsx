
"use client";

import { useActionState } from "react";
import { signIn } from "next-auth/react";
import { loginAction } from "./actions";

export default function LoginForm() {
  const [state, action, pending] = useActionState(
    loginAction,
    undefined,
  );

  function handleGoogleLogin() {
    void signIn("google", {
      redirectTo: "/dashboard",
    });
  }

  return (
    <form action={action} className="login__form">
      <div>
        <p className="eyebrow">
          <b>●</b>&nbsp; Restricted area
        </p>

        <h1 className="display" style={{ marginTop: 10 }}>
          Welcome <em>back.</em>
        </h1>
      </div>

      {state?.error && (
        <div className="notice notice--error" role="alert">
          {state.error}
        </div>
      )}

      <div className="field">
        <label htmlFor="email">Email</label>

        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          autoFocus
          defaultValue={state?.email ?? ""}
        />
      </div>

      <div className="field">
        <label htmlFor="password">Password</label>

        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>

      <button
        type="submit"
        className="btn btn--primary"
        disabled={pending}
        style={{ height: 48 }}
      >
        {pending ? "Signing in…" : "Sign in ↗"}
      </button>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          margin: "8px 0",
          color: "var(--muted)",
          fontSize: 12,
        }}
      >
        <span style={{ flex: 1, height: 1, background: "currentColor", opacity: 0.3 }} />
        OR
        <span style={{ flex: 1, height: 1, background: "currentColor", opacity: 0.3 }} />
      </div>

      <button
        type="button"
        className="btn"
        onClick={handleGoogleLogin}
        style={{
          height: 48,
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
        }}
      >
        <strong style={{ fontSize: 18 }}>G</strong>
        Continue with Google
      </button>

      <p
        style={{
          fontSize: 11,
          color: "var(--muted)",
          textAlign: "center",
          lineHeight: 1.6,
        }}
      >
        Access is restricted to registered and authorized Tarka team accounts.
      </p>
    </form>
  );
}
