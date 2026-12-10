import mongoose, { type HydratedDocument, type Model } from 'mongoose'

export interface PdfDocumentFields {
  /** Auth.js user id. Every document query will include this value. */
  ownerId: string
  /** The user-facing filename. It is never used as a filesystem path. */
  originalName: string
  /** Server-generated filename, for example 550e8400-e29b-41d4-a716-446655440000.pdf. */
  storageKey: string
  mimeType: string
  size: number
  pageCount: number
  createdAt: Date
  updatedAt: Date
}

export type PdfDocument = HydratedDocument<PdfDocumentFields>

const pdfDocumentSchema = new mongoose.Schema<PdfDocumentFields>(
  {
    ownerId: { type: String, required: true, index: true },
    originalName: { type: String, required: true, trim: true, maxlength: 255 },
    storageKey: { type: String, required: true, unique: true, immutable: true },
    mimeType: { type: String, required: true, enum: ['application/pdf'] },
    size: { type: Number, required: true, min: 1 },
    pageCount: { type: Number, required: true, min: 1 },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

pdfDocumentSchema.index({ ownerId: 1, createdAt: -1 })

export const PdfDocumentModel =
  (mongoose.models.PdfDocument as Model<PdfDocumentFields> | undefined) ??
  mongoose.model<PdfDocumentFields>('PdfDocument', pdfDocumentSchema)
