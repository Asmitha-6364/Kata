import { PrismaClient } from '@prisma/client';

export interface DatabaseHealthResult {
  status: 'up' | 'down';
  error?: string;
}

export interface QueryableClient {
  $queryRaw: (query: TemplateStringsArray) => Promise<unknown>;
}

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

/**
 * Returns the shared PrismaClient singleton (reused across hot reloads and serverless invocations).
 */
export function getPrismaClient(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }

  return globalForPrisma.prisma;
}

/**
 * Establishes an explicit connection to PostgreSQL.
 */
export async function connectDatabase(client: PrismaClient = getPrismaClient()): Promise<void> {
  await client.$connect();
}

/**
 * Gracefully closes the Prisma database connection pool.
 */
export async function disconnectDatabase(client: PrismaClient = getPrismaClient()): Promise<void> {
  await client.$disconnect();
}

/**
 * Executes a lightweight query to verify PostgreSQL connectivity.
 */
export async function checkDatabaseHealth(
  client: QueryableClient = getPrismaClient(),
): Promise<DatabaseHealthResult> {
  try {
    await client.$queryRaw`SELECT 1`;
    return { status: 'up' };
  } catch (error) {
    return {
      status: 'down',
      error: error instanceof Error ? error.message : 'Unknown database error',
    };
  }
}
