import { TripoError } from './types';

export class TripoAPIError extends Error {
  public code: number;
  public suggestion?: string;

  constructor(error: TripoError) {
    super(error.message);
    this.name = 'TripoAPIError';
    this.code = error.code;
    this.suggestion = error.suggestion;
  }
}

export class TripoTimeoutError extends Error {
  constructor(taskId: string, timeout: number) {
    super(`Task ${taskId} timed out after ${timeout}ms`);
    this.name = 'TripoTimeoutError';
  }
}

export class TripoInsufficientCreditsError extends Error {
  public required: number;
  public available: number;

  constructor(required: number, available: number) {
    super(`Insufficient credits: required ${required}, available ${available}`);
    this.name = 'TripoInsufficientCreditsError';
    this.required = required;
    this.available = available;
  }
}

// 错误代码映射
export const ERROR_CODES = {
  2000: 'Rate limit exceeded',
  2001: 'Invalid request parameters',
  2002: 'Task type not supported',
  2010: 'Insufficient credits',
  2011: 'File size too large',
  2012: 'Invalid file format',
  4001: 'Invalid API key',
  4003: 'Access forbidden',
  5000: 'Internal server error',
} as const;

export function isTripoError(error: any): error is TripoAPIError {
  return error instanceof TripoAPIError;
}

export function handleTripoError(error: any): never {
  if (error.code && ERROR_CODES[error.code as keyof typeof ERROR_CODES]) {
    throw new TripoAPIError({
      code: error.code,
      message: ERROR_CODES[error.code as keyof typeof ERROR_CODES],
      suggestion: error.suggestion
    });
  }
  
  if (error.code === 2010) {
    throw new TripoInsufficientCreditsError(
      error.required || 0,
      error.available || 0
    );
  }
  
  throw new TripoAPIError({
    code: error.code || 5000,
    message: error.message || 'Unknown error',
    suggestion: error.suggestion
  });
}