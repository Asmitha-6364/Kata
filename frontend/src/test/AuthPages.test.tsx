import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { renderWithProviders, sampleAdmin, sampleUser } from './testUtils';

describe('Registration and Login Pages', () => {
  describe('RegisterPage', () => {
    it('shows client validation errors for weak password and mismatched confirm password', async () => {
      const user = userEvent.setup();
      renderWithProviders(<RegisterPage />);

      await user.type(screen.getByLabelText(/full name/i), 'Alex Rivera');
      await user.type(screen.getByLabelText(/email address/i), 'alex@example.com');
      await user.type(screen.getByLabelText(/^password/i), 'weak');
      await user.type(screen.getByLabelText(/confirm password/i), 'different');
      await user.click(screen.getByRole('button', { name: /create account/i }));

      expect(screen.getByText(/at least 8 characters and include uppercase/i)).toBeInTheDocument();
      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    });

    it('submits valid registration and navigates home', async () => {
      const user = userEvent.setup();
      const registerMock = vi.fn().mockResolvedValue(sampleUser);

      renderWithProviders(
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={<div>Events Home</div>} />
        </Routes>,
        {
          route: '/register',
          auth: { register: registerMock },
        },
      );

      await user.type(screen.getByLabelText(/full name/i), 'Alex Rivera');
      await user.type(screen.getByLabelText(/email address/i), 'alex@example.com');
      await user.type(screen.getByLabelText(/^password/i), 'StrongPass123!');
      await user.type(screen.getByLabelText(/confirm password/i), 'StrongPass123!');
      await user.click(screen.getByRole('button', { name: /create account/i }));

      await waitFor(() => {
        expect(registerMock).toHaveBeenCalledWith({
          name: 'Alex Rivera',
          email: 'alex@example.com',
          password: 'StrongPass123!',
        });
      });
      expect(screen.getByText('Events Home')).toBeInTheDocument();
    });

    it('displays API error when registration fails (e.g. duplicate email)', async () => {
      const user = userEvent.setup();
      const registerMock = vi
        .fn()
        .mockRejectedValue(new Error('An account with this email already exists'));

      renderWithProviders(<RegisterPage />, {
        auth: { register: registerMock },
      });

      await user.type(screen.getByLabelText(/full name/i), 'Alex Rivera');
      await user.type(screen.getByLabelText(/email address/i), 'dup@example.com');
      await user.type(screen.getByLabelText(/^password/i), 'StrongPass123!');
      await user.type(screen.getByLabelText(/confirm password/i), 'StrongPass123!');
      await user.click(screen.getByRole('button', { name: /create account/i }));

      expect(
        await screen.findByText(/an account with this email already exists/i),
      ).toBeInTheDocument();
    });
  });

  describe('LoginPage', () => {
    it('shows validation errors on empty submit', async () => {
      const user = userEvent.setup();
      renderWithProviders(<LoginPage />);

      await user.click(screen.getByRole('button', { name: /sign in/i }));

      expect(screen.getByText(/valid email address/i)).toBeInTheDocument();
      expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    });

    it('redirects ADMIN to /admin after successful login', async () => {
      const user = userEvent.setup();
      const loginMock = vi.fn().mockResolvedValue(sampleAdmin);

      renderWithProviders(
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin" element={<div>Admin View</div>} />
        </Routes>,
        {
          route: '/login',
          auth: { login: loginMock },
        },
      );

      await user.type(screen.getByLabelText(/email address/i), 'admin@example.com');
      await user.type(screen.getByLabelText(/password/i), 'AdminPass123!');
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(loginMock).toHaveBeenCalledWith({
          email: 'admin@example.com',
          password: 'AdminPass123!',
        });
      });
      expect(screen.getByText('Admin View')).toBeInTheDocument();
    });

    it('displays login error on invalid credentials', async () => {
      const user = userEvent.setup();
      const loginMock = vi.fn().mockRejectedValue(new Error('Invalid email or password'));

      renderWithProviders(<LoginPage />, {
        auth: { login: loginMock },
      });

      await user.type(screen.getByLabelText(/email address/i), 'alex@example.com');
      await user.type(screen.getByLabelText(/password/i), 'WrongPassword!');
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      expect(await screen.findByText(/invalid email or password/i)).toBeInTheDocument();
    });
  });
});
