import { Event } from '@prisma/client';
import { BadRequestError, ConflictError, NotFoundError } from '../../errors/app-error';
import { buildPaginationMeta, PaginationMeta } from '../../utils/api-response';
import { EventsRepository } from './events.repository';
import {
  CreateEventInput,
  ListEventsQuery,
  SearchEventsQuery,
  UpdateEventInput,
} from './events.schemas';

export type { PaginationMeta };

export interface EventDto {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  totalSeats: number;
  availableSeats: number;
  archivedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaginatedEventsResponse {
  events: EventDto[];
  meta: PaginationMeta;
}

export type DeleteEventResult =
  { action: 'deleted'; eventId: string } | { action: 'archived'; event: EventDto };

/**
 * Serializes a Prisma Event record into a plain API DTO with numeric ticketPrice.
 */
export function toEventDto(event: Event): EventDto {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    description: event.description,
    venue: event.venue,
    category: event.category,
    dateTime: event.dateTime,
    ticketPrice: Number(event.ticketPrice.toFixed(2)),
    totalSeats: event.totalSeats,
    availableSeats: event.availableSeats,
    archivedAt: event.archivedAt,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}

/**
 * Encapsulates business rules for event creation, discovery, search, updates, and safe archival.
 */
export class EventsService {
  constructor(
    private readonly eventsRepository: EventsRepository,
    private readonly nowProvider: () => Date = () => new Date(),
  ) {}

  async listEvents(query: ListEventsQuery): Promise<PaginatedEventsResponse> {
    const now = this.nowProvider();
    const { items, total } = await this.eventsRepository.findUpcoming(now, query.page, query.limit);

    return {
      events: items.map(toEventDto),
      meta: buildPaginationMeta(query.page, query.limit, total),
    };
  }

  async searchEvents(query: SearchEventsQuery): Promise<PaginatedEventsResponse> {
    const now = this.nowProvider();
    const { items, total } = await this.eventsRepository.search(query, now);

    return {
      events: items.map(toEventDto),
      meta: buildPaginationMeta(query.page, query.limit, total),
    };
  }

  async getEventById(id: string): Promise<EventDto> {
    const event = await this.eventsRepository.findById(id);
    if (!event || event.archivedAt !== null) {
      throw new NotFoundError('Event not found');
    }

    return toEventDto(event);
  }

  async createEvent(input: CreateEventInput): Promise<EventDto> {
    this.ensureFutureDate(input.dateTime);

    const availableSeats = input.availableSeats ?? input.totalSeats;
    if (availableSeats > input.totalSeats) {
      throw new BadRequestError('Available seats cannot exceed total seats');
    }

    const existing = await this.eventsRepository.findByEventCode(input.eventCode);
    if (existing) {
      throw new ConflictError(`An event with event code "${input.eventCode}" already exists`);
    }

    const created = await this.eventsRepository.create({
      eventCode: input.eventCode,
      name: input.name,
      description: input.description,
      venue: input.venue,
      category: input.category,
      dateTime: input.dateTime,
      ticketPrice: input.ticketPrice,
      totalSeats: input.totalSeats,
      availableSeats,
    });

    return toEventDto(created);
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<EventDto> {
    const existing = await this.eventsRepository.findById(id);
    if (!existing || existing.archivedAt !== null) {
      throw new NotFoundError('Event not found');
    }

    if (input.dateTime) {
      this.ensureFutureDate(input.dateTime);
    }

    if (input.eventCode && input.eventCode !== existing.eventCode) {
      const duplicate = await this.eventsRepository.findByEventCode(input.eventCode);
      if (duplicate) {
        throw new ConflictError(`An event with event code "${input.eventCode}" already exists`);
      }
    }

    const bookedSeats = existing.totalSeats - existing.availableSeats;
    const nextTotalSeats = input.totalSeats ?? existing.totalSeats;

    if (nextTotalSeats < bookedSeats) {
      throw new BadRequestError('Total seats cannot be less than already booked seats');
    }

    const nextAvailableSeats =
      input.availableSeats !== undefined
        ? input.availableSeats
        : input.totalSeats !== undefined
          ? nextTotalSeats - bookedSeats
          : existing.availableSeats;

    if (nextAvailableSeats > nextTotalSeats) {
      throw new BadRequestError('Available seats cannot exceed total seats');
    }

    const updated = await this.eventsRepository.update(id, {
      ...input,
      ...(input.totalSeats !== undefined || input.availableSeats !== undefined
        ? { availableSeats: nextAvailableSeats }
        : {}),
    });

    return toEventDto(updated);
  }

  async deleteEvent(id: string): Promise<DeleteEventResult> {
    const existing = await this.eventsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    if (existing.archivedAt !== null) {
      return { action: 'archived', event: toEventDto(existing) };
    }

    const bookingCount = await this.eventsRepository.countBookingsByEventId(id);
    if (bookingCount > 0) {
      // Preserve historical bookings by archiving instead of hard-deleting the event row.
      const archived = await this.eventsRepository.archiveById(id, this.nowProvider());
      return { action: 'archived', event: toEventDto(archived) };
    }

    await this.eventsRepository.deleteById(id);
    return { action: 'deleted', eventId: id };
  }

  async addSeats(id: string, seats: number): Promise<EventDto> {
    if (!Number.isInteger(seats) || seats <= 0) {
      throw new BadRequestError('Seat count must be a positive whole number');
    }

    const updated = await this.eventsRepository.addSeats(id, seats);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }

    return toEventDto(updated);
  }

  private ensureFutureDate(dateTime: Date): void {
    if (dateTime.getTime() <= this.nowProvider().getTime()) {
      throw new BadRequestError('Event date and time must be in the future');
    }
  }
}
