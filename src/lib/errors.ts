export type AppErrorOptions = {
  retryable?: boolean;
  details?: unknown;
};

export class AppError extends Error {
  public readonly retryable: boolean;
  public readonly details?: unknown;

  constructor(
    public readonly code: string,
    public readonly status: number,
    message: string,
    options: AppErrorOptions = {}
  ) {
    super(message);
    this.name = "AppError";
    this.retryable = options.retryable ?? false;
    this.details = options.details;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}
