
"use client";

import { useActionState } from "react";
import { activateOwner, type OwnerSetupState } from "./actions";

const initialState: OwnerSetupState = {};

export default function OwnerSetupForm() {
  const [state, formAction, pending] = useActionState(
    activateOwner,
    initialState,
  );

  return (
    <form action={formAction} className="login__form">
      <div className="field">
        <label htmlFor="owner-name">Full Name</label>
        <input
          id="owner-name"
          name="name"
          type="text"
          placeholder="Enter your full name"
          autoComplete="name"
          maxLength={120}
          required
        />
        {state.fieldErrors?.name?.[0] && (
          <small>{state.fieldErrors.name[0]}</small>
        )}
      </div>

      <div className="field">
        <label htmlFor="owner-email">Authorized Email</label>
        <input
          id="owner-email"
          name="email"
          type="email"
          placeholder="Enter your authorized email"
          autoComplete="email"
          maxLength={254}
          required
        />
        {state.fieldErrors?.email?.[0] && (
          <small>{state.fieldErrors.email[0]}</small>
        )}
      </div>

      <div className="field">
        <label htmlFor="owner-setup-code">One-Time Setup Code</label>
        <input
          id="owner-setup-code"
          name="setupCode"
          type="password"
          placeholder="Enter your private setup code"
          autoComplete="off"
          minLength={32}
          maxLength={256}
          required
        />
        {state.fieldErrors?.setupCode?.[0] && (
          <small>{state.fieldErrors.setupCode[0]}</small>
        )}
      </div>

      <div className="field">
        <label htmlFor="owner-password">Create Password</label>
        <input
          id="owner-password"
          name="password"
          type="password"
          placeholder="Minimum 12 characters"
          autoComplete="new-password"
          minLength={12}
          maxLength={128}
          required
        />
        {state.fieldErrors?.password?.[0] && (
          <small>{state.fieldErrors.password[0]}</small>
        )}
      </div>

      <div className="field">
        <label htmlFor="owner-confirm-password">Confirm Password</label>
        <input
          id="owner-confirm-password"
          name="confirmPassword"
          type="password"
          placeholder="Re-enter your password"
          autoComplete="new-password"
          minLength={12}
          maxLength={128}
          required
        />
        {state.fieldErrors?.confirmPassword?.[0] && (
          <small>{state.fieldErrors.confirmPassword[0]}</small>
        )}
      </div>

      {state.error && (
        <div className="notice" role="alert">
          {state.error}
        </div>
      )}

      <button
        type="submit"
        className="btn btn--primary"
        disabled={pending}
      >
        {pending ? "Activating Owner..." : "Activate Owner Account"}
      </button>
    </form>
  );
}
