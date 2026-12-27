import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { Page } from '@playwright/test'
import { CODE, fakeSupabase } from './fake-supabase'
import { expect, test as base } from './fixtures'

/** O app publicado usa o Supabase; aqui ele roda igual, com o servidor simulado. */
const test = base.extend<{ api: Awaited<ReturnType<typeof fakeSupabase>> }>({
  api: [async ({ page }, use) => use(await fakeSupabase(page)), { auto: true }],
})

const title = (page: Page, name: string) => page.getByRole('heading', { name, level: 1 })
const addPlace = (page: Page) => page.getByRole('link', { name: 'Cadastrar novo lugar' })

async function login(page: Page, email: string) {
  await page.goto('./#/entrar')
  await page.getByLabel('E-mail').fill(email)
  await page.getByRole('button', { name: 'Enviar código' }).click()
  await page.getByLabel('Código').fill(CODE)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(title(page, 'Onde comer hoje?')).toBeVisible()
}

/** O navegador registra no console toda resposta 4xx: aceita só essas quando o erro é o próprio teste */
function expectHttpErrors(errors: string[]) {
  expect(errors.length).toBeGreaterThan(0)
  for (const e of errors) expect(e).toMatch(/Failed to load resource.*status of 4\d\d/)
  errors.length = 0
}

/** Colunas da tabela no supabase/schema.sql: gravar um campo que não existe lá quebra no banco real */
function columns(table: string) {
  const sql = readFileSync(fileURLToPath(new URL('../supabase/schema.sql', import.meta.url)), 'utf8')
  const body = sql.match(new RegExp(`create table if not exists public\\.${table} \\(([\\s\\S]*?)\\n\\);`))![1]
  return [...body.matchAll(/^ {2}([a-z_]+) /gm)].map((m) => m[1])
}

