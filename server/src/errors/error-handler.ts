import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { errorCodes } from 'fastify'
import { env } from '../config/env.js'
import { HttpError } from './http-error.js'

export function createErrorHandler(app: FastifyInstance) {
  return (error: Error, request: FastifyRequest, reply: FastifyReply) => {
    let publicError: HttpError | undefined

    if (error instanceof HttpError && error.statusCode >= 400 && error.statusCode < 500) {
      publicError = error
    } else if (error instanceof app.multipartErrors.RequestFileTooLargeError) {
      publicError = new HttpError(413, 'FILE_TOO_LARGE', `The PDF exceeds the ${env.MAX_FILE_SIZE}-byte upload limit.`)
    } else if (error instanceof app.multipartErrors.FilesLimitError) {
      publicError = new HttpError(400, 'MULTIPLE_FILES', 'Provide only one PDF file.')
    } else if (error instanceof app.multipartErrors.InvalidMultipartContentTypeError) {
      publicError = new HttpError(415, 'INVALID_MULTIPART', 'Use multipart form data to upload a PDF.')
    } else if (error instanceof app.multipartErrors.PartsLimitError || error instanceof app.multipartErrors.FieldsLimitError) {
      publicError = new HttpError(413, 'MULTIPART_LIMIT', 'The multipart request contains too many parts.')
    } else if (error instanceof errorCodes.FST_ERR_CTP_INVALID_JSON_BODY || error instanceof errorCodes.FST_ERR_CTP_EMPTY_JSON_BODY) {
      publicError = new HttpError(400, 'INVALID_JSON', 'Provide a valid JSON request body.')
    } else if (error instanceof errorCodes.FST_ERR_CTP_BODY_TOO_LARGE) {
      publicError = new HttpError(413, 'BODY_TOO_LARGE', 'The request body is too large.')
    } else if (error instanceof errorCodes.FST_ERR_CTP_INVALID_MEDIA_TYPE) {
      publicError = new HttpError(415, 'UNSUPPORTED_MEDIA_TYPE', 'The request content type is not supported.')
    }

    if (publicError) {
      request.log.warn({ err: error }, 'Request rejected')
      return reply.status(publicError.statusCode).send({
        message: publicError.message,
        code: publicError.code,
        ...(publicError.details === undefined ? {} : { details: publicError.details }),
      })
    }

    request.log.error({ err: error }, 'Request failed')
    return reply.status(500).send({ message: 'Internal server error.', code: 'INTERNAL_ERROR' })
  }
}
