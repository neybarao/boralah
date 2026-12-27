import type React from 'react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Armchair, AtSign, Baby, Blocks, Cake, MapPin, Pencil, Plus, Trash2, UserRoundCheck, type LucideIcon } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { BackButton, Screen, StickyAction } from '@/components/layout'
import { BabyFace } from '@/components/faces'
import { OpenBadge, placeMeta, RatingPill, VisitBadge } from '@/components/place-row'
import { PlaceThumb } from '@/components/place-thumb'
import { Button } from '@/components/ui/button'
import { backend } from '@/lib/data'
import { playMorph, rememberMorph } from '@/lib/morph'
import { gsap, reducedMotion } from '@/lib/motion'
import { applyTopTint, topColor } from '@/lib/photo-tint'
import { scrollEvents, scroller } from '@/lib/scroller'
import { getTopGap } from '@/lib/viewport'
import { useStore } from '@/lib/store'
import { formatDay } from '@/lib/hours'
import { KIDS_MONITOR, KIDS_SIZES, WEEKDAYS, type BabyLiked, type DayHours, type WouldReturn, type YesNoUnknown } from '@/lib/types'
import { cn, formatDate } from '@/lib/utils'
import NotFound from './not-found'

const YNU: Record<YesNoUnknown, string> = { sim: 'Sim', nao: 'Não', nao_sei: 'Não sei' }
const BABY: Record<BabyLiked, string> = { amou: 'Bebê amou', mais_ou_menos: 'Bebê achou mais ou menos', nao_curtiu: 'Bebê não curtiu' }
const AGAIN: Record<WouldReturn, string> = { sim: 'Voltaríamos', talvez: 'Talvez voltemos', nao: 'Não voltaríamos' }

/** Um item do espaço kids: ícone cheio quando tem, apagado quando não tem ou não se sabe */
function KidsFact({ Icon, label, value, on, index }: { Icon: LucideIcon; label: string; value: string; on: boolean; index: number }) {
  return (
    <div
      className={cn('animate-rise stagger flex flex-col gap-2.5 rounded-2xl bg-background p-3.5', index === 0 && 'col-span-2 flex-row items-center')}
      style={{ '--i': index + 5 } as React.CSSProperties}
    >
      <span
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-full',
          on ? 'bg-kids text-background' : 'bg-muted text-muted-foreground',
        )}
      >
        <Icon size={20} aria-hidden="true" />
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
        <dd className={cn('text-[15px] leading-tight font-extrabold', !on && 'text-muted-foreground')}>{value}</dd>
      </div>
    </div>
  )
}

const DAY_MIN = 24 * 60
const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/** Faixa de 24 horas com o período aberto pintado; no dia de hoje, um traço marca a hora atual */
function HoursBar({ day, today }: { day: DayHours | null; today: boolean }) {
  const now = new Date()
  const start = day ? toMin(day.open) : 0
  // Fecha depois da meia-noite: a faixa vai até o fim do dia
  const end = day ? (toMin(day.close) <= start ? DAY_MIN : toMin(day.close)) : 0
  return (
    <span aria-hidden="true" className="relative h-2 flex-1 rounded-full bg-line">
      {day && (
        <span
          className={cn('animate-grow-x absolute inset-y-0 origin-left rounded-full', today ? 'bg-kids' : 'bg-control-off')}
          style={{ left: `${(start / DAY_MIN) * 100}%`, width: `${((end - start) / DAY_MIN) * 100}%` }}
        />
      )}
      {today && (
        <span
          className="absolute -top-1 h-4 w-[3px] -translate-x-1/2 rounded-full bg-foreground shadow-[0_0_0_2px_var(--muted)]"
          style={{ left: `${((now.getHours() * 60 + now.getMinutes()) / DAY_MIN) * 100}%` }}
        />
      )}
    </span>
  )
}

/** Fotos da capa: arrasta para o lado, com bolinhas mostrando em qual está */
function HeroPhotos({ photos, className }: { photos: string[]; className: string }) {
  const [at, setAt] = useState(0)
  return (
    <div className="relative">
      <div
        className={cn('no-scrollbar animate-hero flex snap-x snap-mandatory overflow-x-auto', className)}
        onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.offsetWidth))}
      >
        {photos.map((src) => (
          <img key={src} src={src} alt="" className={cn('w-full shrink-0 snap-center object-cover', className)} />
        ))}
      </div>
      <div aria-hidden="true" className="absolute inset-x-0 bottom-11 flex justify-center">
        <span className="flex gap-1.5 rounded-full bg-black/45 px-2.5 py-2">
          {photos.map((src, i) => (
            <span
              key={src}
              className={cn('h-1.5 rounded-full bg-white transition-[width,opacity] duration-300 ease-out', i === at ? 'w-4.5' : 'w-1.5 opacity-55')}
            />
          ))}
        </span>
      </div>
    </div>
  )
}

const HERO_H = 'h-[calc(22rem+env(safe-area-inset-top)+var(--top-gap,0px))]'

