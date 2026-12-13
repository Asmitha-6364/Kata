import { render } from '@testing-library/react';
import { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthContext, AuthContextValue } from '../context/auth-context';
import { ToastProvider } from '../context/ToastContext';
import { EventItem, User } from '../types/api';

export const sampleUser: User = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Alex Rivera',
  email: 'alex@example.com',
  role: 'USER',
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

export const sampleAdmin: User = {
  ...sampleUser,
  id: '22222222-2222-2222-2222-222222222222',
  name: 'Admin Organizer',
  email: 'admin@example.com',
  role: 'ADMIN',
};

export const sampleEvent: EventItem = {
  id: '33333333-3333-3333-3333-333333333333',
  eventCode: 'EVT-CONF-1',
  name: 'Craftsmanship Summit',
  description: 'Engineering excellence conference',
  venue: 'Bengaluru Arena',
  category: 'Technology',
  dateTime: '2027-06-15T10:00:00.000Z',
  ticketPrice: 75,
  totalSeats: 100,
  availableSeats: 40,
  archivedAt: null,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

export function renderWithProviders(
  ui: ReactNode,
  options: {
    route?: string;
    auth?: Partial<AuthContextValue>;
  } = {},
) {
  const user = options.auth?.user ?? null;
  const authValue: AuthContextValue = {
    user,
    isAuthenticated: options.auth?.isAuthenticated ?? Boolean(user),
    isAdmin: options.auth?.isAdmin ?? user?.role === 'ADMIN',
    isLoading: options.auth?.isLoading ?? false,
    login: options.auth?.login ?? vi.fn().mockResolvedValue(sampleUser),
    register: options.auth?.register ?? vi.fn().mockResolvedValue(sampleUser),
    logout: options.auth?.logout ?? vi.fn(),
  };

  return {
    authValue,
    ...render(
      <MemoryRouter initialEntries={[options.route ?? '/']}>
        <ToastProvider>
          <AuthContext.Provider value={authValue}>{ui}</AuthContext.Provider>
        </ToastProvider>
      </MemoryRouter>,
    ),
  };
}
