import 'dotenv/config'
import EmbeddedPostgres from 'embedded-postgres'
import { existsSync } from 'node:fs'
const url = new URL(process.env.DATABASE_URL)
const pg = new EmbeddedPostgres({
  databaseDir: '.data/postgres',
  user: url.username,
  password: url.password,
  port: Number(url.port),
  persistent: true,
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
  postgresFlags: ['-c', 'listen_addresses=127.0.0.1'],
})
if (!existsSync('.data/postgres/PG_VERSION')) await pg.initialise()
await pg.start()
process.on('SIGINT', async () => {
  await pg.stop()
  process.exit()
})
setInterval(() => {}, 60000)
