export type UserRole = "REPORTER" | "ADMINISTRATOR";

export interface AuthenticatedPrincipal {
  readonly userId: string;
  readonly email: string;
  readonly name: string;
  readonly role: UserRole;
  readonly emailVerified: boolean;
}

export function isAdministrator(
  principal: AuthenticatedPrincipal,
): boolean {
  return principal.role === "ADMINISTRATOR";
}
