import { NextFunction, Request, Response } from 'express';
import { ZodTypeAny } from 'zod';
import { ValidationError } from '../errors/app-error';

export interface RequestValidationSchemas {
  body?: ZodTypeAny;
  params?: ZodTypeAny;
  query?: ZodTypeAny;
}

export interface ValidationIssueDetail {
  path: string;
  message: string;
}

/**
 * Validates request body, params, and query against Zod schemas and replaces them with parsed values.
 */
export function validateRequest(schemas: RequestValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const targets: Array<{ key: keyof RequestValidationSchemas; value: unknown }> = [
      { key: 'params', value: req.params },
      { key: 'query', value: req.query },
      { key: 'body', value: req.body },
    ];

    const issues: ValidationIssueDetail[] = [];

    for (const target of targets) {
      const schema = schemas[target.key];
      if (!schema) continue;

      const parsed = schema.safeParse(target.value);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          const fieldPath =
            issue.path.length > 0 ? `${target.key}.${issue.path.join('.')}` : target.key;
          issues.push({
            path: fieldPath,
            message: issue.message,
          });
        }
      } else {
        (req as unknown as Record<string, unknown>)[target.key] = parsed.data;
      }
    }

    if (issues.length > 0) {
      next(new ValidationError('Request validation failed', issues));
      return;
    }

    next();
  };
}
