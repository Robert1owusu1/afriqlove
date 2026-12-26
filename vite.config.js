import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// "npm run preview" sends the same security headers as the live site, so problems show up here first.
const { headers } = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'))
const liveHeaders = Object.fromEntries(headers[0].headers.map(({ key, value }) => [key, value]))

const api = 'http://localhost:5000'

export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': api, '/uploads': api } },
  preview: { proxy: { '/api': api, '/uploads': api }, headers: liveHeaders },
})
