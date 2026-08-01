import type { DefaultSession } from "next-auth";
import type { UserRole } from "@/domain/identity/principal";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: UserRole;
      emailVerified: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    role: UserRole;
    emailVerified: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId: string;
    role: UserRole;
    emailVerified: boolean;
    sessionId?: string;
  }
}
