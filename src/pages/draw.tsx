import { Dices } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Dish } from '@/components/dish'
import { BackButton, BottomNav, Screen, TopBar } from '@/components/layout'
import { OpenBadge, placeMeta, VisitBadge } from '@/components/place-row'
import { PlaceThumb } from '@/components/place-thumb'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { confetti } from '@/lib/confetti'
import { rememberMorph } from '@/lib/morph'
import { gsap, reducedMotion } from '@/lib/motion'
import { useStore } from '@/lib/store'
import type { PlaceWithStats } from '@/lib/types'
import { applyFilters, cn } from '@/lib/utils'

/** Sorteia um lugar diferente do anterior. */
function pickOther(pool: PlaceWithStats[], avoid?: PlaceWithStats) {
  const options = pool.length > 1 ? pool.filter((p) => p.id !== avoid?.id) : pool
  return options[Math.floor(Math.random() * options.length)]
}

/** Quantos cartões passam antes do sorteado */
const SPINS = 13
/** Quanto a roleta passa do ponto antes de assentar, em px */
const OVERSHOOT = 16

function ReelCard({ place, details }: { place: PlaceWithStats; details: boolean }) {
  return (
    <div className="flex h-full shrink-0 flex-col bg-background">
      <div className="relative min-h-0 flex-1">
        <PlaceThumb place={place} eager className="absolute inset-0 size-full" />
      </div>
      <div className="flex flex-col gap-1.5 px-5 pt-4 pb-5">
        <span className="truncate text-[26px] leading-tight font-extrabold tracking-[-0.03em]">{place.name}</span>
        <span className="truncate text-sm font-medium text-muted-foreground">{placeMeta(place)}</span>
        <div className="mt-1 flex h-6 flex-wrap gap-1.5 overflow-hidden">
          {details && (
            <>
              <OpenBadge place={place} className="animate-rise" />
              {place.kids_types[0] && (
                <Badge variant="kids" className="animate-rise [animation-delay:60ms]">
                  {place.kids_types[0]}
                </Badge>
              )}
              <span className="animate-rise flex [animation-delay:120ms]">
                <VisitBadge place={place} />
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default function Draw() {
  const { places, filters } = useStore()
  const pool = useMemo(() => applyFilters(places, filters), [places, filters])
  // Fita da roleta. Parada, tem só o sorteado; girando, começa nele e termina no próximo
  const [strip, setStrip] = useState<PlaceWithStats[]>([])
  const [round, setRound] = useState(0)
  const rolling = strip.length > 1
  const windowRef = useRef<HTMLDivElement>(null)
  const stripRef = useRef<HTMLDivElement>(null)

  const current = strip[0]
  const roll = useCallback(() => {
    if (!pool.length) return setStrip([])
    const winner = pickOther(pool, current)
    if (pool.length < 2 || reducedMotion()) {
      setStrip([winner])
      setRound((r) => r + 1)
      return
    }
    const next: PlaceWithStats[] = [current ?? pickOther(pool)]
    while (next.length < SPINS) next.push(pickOther(pool, next[next.length - 1]))
    if (next[next.length - 1].id === winner.id) next.pop()
    // O último só aparece de relance, quando a roleta passa do ponto
    setStrip([...next, winner, pickOther(pool, winner)])
  }, [pool, current])

  // Sorteia ao abrir a tela
  useEffect(() => {
    roll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool.length])

  useLayoutEffect(() => {
    const el = stripRef.current
    if (!el) return
    gsap.set(el, { y: 0 })
    if (strip.length < 2) return
    const stop = (strip.length - 2) * windowRef.current!.offsetHeight
    // Um recuo curto, embala, freia devagar, passa um tiquinho e volta: roda pesada, não troca de slide
    const tl = gsap
      .timeline({
        onComplete: () => {
          setStrip([strip[strip.length - 2]])
          setRound((r) => r + 1)
          confetti(windowRef.current!.parentElement)
          navigator.vibrate?.(12) // vibra no Android; o iPhone não permite
        },
      })
      .to(el, { y: -(stop + OVERSHOOT), duration: 2, ease: 'power3.inOut' })
      .to(el, { y: -stop, duration: 0.42, ease: 'sine.inOut' })
    return () => {
      tl.kill()
    }
  }, [strip])

  const active = [
    filters.open && 'Aberto agora',
    filters.category !== 'Todos' ? filters.category : 'Todas as categorias',
    filters.never && 'Nunca fomos',
    filters.cheap && 'Até $$',
    filters.query && `“${filters.query}”`,
  ].filter(Boolean) as string[]

  return (
    <Screen className="flex flex-col overflow-x-clip pb-29">
      <TopBar title="Decide pra mim" back={<BackButton to="/" />} />

      <div className="flex flex-wrap items-center gap-1.5 px-5 pt-1">
        {active.map((f) => (
          <span key={f} className="rounded-full bg-muted px-3 py-1.5 text-xs font-bold">
            {f}
          </span>
        ))}
        <Link to="/" state={{ back: true }} className="px-1.5 py-1.5 text-xs font-bold text-primary underline underline-offset-2">
          Mudar filtros
        </Link>
      </div>

      {!pool.length ? (
        <div className="animate-rise flex flex-1 flex-col items-center justify-center gap-1.5 px-8 pb-10 text-center">
          <Dish category="Vazio" className="animate-sway mb-3 size-44" />
          <span className="text-xl font-extrabold tracking-tight">Nenhum lugar pra sortear</span>
          <span className="text-sm text-muted-foreground">Os filtros atuais não deixaram nenhuma opção.</span>
        </div>
      ) : (
        current && (
          <>
            <div className="flex flex-1 flex-col justify-center gap-3 px-5 py-4">
              <p className="h-7 text-center text-lg font-extrabold tracking-tight" aria-live="polite">
                {rolling ? (
                  <span className="text-muted-foreground">Sorteando…</span>
                ) : (
                  <span key={round} className="animate-rise inline-block">
                    {current.visit_count === 0 ? 'Que tal algo novo hoje?' : 'Que tal voltar aqui?'}
                  </span>
                )}
              </p>

              <div className="relative">
                <div
                  key={rolling ? 'rolling' : `done-${round}`}
                  ref={windowRef}
                  className={cn(
                    'relative h-[clamp(17rem,calc(100dvh-25rem),27rem)] overflow-hidden rounded-[28px] shadow-[0_0_0_1.5px_var(--line),0_18px_40px_-18px_var(--shadow-color)]',
                    !rolling && round > 0 && 'animate-settle',
                  )}
                >
                  <div ref={stripRef} aria-hidden={rolling} className="h-full will-change-transform">
                    {strip.map((p, i) => (
                      <ReelCard key={i} place={p} details={!rolling} />
                    ))}
                  </div>
                </div>
              </div>

              <span className="text-center text-xs font-medium text-muted-foreground">
                {pool.length} {pool.length === 1 ? 'lugar possível' : 'lugares possíveis'}
              </span>
            </div>

            <div className="grid grid-cols-[auto_1fr] gap-2.5 px-5 max-[359px]:grid-cols-1">
              <Button variant="muted" size="lg" className="px-5 text-base" disabled={pool.length < 2 || rolling} onClick={roll}>
                <Dices size={20} aria-hidden="true" className={cn(rolling && 'animate-wiggle')} /> Sortear outro
              </Button>
              <Button asChild size="lg" className={cn('px-4 transition-opacity', rolling && 'pointer-events-none opacity-40')}>
                <Link
                  to={`/lugar/${current.id}`}
                  aria-disabled={rolling}
                  onClick={() => rememberMorph(current.id, stripRef.current?.querySelector<HTMLElement>('.absolute'))}
                >
                  Bora nesse!
                </Link>
              </Button>
            </div>
          </>
        )
      )}

      <BottomNav />
    </Screen>
  )
}
