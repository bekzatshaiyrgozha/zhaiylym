import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Lists every built file for the service worker, so the app works offline after the first visit.
const precache = () => ({
  name: 'precache',
  apply: 'build',
  closeBundle() {
    const root = 'dist'
    const files = readdirSync(root, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => relative(root, join(f.parentPath, f.name))).filter((f) => !['sw.js', 'precache.json'].includes(f)).sort()
    const hash = createHash('sha256')
    for (const f of files) hash.update(f).update(readFileSync(join(root, f)))
    const version = `${Date.now().toString().padStart(14, '0')}-${hash.digest('hex').slice(0, 8)}`
    writeFileSync(join(root, 'precache.json'), JSON.stringify({ version, files: ['./', ...files.map((f) => `./${f}`)] }))
  },
})

// Relative base lets the same build work on GitHub Pages or any folder.
export default defineConfig({ base: './', plugins: [react(), precache()], build: { chunkSizeWarningLimit: 900 } })
