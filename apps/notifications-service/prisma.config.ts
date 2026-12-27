import { existsSync } from 'node:fs'
import { defineConfig } from 'prisma/config'

// Prisma does not read .env by itself; a variable set in the shell still wins
if (existsSync('.env')) process.loadEnvFile('.env')

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // read directly, not with Prisma's env(), which would make `prisma generate` need the variable
  datasource: { url: process.env.DATABASE_URL },
})