/**
 * Foto de capa com profundidade: ao rolar, ela sobe mais devagar que o texto;
 * ao puxar além do topo (o quique do iOS), ela cresce em vez de abrir um vão.
 */
function useHeroParallax(ready: boolean) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || reducedMotion()) return
    const setY = gsap.quickSetter(el, 'y', 'px')
    const setScale = gsap.quickSetter(el, 'scale')
    // Sem foto, o prato ilustrado gira de leve com a rolagem, como se rolasse na mesa
    const dish = el.querySelector('[data-dish]')
    const setTurn = dish ? gsap.quickSetter(dish, 'rotation', 'deg') : null
    let frame = 0
    const update = () => {
      frame = 0
      // Em repouso a página fica rolada em getTopGap(): a foto começa por trás da status bar
      const y = scroller().scrollTop - getTopGap()
      setTurn?.(y * 0.12)
      if (y < 0) {
        setY(y)
        setScale(1 + -y / el.offsetHeight)
      } else {
        setY(y * 0.4)
        setScale(1)
      }
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    gsap.set(el, { transformOrigin: '50% 100%' })
    const box = scrollEvents()
    box.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      box.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [ready])

  // No app instalado (standalone) a página começa abaixo da status bar. A foto
  // ganha essa altura a mais em cima e a tela abre já rolada nela: assim a foto
  // aparece por trás do relógio e da bateria, como o conteúdo do Dia ao rolar.
  useEffect(() => {
    if (!ready) return
    const gap = getTopGap()
    if (!gap) return
    const t = requestAnimationFrame(() => {
      if (scroller().scrollTop < gap) scroller().scrollTop = gap
    })
    return () => cancelAnimationFrame(t)
  }, [ready])
  return ref
}

/** Área da status bar com a cor do topo da foto de capa, enquanto a tela está aberta */
function useStatusBarTint(photo: string | undefined) {
  useEffect(() => {
    if (!photo) return
    let undo: (() => void) | undefined
    let alive = true
    void topColor(photo).then((c) => {
      if (alive && c) undo = applyTopTint(c)
    })
    return () => {
      alive = false
      undo?.()
    }
  }, [photo])
}

