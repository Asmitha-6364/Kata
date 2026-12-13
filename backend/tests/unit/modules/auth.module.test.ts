import { describe, expect, it } from 'vitest';
import { loginSchema, registerSchema } from '../../../src/modules/auth/auth.schemas';

describe('Auth Validation Schemas', () => {
  it('normalizes email and validates strong registration payload', () => {
    const parsed = registerSchema.parse({
      name: '  Alice Craft  ',
      email: 'ALICE@Example.com',
      password: 'StrongPassword123!',
    });

    expect(parsed).toEqual({
      name: 'Alice Craft',
      email: 'alice@example.com',
      password: 'StrongPassword123!',
    });
  });

  it('strips role field from public registration input to prevent role escalation', () => {
    const parsed = registerSchema.parse({
      name: 'Alice Craft',
      email: 'alice@example.com',
      password: 'StrongPassword123!',
      role: 'ADMIN',
    });

    expect(parsed).not.toHaveProperty('role');
  });

  it('rejects weak passwords lacking complexity', () => {
    const weakPasswords = [
      'short1!',
      'alllowercase123!',
      'ALLUPPERCASE123!',
      'NoNumbersHere!',
      'NoSpecialChar123',
    ];

    for (const password of weakPasswords) {
      const result = registerSchema.safeParse({
        name: 'Alice Craft',
        email: 'alice@example.com',
        password,
      });
      expect(result.success).toBe(false);
    }
  });

  it('rejects invalid email and missing required fields', () => {
    expect(
      registerSchema.safeParse({
        name: 'Alice',
        email: 'not-an-email',
        password: 'StrongPassword123!',
      }).success,
    ).toBe(false);

    expect(registerSchema.safeParse({}).success).toBe(false);
  });

  it('validates login payload and normalizes email', () => {
    const parsed = loginSchema.parse({
      email: 'USER@Example.COM',
      password: 'any-non-empty-password',
    });

    expect(parsed).toEqual({
      email: 'user@example.com',
      password: 'any-non-empty-password',
    });
  });
});
