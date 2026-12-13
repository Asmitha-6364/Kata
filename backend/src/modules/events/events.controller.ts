import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/api-response';
import { asyncHandler } from '../../utils/async-handler';
import { ListEventsQuery, SearchEventsQuery } from './events.schemas';
import { EventsService } from './events.service';

export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await this.eventsService.listEvents(req.query as unknown as ListEventsQuery);
    sendSuccess(res, result.events, { meta: result.meta });
  });

  search = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await this.eventsService.searchEvents(req.query as unknown as SearchEventsQuery);
    sendSuccess(res, result.events, { meta: result.meta });
  });

  getById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const event = await this.eventsService.getEventById(req.params.id ?? '');
    sendSuccess(res, event);
  });

  create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const created = await this.eventsService.createEvent(req.body);
    sendSuccess(res, created, { statusCode: 201 });
  });

  update = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const updated = await this.eventsService.updateEvent(req.params.id ?? '', req.body);
    sendSuccess(res, updated);
  });

  remove = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await this.eventsService.deleteEvent(req.params.id ?? '');
    sendSuccess(res, result);
  });

  addSeats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const updated = await this.eventsService.addSeats(req.params.id ?? '', req.body.seats);
    sendSuccess(res, updated);
  });
}
