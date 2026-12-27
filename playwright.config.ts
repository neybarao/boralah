import { defineConfig, devices } from '@playwright/test'

/**
 * Testes de regressão do SPA, em três grupos (nenhum toca no banco real):
 *
 * - regras: funções puras de src/lib (horários, filtros, datas), sem navegador
 * - celular: fluxos no modo demonstração, com os dados fictícios de src/lib/mock.ts
 * - supabase: login, permissões e gravação contra um Supabase simulado
 *   (e2e/fake-supabase.ts responde no lugar do servidor)
 */
const server = (outDir: string, port: number) => ({
  // O modo "e2e" não carrega o .env.production: sem variáveis, o app sobe em modo demonstração
  command: `npx vite build --mode e2e --outDir ${outDir} && npx vite preview --mode e2e --outDir ${outDir} --port ${port} --strictPort`,
  url: `http://localhost:${port}/boralah/`,
  reuseExistingServer: !process.env.CI,
  timeout: 120_000,
})

// Usa o Chrome já instalado (máquina local e runners do GitHub), sem baixar navegador
const phone = { ...devices['Pixel 7'], channel: 'chrome' }

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // update.spec altera o sw.js publicado; os outros arquivos bloqueiam service worker e não são afetados

  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4173/boralah/',
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    locale: 'pt-BR',
    timezoneId: 'America/Campo_Grande',
  },
  projects: [
    { name: 'regras', testMatch: 'rules.spec.ts' },
    { name: 'celular', testIgnore: ['rules.spec.ts', 'supabase.spec.ts'], use: phone },
    {
      name: 'supabase',
      testMatch: 'supabase.spec.ts',
      use: { ...phone, baseURL: 'http://localhost:4174/boralah/' },
    },
  ],
  webServer: [
    server('dist-e2e', 4173),
    {
      ...server('dist-e2e-supabase', 4174),
      // Endereço que não existe: toda chamada é respondida pelo e2e/fake-supabase.ts
      env: { VITE_SUPABASE_URL: 'https://boralah-teste.supabase.co', VITE_SUPABASE_KEY: 'chave-de-teste' },
    },
  ],
})
