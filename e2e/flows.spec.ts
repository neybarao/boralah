import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

/**
 * Fluxos do dia a dia no modo demonstração. Os testes procuram botões, textos e
 * rótulos, nunca classes, cores ou posições: o visual pode mudar à vontade.
 */

const list = (page: Page) =>
  page.locator('section').filter({ has: page.getByRole('heading', { name: 'Todos os lugares' }) })
const chip = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const title = (page: Page, name: string) => page.getByRole('heading', { name, level: 1 })
/** Valor de um item da ficha do espaço kids, ex.: fact(page, 'Tamanho') */
const fact = (page: Page, term: string) =>
  page.locator('dl > div').filter({ has: page.getByText(term, { exact: true }) }).getByRole('definition')

/** Um PNG de verdade, gerado no próprio navegador */
async function png(page: Page, name: string) {
  const base64 = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 40
    c.height = 30
    c.getContext('2d')!.fillRect(0, 0, 40, 30)
    return c.toDataURL('image/png').split(',')[1]
  })
  return { name, mimeType: 'image/png', buffer: Buffer.from(base64, 'base64') }
}

test.describe('Filtros do início', () => {
  test('categoria, nunca fomos e até $$ se somam', async ({ page }) => {
    await page.goto('./')
    await expect(list(page).getByText('7 lugares')).toBeVisible()
    await chip(page, 'Regional').click()
    await expect(list(page).getByText('2 lugares')).toBeVisible()
    await chip(page, 'Nunca fomos').click()
    await expect(list(page).getByText('1 lugar', { exact: true })).toBeVisible()
    await expect(list(page).getByRole('link', { name: /Casa Guavira/ })).toBeVisible()
    await chip(page, 'Todos').click()
    await chip(page, 'Nunca fomos').click()
    await chip(page, 'Até $$').click()
    await expect(list(page).getByText('5 lugares')).toBeVisible()
    await expect(list(page).getByRole('link', { name: /Hashi/ })).toHaveCount(0)
  })

  test('sem resultado, "Limpar filtros" traz tudo de volta', async ({ page }) => {
    await page.goto('./')
    await chip(page, 'Outro').click()
    await page.getByRole('searchbox').fill('xyz')
    await expect(page.getByText('Nenhum lugar com esses filtros')).toBeVisible()
    await page.getByRole('button', { name: 'Limpar filtros' }).click()
    await expect(list(page).getByText('7 lugares')).toBeVisible()
    await expect(page.getByRole('searchbox')).toHaveValue('')
  })

  test('filtro continua ligado depois de abrir um lugar e voltar', async ({ page }) => {
    await page.goto('./')
    await chip(page, 'Pizza').click()
    await list(page).getByRole('link', { name: /Forno Vivo/ }).click()
    await expect(title(page, 'Forno Vivo Pizzaria')).toBeVisible()
    await page.getByRole('link', { name: 'Voltar' }).click()
    await expect(chip(page, 'Pizza')).toHaveAttribute('aria-pressed', 'true')
    await expect(list(page).getByText('1 lugar', { exact: true })).toBeVisible()
  })
})

test.describe('Sorteio', () => {
  test('respeita os filtros do início e abre o lugar sorteado', async ({ page }) => {
    await page.goto('./')
    await chip(page, 'Japonesa').click()
    await page.getByRole('link', { name: 'Decide pra mim' }).click()
    await expect(page.getByText('1 lugar possível')).toBeVisible()
    await expect(page.getByText('Hashi Bistrô')).toBeVisible()
    // Com uma opção só, não há o que sortear de novo
    await expect(page.getByRole('button', { name: 'Sortear outro' })).toBeDisabled()
    await page.getByRole('link', { name: 'Bora nesse!' }).click()
    await expect(title(page, 'Hashi Bistrô')).toBeVisible()
  })

  test('sem opção, explica e deixa mudar os filtros', async ({ page }) => {
    await page.goto('./')
    await page.getByRole('searchbox').fill('xyz')
    await page.getByRole('link', { name: 'Decide pra mim' }).click()
    await expect(page.getByText('Nenhum lugar pra sortear')).toBeVisible()
    await page.getByRole('link', { name: 'Mudar filtros' }).click()
    await expect(page.getByRole('searchbox')).toHaveValue('xyz')
  })
})

