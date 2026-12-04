import { readFileSync, writeFileSync } from 'fs'
import { randomBytes } from 'crypto'
const secret = () => randomBytes(32).toString('hex')
const source = readFileSync('.env.example', 'utf8')
  .replace('CHANGE_ME', secret())
  .replace('GENERATE_32_RANDOM_BYTES_IN_HEX', secret())
  .replace('SET_A_RANDOM_PASSWORD', secret())
  .replace('SET_A_RECEPTION_PASSWORD', secret())
try {
  writeFileSync('.env', source, { flag: 'wx', mode: 0o600 })
  console.log('Created .env with development credentials.')
} catch (e) {
  if (e.code !== 'EEXIST') throw e
  console.log('Using existing .env.')
}
