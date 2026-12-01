import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative base lets the same build work on GitHub Pages or any folder.
export default defineConfig({ base: './', plugins: [react()] })