export default function PlacePage() {
  const { id } = useParams()
  const { getPlace, visits, isAdmin, refresh } = useStore()
  const place = getPlace(id)
  const heroRef = useHeroParallax(!!place)
  useStatusBarTint(place?.photos[0])

  // Vindo de um cartão: a imagem tocada cresce até virar a capa
  const ready = !!place
  useLayoutEffect(() => {
    if (!ready || !id) return
    // Um quadro depois, quando a rolagem da tela anterior já foi zerada
    const frame = requestAnimationFrame(() => playMorph(id, heroRef.current, scroller().scrollTop - getTopGap()))
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, id])
  if (!place) return <NotFound />

  const mine = visits.filter((v) => v.place_id === place.id)
  const handle = place.instagram?.replace(/^@/, '').trim()
  const size = KIDS_SIZES.find((s) => s.value === place.kids_size)
  const today = new Date().getDay()

  return (
    <Screen className={isAdmin ? 'pb-36' : 'pb-16'}>
      {/* Corta só embaixo e dos lados: no quique do topo a foto pode crescer para cima */}
      <div className="relative [clip-path:inset(-100vh_0_0_0)]">
        <div ref={heroRef} className="will-change-transform">
          {place.photos.length > 1 ? (
            <HeroPhotos photos={place.photos} className={HERO_H} />
          ) : (
            <PlaceThumb place={place} eager className={cn('animate-hero w-full', HERO_H)} />
          )}
        </div>
        {/* Sombra suave no topo: deixa o relógio e a bateria legíveis sobre qualquer foto */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[calc(env(safe-area-inset-top)+4.5rem)] bg-gradient-to-b from-black/40 to-transparent"
        />
        <div className="absolute inset-x-5 top-[calc(var(--top-gap,0px)+env(safe-area-inset-top)+1.75rem)] flex justify-between">
          <BackButton to="/" className="bg-background" onClick={() => rememberMorph(place.id, heroRef.current?.querySelector<HTMLElement>('img, .animate-hero'))} />
          {isAdmin && (
            <Button asChild variant="muted" size="icon" aria-label="Editar lugar" className="bg-background hover:bg-background/90">
              <Link to={`/lugar/${place.id}/editar`}>
                <Pencil size={18} />
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* A folha sobe por cima da capa, com os cantos arredondados */}
      <div className="animate-sheet relative -mt-8 rounded-t-[32px] bg-background">
      <div className="flex flex-col gap-2 px-5 pt-7">
        <h1 className="text-[32px] leading-[1.05] font-extrabold tracking-[-0.035em] text-balance">{place.name}</h1>
        <span className="text-[15px] font-medium text-muted-foreground">{placeMeta(place)}</span>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          <OpenBadge place={place} long />
          <VisitBadge place={place} />
        </div>
      </div>

      {(place.maps_url || handle) && (
        <div className="flex gap-2.5 px-5 pt-5">
          {place.maps_url && (
            <Button asChild variant="secondary" className="h-12 flex-1">
              <a href={place.maps_url} target="_blank" rel="noreferrer">
                <MapPin size={18} aria-hidden="true" /> Abrir no mapa
              </a>
            </Button>
          )}
          {handle && (
            <Button asChild variant="muted" className="h-12 flex-1">
              <a href={`https://instagram.com/${encodeURIComponent(handle)}`} target="_blank" rel="noreferrer">
                <AtSign size={18} aria-hidden="true" /> Instagram
              </a>
            </Button>
          )}
        </div>
      )}

      <section className="mx-5 mt-6 flex flex-col gap-3 rounded-[28px] bg-kids-soft p-3.5">
        <div className="flex flex-col gap-0.5 px-1.5 pt-1.5">
          <h2 className="text-xl font-extrabold tracking-tight text-kids">Espaço kids</h2>
          {place.kids_types.length > 0 && <p className="text-sm font-semibold text-kids-label">{place.kids_types.join(', ')}</p>}
        </div>
        <dl className="grid grid-cols-2 gap-2">
          {(
            [
              [Cake, 'Bom pra idade', place.kids_age || 'Não sei', !!place.kids_age],
              [Blocks, 'Tamanho', size?.label ?? 'Não sei', !!size],
              [
                UserRoundCheck,
                'Monitora',
                KIDS_MONITOR[place.kids_monitor ?? 'nao_sei'],
                place.kids_monitor === 'sim' || place.kids_monitor === 'alguns_horarios',
              ],
              [Armchair, 'Cadeirão', YNU[place.high_chair], place.high_chair === 'sim'],
              [Baby, 'Trocador', YNU[place.changing_table], place.changing_table === 'sim'],
            ] as [LucideIcon, string, string, boolean][]
          ).map(([Icon, label, value, on], i) => (
            <KidsFact key={label} Icon={Icon} label={label} value={value} on={on} index={i} />
          ))}
        </dl>
      </section>

      <section className="flex flex-col gap-2.5 px-5 pt-8">
        <h2 className="text-xl font-extrabold tracking-tight">Horário</h2>
        {place.opening_hours ? (
          <ul className="-mx-2.5 flex flex-col text-sm">
            {[1, 2, 3, 4, 5, 6, 0].map((d) => (
              <li
                key={d}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-2.5 py-2',
                  d === today ? 'bg-muted font-extrabold' : 'font-medium text-text-soft',
                )}
              >
                <span className="w-8 shrink-0">
                  {WEEKDAYS[d]}
                  {d === today && <span className="sr-only"> · hoje</span>}
                </span>
                <HoursBar day={place.opening_hours![d]} today={d === today} />
                <span className="w-24 shrink-0 text-right tabular-nums">{formatDay(place.opening_hours![d])}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm font-medium text-muted-foreground">Horário ainda não informado.</p>
        )}
      </section>

      {place.notes && (
        <p className="mx-5 mt-7 rounded-2xl bg-muted p-4.5 text-[15px] leading-relaxed text-text-soft">{place.notes}</p>
      )}

      <section className="flex flex-col px-5 pt-8">
        <h2 className="mb-3 text-xl font-extrabold tracking-tight">Nossas visitas</h2>
        {mine.length === 0 && (
          <div className="flex items-center gap-4 rounded-2xl bg-muted p-4.5">
            <BabyFace mood="amou" className="animate-sway size-14 shrink-0" />
            <p className="text-[15px] leading-snug font-bold">Ainda não fomos. Bora?</p>
          </div>
        )}
        <div className="flex flex-col gap-3">
          {mine.map((v) => (
            <article key={v.id} className="flex flex-col gap-2 rounded-2xl bg-muted p-4.5">
              <div className="flex items-center gap-3">
                {v.baby_liked && <BabyFace mood={v.baby_liked} className="size-11 shrink-0" />}
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="text-[15px] font-extrabold">{formatDate(v.visited_on)}</span>
                  <span className="text-xs leading-snug font-semibold text-muted-foreground">
                    {[
                      v.baby_liked && BABY[v.baby_liked],
                      v.would_return && AGAIN[v.would_return],
                      v.spent != null && `R$ ${v.spent.toFixed(2).replace('.', ',')}`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </div>
                <RatingPill value={v.rating} className="self-start" />
              </div>
              {(v.notes || isAdmin) && (
                <div className="flex items-end justify-between gap-2">
                  <p className="text-[15px] leading-snug text-text-soft">{v.notes}</p>
                  {isAdmin && (
                    <button
                      type="button"
                      aria-label={`Apagar visita de ${formatDate(v.visited_on)}`}
                      className="-mr-2.5 -mb-2.5 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      onClick={async () => {
                        if (!confirm('Apagar esta visita?')) return
                        await backend.deleteVisit(v.id)
                        await refresh()
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      </section>
      </div>

      {isAdmin && (
        <StickyAction>
          <Button asChild size="lg" className="w-full">
            <Link to={`/lugar/${place.id}/visita`}>
              <Plus size={18} aria-hidden="true" /> Registrar visita
            </Link>
          </Button>
        </StickyAction>
      )}
    </Screen>
  )
}
