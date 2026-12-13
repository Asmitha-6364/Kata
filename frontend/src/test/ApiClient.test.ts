import { describe, expect, it } from 'vitest';
import { resolveApiBaseUrl } from '../services/api';

describe('resolveApiBaseUrl', () => {
  it('defaults to /api when env variable is absent or empty', () => {
    expect(resolveApiBaseUrl(undefined)).toBe('/api');
    expect(resolveApiBaseUrl('')).toBe('/api');
    expect(resolveApiBaseUrl('   ')).toBe('/api');
  });

  it('normalizes trailing slashes and appends /api when omitted', () => {
    expect(resolveApiBaseUrl('https://stagepass-api.vercel.app')).toBe(
      'https://stagepass-api.vercel.app/api',
    );
    expect(resolveApiBaseUrl('https://stagepass-api.vercel.app/')).toBe(
      'https://stagepass-api.vercel.app/api',
    );
    expect(resolveApiBaseUrl('https://stagepass-api.vercel.app/api/')).toBe(
      'https://stagepass-api.vercel.app/api',
    );
    expect(resolveApiBaseUrl('http://localhost:4000/api')).toBe('http://localhost:4000/api');
    expect(resolveApiBaseUrl('/api/')).toBe('/api');
  });
});
