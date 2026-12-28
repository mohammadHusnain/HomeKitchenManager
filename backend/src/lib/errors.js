/** An error that the user may see. Everything else becomes "Something went wrong on our side." */
export class AppError extends Error {
  constructor(status, code, message, fields = {}) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
  }
}

export const notFound = (thing) => new AppError(404, 'NOT_FOUND', `We could not find this ${thing}.`)
export const conflict = (code, message, fields) => new AppError(409, code, message, fields)
export const invalid = (fields) => new AppError(400, 'VALIDATION_FAILED', 'Please check the marked fields.', fields)
