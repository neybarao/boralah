import { expect, test } from '@playwright/test'
import { formatDay, isOpenNow, openStatus } from '../src/lib/hours'
import type { OpeningHours, Place, Visit } from '../src/lib/types'
import { applyFilters, DEFAULT_FILTERS, formatDate, formatRating, parseMoney, timeAgo, withStats } from '../src/lib/utils'

// Novembro de 2026 começa num domingo, então o dia do mês - 1 é o dia da semana
const at = (weekday: number, h: number, m = 0) => new Date(2026, 10, 1 + weekday, h, m)
const [DOM, SEG, TER, SEX, SAB] = [0, 1, 2, 5, 6]

test.describe('horário de funcionamento', () => {
  const H = { open: '11:00', close: '23:00' }
  const closedMonday: OpeningHours = [H, null, H, H, H, H, H]

  test('aberto e fechado no mesmo dia, inclusive nos minutos de virada', () => {
    expect(openStatus(closedMonday, at(TER, 10, 59))).toEqual({ open: false, label: 'Fechado · abre às 11h' })
    expect(openStatus(closedMonday, at(TER, 11))).toEqual({ open: true, label: 'Aberto · fecha às 23h' })
    expect(isOpenNow(closedMonday, at(TER, 22, 59))).toBe(true)
    expect(openStatus(closedMonday, at(TER, 23))).toEqual({ open: false, label: 'Fechado · abre amanhã às 11h' })
  })

  test('dia fechado aponta para o próximo dia aberto', () => {
    expect(openStatus(closedMonday, at(SEG, 15))?.label).toBe('Fechado · abre amanhã às 11h')
    // Domingo à noite: segunda fecha, então só na terça
    expect(openStatus(closedMonday, at(DOM, 23, 30))?.label).toBe('Fechado · abre ter às 11h')
  })

  test('quem fecha depois da meia-noite continua aberto de madrugada', () => {
    const late = { open: '18:00', close: '02:00' }
    const weekend: OpeningHours = [null, null, null, null, null, late, late]
    expect(openStatus(weekend, at(SEX, 23, 30))).toEqual({ open: true, label: 'Aberto · fecha às 2h' })
    expect(isOpenNow(weekend, at(SAB, 1, 59))).toBe(true)
    expect(openStatus(weekend, at(SAB, 2))).toEqual({ open: false, label: 'Fechado · abre às 18h' })
    // Madrugada de domingo ainda é a noite de sábado, mesmo com domingo fechado
    expect(isOpenNow(weekend, at(DOM, 1))).toBe(true)
    // Madrugada de sexta: quinta não abriu
    expect(isOpenNow(weekend, at(SEX, 1))).toBe(false)
  })

  test('sem horário informado não é aberto nem fechado', () => {
    expect(openStatus(null, at(TER, 12))).toBeNull()
    expect(isOpenNow(null, at(TER, 12))).toBe(false)
    expect(openStatus(Array(7).fill(null), at(TER, 12))).toEqual({ open: false, label: 'Fechado' })
  })

  test('texto do horário de um dia', () => {
    expect(formatDay({ open: '09:00', close: '18:30' })).toBe('9h às 18h30')
    expect(formatDay(null)).toBe('Fechado')
  })
})

const place = (id: string, extra: Partial<Place> = {}): Place => ({
  id,
  name: id,
  category: 'Pizza',
  price_level: 2,
  neighborhood: null,
  maps_url: null,
  instagram: null,
  kids_space: true,
  kids_types: ['Parquinho'],
  kids_age: null,
  kids_size: null,
  kids_monitor: 'nao_sei',
  opening_hours: null,
  high_chair: 'nao_sei',
  changing_table: 'nao_sei',
  photos: [],
  notes: null,
  created_at: '2026-11-01T00:00:00Z',
  ...extra,
})

const visit = (place_id: string, visited_on: string, rating: number): Visit => ({
  id: `${place_id}-${visited_on}`,
  place_id,
  visited_on,
  rating,
  baby_liked: null,
  would_return: null,
  spent: null,
  notes: null,
  created_at: '2026-11-01T00:00:00Z',
})

test('média, número de visitas e última visita de cada lugar', () => {
  const [a, b] = withStats(
    [place('a'), place('b')],
    [visit('a', '2026-05-10', 3), visit('a', '2026-09-01', 4), visit('a', '2026-01-20', 5)],
  )
  expect(a).toMatchObject({ visit_count: 3, avg_rating: 4, last_visit: '2026-09-01' })
  expect(b).toMatchObject({ visit_count: 0, avg_rating: null, last_visit: null })
})

test.describe('filtros', () => {
  const places = withStats(
    [
      place('Sobá do Zé', { category: 'Regional', price_level: 1, neighborhood: 'Carandá Bosque' }),
      place('Pizza Cara', { price_level: 3 }),
      place('Sempre Aberto', { opening_hours: Array(7).fill({ open: '00:00', close: '00:00' }) }),
      place('Sem Kids', { kids_space: false }),
    ],
    [visit('Pizza Cara', '2026-09-01', 4)],
  )
  const names = (f: Partial<typeof DEFAULT_FILTERS>) =>
    applyFilters(places, { ...DEFAULT_FILTERS, ...f }).map((p) => p.name)

  test('sem filtro, mostra só lugares com espaço kids', () => {
    expect(names({})).toEqual(['Sobá do Zé', 'Pizza Cara', 'Sempre Aberto'])
  })

  test('cada filtro sozinho e combinados', () => {
    expect(names({ category: 'Regional' })).toEqual(['Sobá do Zé'])
    expect(names({ cheap: true })).toEqual(['Sobá do Zé', 'Sempre Aberto'])
    expect(names({ never: true })).toEqual(['Sobá do Zé', 'Sempre Aberto'])
    expect(names({ open: true })).toEqual(['Sempre Aberto'])
    expect(names({ category: 'Pizza', cheap: true })).toEqual(['Sempre Aberto'])
  })

  test('busca por nome, categoria e bairro, sem ligar para acento e maiúscula', () => {
    expect(names({ query: '  SOBA ' })).toEqual(['Sobá do Zé'])
    expect(names({ query: 'caranda' })).toEqual(['Sobá do Zé'])
    expect(names({ query: 'regional' })).toEqual(['Sobá do Zé'])
    expect(names({ query: 'nada disso' })).toEqual([])
  })
})

test('valor gasto digitado de vários jeitos', () => {
  const cases: [string, number | null][] = [
    ['80', 80],
    ['R$ 80,50', 80.5],
    ['80.50', 80.5],
    ['1.234', 1234],
    ['1.234,56', 1234.56],
    ['R$ 12.345.678,9', 12345678.9],
    ['', null],
    ['oitenta', null],
    ['1,234.56', null],
  ]
  for (const [text, value] of cases) expect(parseMoney(text), text).toBe(value)
})

test('datas e notas em português', () => {
  expect(formatDate('2026-02-05')).toBe('5 fev 2026')
  expect(formatRating(4)).toBe('4,0')
  expect(formatRating(4.25)).toMatch(/^4,[23]$/)

  const daysAgo = (n: number) => {
    const d = new Date()
    d.setDate(d.getDate() - n)
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
  }
  const cases: [number, string][] = [
    [0, 'hoje'],
    [1, 'ontem'],
    [13, 'há 13 dias'],
    [21, 'há 3 semanas'],
    [90, 'há 3 meses'],
    [370, 'há 1 ano'],
    [740, 'há 2 anos'],
  ]
  for (const [days, text] of cases) expect(timeAgo(daysAgo(days)), `${days} dias`).toBe(text)
})
