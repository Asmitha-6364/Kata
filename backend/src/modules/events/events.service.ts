import { NotImplementedError } from '../../errors/app-error';
import { EventsRepository } from './events.repository';
import { CreateEventInput, ListEventsQuery, UpdateEventInput } from './events.schemas';

/**
 * Events domain service contract.
 */
export class EventsService {
  constructor(private readonly eventsRepository: EventsRepository) {}

  async listEvents(_query: ListEventsQuery): Promise<never> {
    void this.eventsRepository;
    throw new NotImplementedError('Event listing is not implemented yet');
  }

  async getEventById(_id: string): Promise<never> {
    throw new NotImplementedError('Event lookup is not implemented yet');
  }

  async createEvent(_input: CreateEventInput): Promise<never> {
    throw new NotImplementedError('Event creation is not implemented yet');
  }

  async updateEvent(_id: string, _input: UpdateEventInput): Promise<never> {
    throw new NotImplementedError('Event update is not implemented yet');
  }

  async deleteEvent(_id: string): Promise<never> {
    throw new NotImplementedError('Event deletion is not implemented yet');
  }
}
