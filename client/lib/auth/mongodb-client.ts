import { MongoClient } from 'mongodb'

const mongoUri = process.env.MONGODB_URI

if (!mongoUri) {
  throw new Error('MONGODB_URI must be set for Auth.js database sessions.')
}

const client = new MongoClient(mongoUri)

/**
 * Next.js reloads modules repeatedly in development. Caching the promise on
 * globalThis prevents every reload from opening another MongoDB connection.
 */
const globalForMongo = globalThis as typeof globalThis & {
  mongoClientPromise?: Promise<MongoClient>
}

const mongoClientPromise =
  process.env.NODE_ENV === 'development'
    ? (globalForMongo.mongoClientPromise ??= client.connect())
    : client.connect()

export default mongoClientPromise
