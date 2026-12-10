import mongoose from 'mongoose'
import { env } from '../config/env.js'

let connectionPromise: Promise<typeof mongoose> | null = null

/**
 * Opens one shared Mongoose connection for the process.
 * Mongoose models use this connection automatically.
 */
export async function connectToDatabase() {
  if (mongoose.connection.readyState === 1) return mongoose

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(env.MONGODB_URI).catch((error: unknown) => {
      connectionPromise = null
      throw error
    })
  }

  return connectionPromise
}

/** Closes the connection during a graceful server shutdown. */
export async function disconnectFromDatabase() {
  connectionPromise = null
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect()
}

/** Gives infrastructure code access to the MongoDB database behind Mongoose. */
export function getDatabase() {
  if (!mongoose.connection.db) throw new Error('MongoDB is not connected.')
  return mongoose.connection.db
}
