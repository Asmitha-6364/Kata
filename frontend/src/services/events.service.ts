import {
  ApiSuccessResponse,
  EventItem,
  EventMutationPayload,
  PaginationMeta,
  SearchEventsParams,
} from '../types/api';
import { apiClient } from './api';

export interface PaginatedEvents {
  events: EventItem[];
  meta: PaginationMeta;
}

export type DeleteEventResponse =
  { action: 'deleted'; eventId: string } | { action: 'archived'; event: EventItem };

export const eventsService = {
  async getUpcomingEvents(page = 1, limit = 9): Promise<PaginatedEvents> {
    const response = await apiClient.get<ApiSuccessResponse<EventItem[]>>('/events', {
      params: { page, limit },
    });
    return {
      events: response.data.data,
      meta: response.data.meta ?? { page, limit, total: response.data.data.length, totalPages: 1 },
    };
  },

  async searchEvents(params: SearchEventsParams): Promise<PaginatedEvents> {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== undefined && value !== ''),
    );
    const response = await apiClient.get<ApiSuccessResponse<EventItem[]>>('/events/search', {
      params: cleanParams,
    });
    return {
      events: response.data.data,
      meta: response.data.meta ?? {
        page: params.page ?? 1,
        limit: params.limit ?? 9,
        total: response.data.data.length,
        totalPages: 1,
      },
    };
  },

  async getEventById(id: string): Promise<EventItem> {
    const response = await apiClient.get<ApiSuccessResponse<EventItem>>(`/events/${id}`);
    return response.data.data;
  },

  async createEvent(payload: EventMutationPayload): Promise<EventItem> {
    const response = await apiClient.post<ApiSuccessResponse<EventItem>>('/events', payload);
    return response.data.data;
  },

  async updateEvent(id: string, payload: Partial<EventMutationPayload>): Promise<EventItem> {
    const response = await apiClient.put<ApiSuccessResponse<EventItem>>(`/events/${id}`, payload);
    return response.data.data;
  },

  async deleteEvent(id: string): Promise<DeleteEventResponse> {
    const response = await apiClient.delete<ApiSuccessResponse<DeleteEventResponse>>(
      `/events/${id}`,
    );
    return response.data.data;
  },

  async addSeats(id: string, seats: number): Promise<EventItem> {
    const response = await apiClient.post<ApiSuccessResponse<EventItem>>(
      `/events/${id}/add-seats`,
      { seats },
    );
    return response.data.data;
  },
};
