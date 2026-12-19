export class AppError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 400, code = "APP_ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Unauthorized") {
    super(message, 401, "UNAUTHORIZED");
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "Forbidden") {
    super(message, 403, "FORBIDDEN");
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Not found") {
    super(message, 404, "NOT_FOUND");
  }
}

export class RateLimitError extends AppError {
  constructor(message = "Too many requests") {
    super(message, 429, "RATE_LIMITED");
  }
}

export function errorResponse(error: unknown) {
  if (error instanceof AppError) {
    return {
      ok: false as const,
      error: error.message,
      code: error.code,
      status: error.status,
    };
  }

  console.error(error);
  return {
    ok: false as const,
    error: "Unexpected server error",
    code: "INTERNAL_ERROR",
    status: 500,
  };
}
