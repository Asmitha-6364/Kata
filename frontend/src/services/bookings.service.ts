import { ApiSuccessResponse, BookingItem, BookingStatus, PaginationMeta } from '../types/api';
import { apiClient } from './api';

export interface PaginatedBookings {
  bookings: BookingItem[];
  meta: PaginationMeta;
}

export const bookingsService = {
  async bookTickets(eventId: string, tickets: number): Promise<BookingItem> {
    const response = await apiClient.post<ApiSuccessResponse<BookingItem>>(
      `/events/${eventId}/book`,
      { tickets },
    );
    return response.data.data;
  },

  async getMyBookings(params?: {
    status?: BookingStatus;
    page?: number;
    limit?: number;
  }): Promise<PaginatedBookings> {
    const response = await apiClient.get<ApiSuccessResponse<BookingItem[]>>('/bookings/me', {
      params,
    });
    return {
      bookings: response.data.data,
      meta: response.data.meta ?? {
        page: params?.page ?? 1,
        limit: params?.limit ?? 20,
        total: response.data.data.length,
        totalPages: 1,
      },
    };
  },

  async cancelBooking(bookingId: string): Promise<BookingItem> {
    const response = await apiClient.post<ApiSuccessResponse<BookingItem>>(
      `/bookings/${bookingId}/cancel`,
    );
    return response.data.data;
  },
};
