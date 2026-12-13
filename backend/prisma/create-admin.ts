import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { bootstrapAdmin } from '../src/modules/auth/admin-bootstrap';

async function main(): Promise<void> {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME ?? 'StagePass Administrator';

  if (!email || !password) {
    throw new Error(
      'ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required to create an admin user.',
    );
  }

  const prisma = new PrismaClient();
  try {
    const admin = await bootstrapAdmin(prisma, { name, email, password });
    console.log(`Administrator account ready: ${admin.email} (${admin.id})`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Failed to create administrator';
  console.error(message);
  process.exit(1);
});
