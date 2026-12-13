import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/async-handler';
import { ListEventsQuery } from './events.schemas';
import { EventsService } from './events.service';

export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  list = asyncHandler(async (req: Request, _res: Response): Promise<void> => {
    await this.eventsService.listEvents(req.query as unknown as ListEventsQuery);
  });

  getById = asyncHandler(async (req: Request, _res: Response): Promise<void> => {
    await this.eventsService.getEventById(req.params.id ?? '');
  });

  create = asyncHandler(async (req: Request, _res: Response): Promise<void> => {
    await this.eventsService.createEvent(req.body);
  });

  update = asyncHandler(async (req: Request, _res: Response): Promise<void> => {
    await this.eventsService.updateEvent(req.params.id ?? '', req.body);
  });

  remove = asyncHandler(async (req: Request, _res: Response): Promise<void> => {
    await this.eventsService.deleteEvent(req.params.id ?? '');
  });
}