test.describe('Horário e tempo', () => {
  test('na segunda, lugar que fecha na segunda aparece fechado', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-11-02T15:00:00-04:00') })
    await page.goto('./#/lugar/demo-grelha')
    await expect(page.getByText('Fechado · abre amanhã às 11h')).toBeVisible()
    await expect(page.getByRole('listitem').filter({ hasText: 'Seg · hoje' })).toContainText('Fechado')
  })

  test('na terça, o mesmo lugar aparece aberto', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-11-03T15:00:00-04:00') })
    await page.goto('./#/lugar/demo-grelha')
    await expect(page.getByText('Aberto · fecha às 23h')).toBeVisible()
    await expect(page.getByRole('listitem').filter({ hasText: 'Ter · hoje' })).toContainText('11h às 23h')
  })

  test('"Faz tempo que não vamos" traz o mais antigo primeiro e pula os recentes', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-11-03T15:00:00-04:00') })
    await page.goto('./')
    const stale = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Faz tempo que não vamos' }) })
    // Ipê foi há 18 dias: fica de fora
    await expect(stale.getByRole('link')).toHaveText([/Grelha.*há 5 meses/, /Hashi.*há 3 meses/, /Sobá.*há 2 meses/])
  })
})

test.describe('Visitas', () => {
  test('lista todas, da mais nova para a mais antiga, e abre o lugar', async ({ page }) => {
    await page.goto('./#/visitas')
    await expect(page.getByText('7 visitas registradas')).toBeVisible()
    await expect(page.getByRole('link').first()).toContainText('16 out 2026')
    await page.getByRole('link').first().click()
    await expect(title(page, 'Lanchonete Ipê')).toBeVisible()
  })

  test('visita completa atualiza a nota do lugar e continua lá ao reabrir', async ({ page }) => {
    await page.goto('./#/lugar/demo-soba')
    await expect(page.getByText('Nota 4,5 · 3 visitas')).toBeVisible()
    await page.getByRole('link', { name: 'Registrar visita' }).click()
    await page.getByLabel('Quando fomos').fill('2026-11-20')
    await page.getByRole('button', { name: '2 estrelas' }).click()
    await chip(page, 'Mais ou menos').click()
    await chip(page, 'Talvez').click()
    await page.getByLabel('Quanto gastamos').fill('R$ 80,50')
    await page.getByRole('button', { name: 'Salvar visita' }).click()

    const visit = page.getByRole('article').filter({ hasText: '20 nov 2026' })
    await expect(visit).toContainText('Bebê achou mais ou menos · Talvez voltemos · R$ 80,50')
    // (5 + 4 + 4,5 + 2) / 4 = 3,875
    await expect(page.getByText('Nota 3,9 · 4 visitas')).toBeVisible()

    await page.reload()
    await expect(visit).toBeVisible()
    await page.goto('./#/visitas')
    await expect(page.getByText('8 visitas registradas')).toBeVisible()
  })

  test('sem nota não salva; data no futuro também não', async ({ page }) => {
    await page.goto('./#/lugar/demo-nonna/visita')
    await page.getByRole('button', { name: 'Salvar visita' }).click()
    await expect(page.getByRole('alert')).toHaveText('Dê uma nota de 1 a 5.')

    await page.getByRole('button', { name: '5 estrelas' }).click()
    const date = page.getByLabel('Quando fomos')
    await date.fill('2099-01-01')
    await page.getByRole('button', { name: 'Salvar visita' }).click()
    expect(await date.evaluate((el: HTMLInputElement) => el.validity.rangeOverflow)).toBe(true)
    await expect(title(page, 'Registrar visita')).toBeVisible()
  })

  test('apagar pede confirmação', async ({ page }) => {
    await page.goto('./#/lugar/demo-hashi')
    const remove = page.getByRole('button', { name: 'Apagar visita de 25 jul 2026' })
    page.once('dialog', (d) => d.dismiss())
    await remove.click()
    await expect(remove).toBeVisible()

    page.once('dialog', (d) => d.accept())
    await remove.click()
    await expect(page.getByText('Ainda não fomos. Bora?')).toBeVisible()
    await expect(page.getByText('Nunca fomos')).toBeVisible()
  })

  // Falha conhecida: o ponto de milhar faz o valor se perder em silêncio. Quando
  // for corrigido, este teste avisa: basta trocar test.fail por test.
  test.fail('valor com ponto de milhar é guardado', async ({ page }) => {
    await page.goto('./#/lugar/demo-nonna/visita')
    await page.getByRole('button', { name: '5 estrelas' }).click()
    await page.getByLabel('Quanto gastamos').fill('1.234,56')
    await page.getByRole('button', { name: 'Salvar visita' }).click()
    await expect(page.getByRole('status')).toHaveText('Visita salva')
    await expect(page.getByRole('article')).toContainText('R$ 1234,56', { timeout: 2_000 })
  })
})

