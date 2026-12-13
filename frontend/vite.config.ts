import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Operator contact for Impressum and privacy policy; kept out of the repository (see src/pages/operator.ts).
const OPERATOR_VARIABLES = ['VITE_OPERATOR_NAME', 'VITE_OPERATOR_STREET', 'VITE_OPERATOR_CITY', 'VITE_OPERATOR_EMAIL']

export default defineConfig(({ command, mode }) => {
  if (command === 'build') {
    const env = { ...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env }
    const missing = OPERATOR_VARIABLES.filter((name) => !env[name]?.trim())
    if (missing.length > 0) {
      throw new Error(`Missing ${missing.join(', ')}: set them in frontend/.env.local or as build environment.`)
    }
  }
  return {
    plugins: [react()],
    server: {
      proxy: {
        '/api': 'http://localhost:8080',
      },
    },
    test: {
      environment: 'jsdom',
      setupFiles: './src/setupTests.ts',
      globals: true,
      // Dummy operator contact for tests; the real one never enters the repository.
      env: {
        VITE_OPERATOR_NAME: 'Test Operator',
        VITE_OPERATOR_STREET: 'Teststraße 1',
        VITE_OPERATOR_CITY: '12345 Teststadt',
        VITE_OPERATOR_EMAIL: 'operator@example.org',
      },
    },
  }
})