test.describe('sem login', () => {
  test('vê tudo, mas não edita', async ({ page }) => {
    await page.goto('./')
    await expect(page.getByText('7 lugares', { exact: true })).toBeVisible()
    await expect(page.getByText('Modo demonstração')).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Entrar para editar' })).toBeVisible()
    await expect(addPlace(page)).toHaveCount(0)

    await page.goto('./#/lugar/demo-soba')
    await expect(page.getByRole('article')).toHaveCount(3)
    await expect(page.getByRole('link', { name: 'Editar lugar' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Registrar visita' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: /Apagar visita/ })).toHaveCount(0)
  })

  test('link direto para cadastrar ou editar é barrado', async ({ page }) => {
    for (const path of ['novo', 'lugar/demo-soba/editar']) {
      await page.goto(`./#/${path}`)
      await expect(page.getByText('Só quem administra o app pode cadastrar lugares.')).toBeVisible()
    }
  })

  test('banco fora do ar mostra o erro em vez de lista vazia', async ({ page, api, errors }) => {
    api.fail.read = 'banco pausado'
    await page.goto('./')
    await expect(page.getByRole('alert')).toContainText('Não deu pra carregar os lugares: banco pausado')
    await expect(page.getByText('Nenhum lugar com esses filtros')).toHaveCount(0)
    expectHttpErrors(errors)
  })
})

test.describe('login', () => {
  test('admin entra, continua logado ao reabrir e consegue sair', async ({ page, api }) => {
    await login(page, api.admin)
    // Só contas que já existem: o login nunca pode criar usuário novo
    expect(api.otpRequests).toEqual([expect.objectContaining({ email: api.admin, create_user: false })])
    await expect(addPlace(page)).toBeVisible()
    await page.reload()
    await expect(addPlace(page)).toBeVisible()

    await page.getByRole('navigation').getByRole('link', { name: 'Visitas' }).click()
    await page.getByRole('button', { name: 'Sair da conta de edição' }).click()
    await expect(page.getByRole('link', { name: 'Entrar para editar' })).toBeVisible()
    await page.getByRole('navigation').getByRole('link', { name: 'Início' }).click()
    await expect(addPlace(page)).toHaveCount(0)
  })

  test('conta que não é admin entra, mas não edita', async ({ page, api }) => {
    const checked = page.waitForResponse(/\/rest\/v1\/admins/)
    await login(page, api.other)
    await checked
    await expect(page.getByText('7 lugares', { exact: true })).toBeVisible()
    await expect(addPlace(page)).toHaveCount(0)
  })

  test('código errado avisa e deixa tentar de novo', async ({ page, api, errors }) => {
    await page.goto('./#/entrar')
    await page.getByLabel('E-mail').fill(api.admin)
    await page.getByRole('button', { name: 'Enviar código' }).click()
    const enter = page.getByRole('button', { name: 'Entrar', exact: true })
    await page.getByLabel('Código').fill('123')
    await expect(enter).toBeDisabled()
    await page.getByLabel('Código').fill('000000')
    await enter.click()
    await expect(page.getByRole('alert')).toBeVisible()
    expectHttpErrors(errors)

    await page.getByLabel('Código').fill(CODE)
    await enter.click()
    await expect(addPlace(page)).toBeVisible()
  })
})

test.describe('gravação', () => {
  test('cadastrar envia a foto e só campos que existem no banco', async ({ page, api }) => {
    await login(page, api.admin)
    await addPlace(page).click()
    const png = await page.evaluate(() => {
      const c = document.createElement('canvas')
      c.width = c.height = 20
      return c.toDataURL('image/png').split(',')[1]
    })
    await page
      .getByLabel('Adicionar fotos')
      .setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
    await expect(page.getByRole('button', { name: 'Remover foto' })).toBeVisible()
    await page.getByLabel('Nome').fill('  Lugar Novo ')
    await page.getByRole('button', { name: 'Brinquedoteca' }).click()
    await page.getByRole('button', { name: 'Grande' }).click()
    await page.getByLabel('Bom pra idade').fill('2 a 8 anos')
    await page.getByRole('button', { name: 'Salvar lugar' }).click()
    await expect(title(page, 'Lugar Novo')).toBeVisible()

    expect(api.uploads).toHaveLength(1)
    expect(api.uploads[0].path).toMatch(/^fotos\/[0-9a-f-]{36}\.webp$/)
    expect(api.uploads[0].size).toBeGreaterThan(0)
    expect(api.writes).toHaveLength(1)
    const { method, table, body } = api.writes[0]
    expect([method, table]).toEqual(['POST', 'places'])
    expect(body).toMatchObject({
      name: 'Lugar Novo',
      kids_space: true,
      kids_types: ['Brinquedoteca'],
      kids_size: 'grande',
      kids_age: '2 a 8 anos',
      photos: [expect.stringContaining(`/public/${api.uploads[0].path}`)],
    })
    expect(columns('places')).toEqual(expect.arrayContaining(Object.keys(body!)))
  })

  test('editar grava só no lugar certo e sem os números calculados', async ({ page, api }) => {
    await login(page, api.admin)
    await page.getByRole('link', { name: /Hashi Bistrô/ }).last().click()
    await page.getByRole('link', { name: 'Editar lugar' }).click()
    await page.getByLabel('Observações').fill('Chegar cedo')
    await page.getByRole('button', { name: 'Salvar lugar' }).click()
    await expect(page.getByText('Chegar cedo')).toBeVisible()

    expect(api.writes).toHaveLength(1)
    const { method, table, id, body } = api.writes[0]
    expect([method, table, id]).toEqual(['PATCH', 'places', 'demo-hashi'])
    expect(body).toMatchObject({ name: 'Hashi Bistrô', neighborhood: 'Chácara Cachoeira', notes: 'Chegar cedo' })
    expect(columns('places')).toEqual(expect.arrayContaining(Object.keys(body!)))
  })

  test('registrar e apagar visita', async ({ page, api }) => {
    await login(page, api.admin)
    await page.goto('./#/lugar/demo-nonna')
    await page.getByRole('link', { name: 'Registrar visita' }).click()
    await page.getByLabel('Quando fomos').fill('2026-11-20')
    await page.getByRole('button', { name: '4 estrelas' }).click()
    await page.getByRole('button', { name: 'Amou' }).click()
    await page.getByLabel('Quanto gastamos').fill('99,90')
    await page.getByRole('button', { name: 'Salvar visita' }).click()
    await expect(page.getByRole('article')).toContainText('Bebê amou · R$ 99,90')
    const visit = {
      place_id: 'demo-nonna',
      visited_on: '2026-11-20',
      rating: 4,
      baby_liked: 'amou',
      would_return: null,
      spent: 99.9,
      notes: null,
    }
    expect(api.writes).toEqual([{ method: 'POST', table: 'visits', id: null, body: visit }])
    expect(columns('visits')).toEqual(expect.arrayContaining(Object.keys(visit)))

    page.once('dialog', (d) => d.accept())
    await page.getByRole('button', { name: /Apagar visita/ }).click()
    await expect(page.getByText('Ainda não fomos. Bora?')).toBeVisible()
    expect(api.writes[1]).toMatchObject({ method: 'DELETE', table: 'visits', id: expect.any(String) })
  })

  test('apagar lugar', async ({ page, api }) => {
    await login(page, api.admin)
    await page.goto('./#/lugar/demo-forno')
    await page.getByRole('link', { name: 'Editar lugar' }).click()
    page.once('dialog', (d) => d.accept())
    await page.getByRole('button', { name: 'Apagar lugar' }).click()
    await expect(page.getByText('6 lugares', { exact: true })).toBeVisible()
    expect(api.writes).toEqual([{ method: 'DELETE', table: 'places', id: 'demo-forno', body: null }])
  })

  test('se o banco recusar, avisa e não perde o que foi digitado', async ({ page, api, errors }) => {
    await login(page, api.admin)
    await page.goto('./#/lugar/demo-nonna')
    await page.getByRole('link', { name: 'Registrar visita' }).click()
    await page.getByRole('button', { name: '4 estrelas' }).click()
    await page.getByLabel('Anotações').fill('Texto longo que não pode sumir')
    api.fail.write = 'sem permissão'
    const save = page.getByRole('button', { name: 'Salvar visita' })
    await save.click()
    await expect(page.getByRole('alert')).toHaveText('sem permissão')
    await expect(page.getByLabel('Anotações')).toHaveValue('Texto longo que não pode sumir')
    expectHttpErrors(errors)

    // Quando o banco volta, é só tocar em salvar de novo
    api.fail.write = null
    await save.click()
    await expect(page.getByRole('article')).toContainText('Texto longo que não pode sumir')
  })
})
