import type React from 'react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { Dish } from '@/components/dish'
import { BabyFace } from '@/components/faces'
import { RatingPill } from '@/components/place-row'
import { PlaceThumb } from '@/components/place-thumb'
import { BottomNav, Screen } from '@/components/layout'
import { PullToRefresh } from '@/components/pull-to-refresh'
import { checkForUpdate } from '@/lib/sw-update'
import { Button } from '@/components/ui/button'
import { backend } from '@/lib/data'
import { isDemo } from '@/lib/supabase'
import { rememberMorph } from '@/lib/morph'
import { useStore } from '@/lib/store'
import type { Visit } from '@/lib/types'
import { formatDate, formatRating } from '@/lib/utils'

const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']

/** Agrupa por mês, mantendo a ordem: "2026-10" → "Outubro 2026" */
function byMonth(visits: Visit[]) {
  const groups: { key: string; title: string; visits: Visit[] }[] = []
  for (const v of visits) {
    const key = v.visited_on.slice(0, 7)
    let g = groups.find((x) => x.key === key)
    if (!g) {
      const [y, m] = key.split('-').map(Number)
      groups.push((g = { key, title: `${MONTHS[m - 1]} ${y}`, visits: [] }))
    }
    g.visits.push(v)
  }
  return groups
}

export default function Visits() {
  const { visits, getPlace, isAdmin, refresh, loading } = useStore()
  const months = useMemo(() => byMonth(visits), [visits])
  const average = visits.length ? visits.reduce((s, v) => s + v.rating, 0) / visits.length : 0
  const distinct = new Set(visits.map((v) => v.place_id)).size

  return (
    <Screen className="pb-32">
      <PullToRefresh onRefresh={() => Promise.all([refresh(), checkForUpdate({ wait: true })])} />
      <header className="px-5 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-2">
        <h1 className="text-[34px] leading-[1.05] font-extrabold tracking-[-0.035em]">Nossas visitas</h1>
        <p className="pt-1 text-sm font-medium text-muted-foreground">
          {visits.length === 1 ? '1 visita registrada' : `${visits.length} visitas registradas`}
        </p>
      </header>

      {visits.length === 0 && !loading && (
        <div className="animate-rise flex flex-col items-center gap-1.5 px-8 py-12 text-center">
          <Dish category="Vazio" className="animate-sway mb-3 size-44" />
          <span className="text-xl font-extrabold tracking-tight">Nenhuma visita ainda</span>
          <span className="text-sm leading-snug text-muted-foreground">Escolha um lugar e registre a primeira.</span>
          <Button asChild className="mt-4">
            <Link to="/sortear" state={{ tab: true }}>
              Decide pra mim
            </Link>
          </Button>
        </div>
      )}

      {visits.length > 0 && (
        <div className="px-5 pt-3">
          <dl className="animate-rise relative flex overflow-hidden rounded-[28px] bg-star p-5.5 text-star-ink">
            <BabyFace mood="amou" className="animate-bob absolute -right-5 -bottom-7 size-32" />
            <div className="flex flex-1 flex-col-reverse justify-end">
              <dt className="text-sm font-bold">nota média</dt>
              <dd className="text-[52px] leading-none font-extrabold tracking-[-0.05em] tabular-nums">{formatRating(average)}</dd>
            </div>
            <div className="flex flex-[1.5] flex-col-reverse justify-end">
              <dt className="text-sm font-bold">{distinct === 1 ? 'lugar' : 'lugares'}</dt>
              <dd className="text-[52px] leading-none font-extrabold tracking-[-0.05em] tabular-nums">{distinct}</dd>
            </div>
          </dl>
        </div>
      )}

      {months.map((m, k) => (
        <section key={m.key} className="animate-rise stagger px-5 pt-5" style={{ '--i': k + 1 } as React.CSSProperties}>
          <h2 className="pb-1.5 text-lg font-extrabold tracking-tight">{m.title}</h2>
          <div className="flex flex-col">
            {m.visits.map((v) => {
              const place = getPlace(v.place_id)
              if (!place) return null
              return (
                <Link
                  key={v.id}
                  to={`/lugar/${place.id}`}
                  onClick={(e) => rememberMorph(place.id, e.currentTarget.firstElementChild as HTMLElement)}
                  className="flex gap-3.5 rounded-2xl py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <PlaceThumb place={place} className="size-19 rounded-2xl" />
                  <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-base font-extrabold tracking-tight">{place.name}</span>
                      <RatingPill value={v.rating} className="shrink-0" />
                    </div>
                    <span className="text-[13px] font-semibold text-muted-foreground">{formatDate(v.visited_on)}</span>
                    {v.notes && <p className="line-clamp-2 text-sm leading-snug text-text-soft">{v.notes}</p>}
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      ))}

      {!isDemo && (
        <div className="px-5 pt-8">
          {isAdmin ? (
            <Button variant="ghost" size="sm" onClick={() => backend.signOut()}>
              Sair da conta de edição
            </Button>
          ) : (
            <Button asChild variant="ghost" size="sm">
              <Link to="/entrar">Entrar para editar</Link>
            </Button>
          )}
        </div>
      )}

      <BottomNav />
    </Screen>
  )
}
