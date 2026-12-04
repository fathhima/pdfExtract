import { buildApp } from './app.js'
import { env } from './config/env.js'
import { connectToDatabase, disconnectFromDatabase } from './db/connection.js'
import { ensureUploadDirectory } from './utils/file-storage.js'

const app = await buildApp()
app.addHook('onClose', disconnectFromDatabase)

try {
  await connectToDatabase()
  await ensureUploadDirectory()
  await app.listen({ port: env.PORT, host: env.HOST })
} catch (error) {
  app.log.error(error, 'Unable to start server')
  process.exitCode = 1
  await app.close()
}
