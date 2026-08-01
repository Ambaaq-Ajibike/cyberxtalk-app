import bcrypt from "bcryptjs";
import { prisma } from "../src/infrastructure/database/prisma";

async function main(): Promise<void> {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  const name = process.env.SEED_ADMIN_NAME?.trim() || "CyberXTalk Administrator";
  if (!email || !password) {
    throw new Error("SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are required.");
  }
  if (password.length < 14) {
    throw new Error("SEED_ADMIN_PASSWORD must contain at least 14 characters.");
  }
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.upsert({
    where: { email },
    update: {
      name,
      role: "ADMINISTRATOR",
      emailVerified: new Date(),
      disabledAt: null,
      passwordHash,
    },
    create: {
      email,
      name,
      role: "ADMINISTRATOR",
      emailVerified: new Date(),
      passwordHash,
    },
  });
  await prisma.policyConfiguration.upsert({
    where: {
      key_version: {
        key: "relevance.out_of_scope_confidence",
        version: 1,
      },
    },
    update: {},
    create: {
      key: "relevance.out_of_scope_confidence",
      value: { threshold: 0.7 },
      version: 1,
      active: true,
    },
  });
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
