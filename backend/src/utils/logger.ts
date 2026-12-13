export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'silent';

export interface Logger {
  debug(message: string, meta?: Record<string, unknown>): void;
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string, meta?: Record<string, unknown>): void;
}

export interface CreateLoggerOptions {
  level?: LogLevel;
  sink?: (serialized: string) => void;
}

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  silent: 100,
};

/**
 * Creates a structured JSON logger with configurable level filtering and output sink.
 */
export function createLogger(options: CreateLoggerOptions = {}): Logger {
  const configuredLevel = options.level ?? 'info';
  const sink = options.sink ?? ((line: string) => console.log(line));

  const log = (
    level: Exclude<LogLevel, 'silent'>,
    message: string,
    meta?: Record<string, unknown>,
  ) => {
    if (LEVEL_PRIORITY[level] < LEVEL_PRIORITY[configuredLevel]) {
      return;
    }

    const entry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      ...(meta ?? {}),
    };

    sink(JSON.stringify(entry));
  };

  return {
    debug: (message, meta) => log('debug', message, meta),
    info: (message, meta) => log('info', message, meta),
    warn: (message, meta) => log('warn', message, meta),
    error: (message, meta) => log('error', message, meta),
  };
}
