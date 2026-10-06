export type AppErrorCode =
  | "SLOT_TAKEN"
  | "NOT_FOUND"
  | "TOO_LATE"
  | "INVALID_PHONE"
  | "NAME_REQUIRED"
  | "CONSENT_REQUIRED"
  | "VALIDATION"
  | "FORBIDDEN"
  | "UNAUTHORIZED";

const STATUS: Record<AppErrorCode, number> = {
  SLOT_TAKEN: 409,
  NOT_FOUND: 404,
  TOO_LATE: 422,
  INVALID_PHONE: 422,
  NAME_REQUIRED: 422,
  CONSENT_REQUIRED: 422,
  VALIDATION: 422,
  FORBIDDEN: 403,
  UNAUTHORIZED: 401,
};

export class AppError extends Error {
  constructor(
    public code: AppErrorCode,
    message?: string,
  ) {
    super(message ?? code);
  }
  get status() {
    return STATUS[this.code];
  }
}

export function errorResponse(err: unknown) {
  if (err instanceof AppError) {
    return Response.json({ error: err.code, message: err.message }, { status: err.status });
  }
  console.error(err);
  return Response.json({ error: "INTERNAL" }, { status: 500 });
}
