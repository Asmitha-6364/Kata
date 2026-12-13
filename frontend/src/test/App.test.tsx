import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from '../App';
import { eventsService } from '../services/events.service';

describe('App', () => {
  it('renders the StagePass navbar and hero heading', async () => {
    vi.spyOn(eventsService, 'getUpcomingEvents').mockResolvedValue({
      events: [],
      meta: { page: 1, limit: 9, total: 0, totalPages: 0 },
    });

    render(<App />);

    expect(screen.getByRole('link', { name: /stagepass/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /discover unforgettable events/i }),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(eventsService.getUpcomingEvents).toHaveBeenCalledTimes(1);
    });
  });
});
