import { Response } from 'express';

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface SendSuccessOptions {
  statusCode?: number;
  meta?: Record<string, unknown>;
}

export interface SendErrorOptions {
  statusCode: number;
  code: string;
  message: string;
  details?: unknown;
}

/**
 * Sends a standardized JSON success response.
 */
export function sendSuccess<T>(res: Response, data: T, options: SendSuccessOptions = {}): void {
  const payload: ApiSuccessResponse<T> = {
    success: true,
    data,
    ...(options.meta !== undefined ? { meta: options.meta } : {}),
  };

  res.status(options.statusCode ?? 200).json(payload);
}

/**
 * Sends a standardized JSON error response.
 */
export function sendError(res: Response, options: SendErrorOptions): void {
  const payload: ApiErrorResponse = {
    success: false,
    error: {
      code: options.code,
      message: options.message,
      ...(options.details !== undefined ? { details: options.details } : {}),
    },
  };

  res.status(options.statusCode).json(payload);
}
