
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";

import { env } from "./env";
import { sessionCookieName } from "./authConfig";
import { authorizeCredentials } from "./credentials";
import { connectDb } from "./db";
import { logActivity } from "./activity";
import { User } from "../models/User";

export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

export const { handlers, auth, signIn, signOut } = NextAuth(() => {
  const config = env();

  const providers = [
    Credentials({
      credentials: {
        email: {},
        password: {},
      },

      async authorize(credentials, request) {
        const ip =
          request.headers
            .get("x-forwarded-for")
            ?.split(",")[0]
            ?.trim() ?? "unknown";

        return authorizeCredentials(
          credentials?.email,
          credentials?.password,
          ip,
        );
      },
    }),

    ...(config.GOOGLE_CLIENT_ID && config.GOOGLE_CLIENT_SECRET
      ? [
          Google({
            clientId: config.GOOGLE_CLIENT_ID,
            clientSecret: config.GOOGLE_CLIENT_SECRET,
          }),
        ]
      : []),
  ];

  return {
    secret: config.AUTH_SECRET,

    session: {
      strategy: "jwt",
      maxAge: SESSION_MAX_AGE,
    },

    pages: {
      signIn: "/login",
    },

    cookies: {
      sessionToken: {
        name: sessionCookieName(),
        options: {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          secure: config.NODE_ENV === "production",
        },
      },
    },

    providers,

    callbacks: {
      async signIn({ user, account, profile }) {
        // Keep existing credentials authentication unchanged.
        if (account?.provider !== "google") {
          return true;
        }

        const email = user.email?.trim().toLowerCase();

        const googleProfile = profile as
          | { email_verified?: boolean }
          | undefined;

        // Accept only verified Google email addresses.
        if (!email || googleProfile?.email_verified !== true) {
          return false;
        }

        await connectDb();

        // Google can authenticate only an existing active account.
        const existingUser = await User.findOne({ email });

        if (!existingUser || !existingUser.active) {
          return false;
        }

        // Use the existing MongoDB ID for the Auth.js session.
        user.id = String(existingUser._id);

        existingUser.lastLoginAt = new Date();
        await existingUser.save();

        await logActivity(
          {
            id: String(existingUser._id),
            name: existingUser.name,
          },
          {
            action: "auth.google_login",
          },
        );

        return true;
      },

      jwt({ token, user }) {
        if (user?.id) {
          token.sub = user.id;
        }

        return token;
      },

      session({ session, token }) {
        if (session.user && token.sub) {
          session.user.id = token.sub;
        }

        return session;
      },
    },
  };
});
