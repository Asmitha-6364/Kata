import { Response } from 'express';

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: object;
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
  meta?: object;
}

export interface SendErrorOptions {
  statusCode: number;
  code: string;
  message: string;
  details?: unknown;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/**
 * Builds standardized pagination metadata for list responses.
 */
export function buildPaginationMeta(page: number, limit: number, total: number): PaginationMeta {
  return {
    page,
    limit,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
  };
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
