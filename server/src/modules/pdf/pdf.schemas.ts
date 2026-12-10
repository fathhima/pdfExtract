import mongoose from 'mongoose'
import { z } from 'zod'

export const documentIdSchema = z
  .string()
  .refine(mongoose.isValidObjectId, 'Document id must be a valid MongoDB id.')

export const extractRequestSchema = z.object({
  pages: z
    .array(z.number().int().positive())
    .min(1, 'Select at least one page.')
    .superRefine((pages, context) => {
      if (new Set(pages).size !== pages.length) {
        context.addIssue({ code: z.ZodIssueCode.custom, message: 'Duplicate pages are not allowed.' })
      }
    }),
})

