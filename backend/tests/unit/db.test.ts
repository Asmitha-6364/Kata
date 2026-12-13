import { describe, expect, it, vi } from 'vitest';
import { checkDatabaseHealth } from '../../src/db/prisma';

describe('Database connection management', () => {
  it('reports up when database query succeeds', async () => {
    const fakeClient = {
      $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]),
    };

    const health = await checkDatabaseHealth(fakeClient);

    expect(health).toEqual({ status: 'up' });
    expect(fakeClient.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it('reports down when database query fails', async () => {
    const fakeClient = {
      $queryRaw: vi.fn().mockRejectedValue(new Error('connection refused')),
    };

    const health = await checkDatabaseHealth(fakeClient);

    expect(health).toEqual({
      status: 'down',
      error: 'connection refused',
    });
  });
});
