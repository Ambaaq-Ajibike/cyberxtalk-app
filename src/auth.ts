import "server-only";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import NextAuth, { type NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@/infrastructure/database/prisma";
import { loginSchema } from "@/validation/auth";
import type { UserRole } from "@/domain/identity/principal";
import { enforceRateLimit } from "@/infrastructure/auth/rate-limiter";

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7,
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const input = loginSchema.safeParse(credentials);
        if (!input.success) return null;
        await enforceRateLimit({
          scope: "auth:login",
          identifier: input.data.email,
          limit: 10,
          windowMs: 15 * 60 * 1000,
        });

        const user = await prisma.user.findUnique({
          where: { email: input.data.email },
        });

        if (
          !user ||
          user.disabledAt ||
          !(await bcrypt.compare(input.data.password, user.passwordHash))
        ) {
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role as UserRole,
          emailVerified: user.emailVerified !== null,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.userId = user.id;
        token.role = user.role;
        token.emailVerified = Boolean(user.emailVerified);
        token.sessionId = randomUUID();

        await prisma.session.create({
          data: {
            sessionToken: token.sessionId,
            userId: user.id,
            expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          },
        });
      } else if (token.sessionId) {
        const session = await prisma.session.findUnique({
          where: { sessionToken: token.sessionId },
          select: { id: true, expires: true },
        });

        if (!session || session.expires <= new Date()) {
          throw new Error("Session has been revoked.");
        }
      }

      return token;
    },
    session({ session, token }) {
      session.user.id = token.userId;
      session.user.role = token.role;
      session.user.emailVerified = token.emailVerified;
      return session;
    },
  },
  events: {
    async signOut({ token }) {
      if (token.sessionId) {
        await prisma.session.deleteMany({
          where: { sessionToken: token.sessionId },
        });
      }
    },
  },
};

export const authHandler = NextAuth(authOptions);
