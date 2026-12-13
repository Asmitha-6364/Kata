import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { registerSchema } from './auth.schemas';

export interface BootstrapAdminInput {
  name: string;
  email: string;
  password: string;
}

export interface BootstrappedAdmin {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN';
}

/**
 * Validates credentials, hashes the password securely, and upserts an ADMIN user.
 */
export async function bootstrapAdmin(
  prisma: PrismaClient,
  input: BootstrapAdminInput,
  saltRounds = 12,
): Promise<BootstrappedAdmin> {
  const parsed = registerSchema.parse(input);
  const passwordHash = await bcrypt.hash(parsed.password, saltRounds);

  const user = await prisma.user.upsert({
    where: { email: parsed.email },
    update: {
      name: parsed.name,
      passwordHash,
      role: 'ADMIN',
    },
    create: {
      name: parsed.name,
      email: parsed.email,
      passwordHash,
      role: 'ADMIN',
    },
  });

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: 'ADMIN',
  };
}
