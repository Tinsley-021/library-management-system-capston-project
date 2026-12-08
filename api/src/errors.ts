export class AppError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to modify this record.') {
    super(message, 403);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Requested record was not found.') {
    super(message, 404);
  }
}

export class ConflictError extends AppError {
  constructor(message = 'This record already exists.') {
    super(message, 409);
  }
}