test.describe('Cadastro e edição', () => {
  test('editar vem preenchido, muda só o que foi mexido e mantém as visitas', async ({ page }) => {
    await page.goto('./#/lugar/demo-soba')
    await page.getByRole('link', { name: 'Editar lugar' }).click()
    const name = page.getByLabel('Nome')
    await expect(name).toHaveValue('Sobá do Jardim')
    await expect(page.getByLabel('Tipo de comida')).toHaveValue('Regional')
    await expect(chip(page, 'Parquinho')).toHaveAttribute('aria-pressed', 'true')
    await expect(chip(page, 'Médio')).toHaveAttribute('aria-pressed', 'true')
    await name.fill('Sobá Novo')
    await chip(page, '$$$').click()
    await chip(page, 'Piscina de bolinhas').click()
    await page.getByRole('button', { name: 'Salvar lugar' }).click()

    await expect(page.getByRole('status')).toHaveText('Lugar atualizado')
    await expect(title(page, 'Sobá Novo')).toBeVisible()
    // O bairro não aparece no formulário, mas não pode se perder
    await expect(page.getByText('Regional · $$$ · Jardim dos Estados')).toBeVisible()
    await expect(page.getByText('Piscina de bolinhas')).toBeVisible()
    await expect(fact(page, 'Bom pra idade')).toHaveText('1 a 3 anos')
    await expect(fact(page, 'Monitora')).toHaveText('Monitora em alguns horários')
    await expect(page.getByRole('article')).toHaveCount(3)

    await page.reload()
    await expect(title(page, 'Sobá Novo')).toBeVisible()
  })

  // Falha conhecida: abrir ou recarregar a tela de edição mostra o formulário vazio, e
  // salvar assim apagaria os dados do lugar. Ao corrigir, trocar test.fail por test.
  test.fail('recarregar a tela de edição mantém os dados do lugar', async ({ page }) => {
    await page.goto('./#/lugar/demo-soba/editar')
    await expect(title(page, 'Editar lugar')).toBeVisible()
    await expect(page.getByLabel('Nome')).toHaveValue('Sobá do Jardim', { timeout: 2_000 })
  })

  test('fechar a edição descarta as mudanças', async ({ page }) => {
    await page.goto('./#/lugar/demo-soba')
    await page.getByRole('link', { name: 'Editar lugar' }).click()
    await page.getByLabel('Nome').fill('Não era pra salvar')
    await page.getByRole('button', { name: 'Fechar' }).click()
    await expect(title(page, 'Sobá do Jardim')).toBeVisible()
  })

  test('apagar o lugar pede confirmação e leva as visitas junto', async ({ page }) => {
    await page.goto('./#/lugar/demo-soba')
    await page.getByRole('link', { name: 'Editar lugar' }).click()
    const remove = page.getByRole('button', { name: 'Apagar lugar' })
    page.once('dialog', (d) => d.dismiss())
    await remove.click()
    await expect(title(page, 'Editar lugar')).toBeVisible()

    page.once('dialog', (d) => d.accept())
    await remove.click()
    await expect(page.getByRole('status')).toHaveText('Lugar apagado')
    await expect(list(page).getByText('6 lugares')).toBeVisible()
    await page.getByRole('navigation').getByRole('link', { name: 'Visitas' }).click()
    await expect(page.getByText('4 visitas registradas')).toBeVisible()
  })

  test('horário: copiar para os dias abertos e marcar como não informado', async ({ page }) => {
    await page.goto('./#/lugar/demo-soba')
    await page.getByRole('link', { name: 'Editar lugar' }).click()
    await page.getByLabel('Seg abre').fill('18:00')
    await page.getByLabel('Seg fecha').fill('01:30')
    await page.getByRole('switch', { name: 'Dom aberto' }).click()
    await page.getByRole('button', { name: /Usar o horário de Seg/ }).click()
    await page.getByRole('button', { name: 'Salvar lugar' }).click()
    await expect(page.getByRole('listitem').filter({ hasText: 'Sáb' })).toContainText('18h às 1h30')
    await expect(page.getByRole('listitem').filter({ hasText: 'Dom' })).toContainText('Fechado')

    await page.getByRole('link', { name: 'Editar lugar' }).click()
    await page.getByRole('switch', { name: 'Não sei o horário' }).click()
    await expect(page.getByLabel('Seg abre')).toHaveCount(0)
    await page.getByRole('button', { name: 'Salvar lugar' }).click()
    await expect(page.getByText('Horário ainda não informado.')).toBeVisible()
  })

  test('fotos: adicionar, remover e salvar', async ({ page, errors }) => {
    await page.goto('./#/lugar/demo-soba')
    await page.getByRole('link', { name: 'Editar lugar' }).click()
    const remove = page.getByRole('button', { name: 'Remover foto' })
    await page.getByLabel('Adicionar fotos').setInputFiles(await png(page, 'a.png'))
    await expect(remove).toHaveCount(1)
    await remove.click()
    await expect(remove).toHaveCount(0)
    await page.getByLabel('Adicionar fotos').setInputFiles(await png(page, 'a.png'))
    await expect(remove).toHaveCount(1)
    await page.getByRole('button', { name: 'Salvar lugar' }).click()
    await expect(title(page, 'Sobá do Jardim')).toBeVisible()
    // A foto é reduzida e convertida para WebP antes de guardar
    await expect(page.locator('img[src^="data:image/webp"]')).toBeVisible()
    // Só na demonstração a foto é um data: URL, e o "?tint=1" de photo-tint.ts o invalida.
    // O app trata a falha (fica sem a cor na status bar), mas o navegador registra o erro
    const tint = 'console: Failed to load resource: net::ERR_INVALID_URL'
    await expect.poll(() => errors).toContain(tint)
    errors.splice(errors.indexOf(tint), 1)
  })
})

test('dados corrompidos no aparelho não derrubam o app', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('boralah-demo-v1', '{quebrado'))
  await page.goto('./')
  await expect(list(page).getByText('7 lugares')).toBeVisible()
})

test('links diretos para lugar que não existe mostram a tela de erro', async ({ page }) => {
  for (const path of ['', '/editar', '/visita']) {
    await page.goto(`./#/lugar/nao-existe${path}`)
    await expect(title(page, 'Ops')).toBeVisible()
  }
  await page.getByRole('link', { name: 'Voltar ao início' }).click()
  await expect(title(page, 'Onde comer hoje?')).toBeVisible()
})
