import { Star } from 'lucide-react'
import type React from 'react'
import { useRef } from 'react'
import { Link } from 'react-router'
import { Badge } from '@/components/ui/badge'
import type { PlaceWithStats } from '@/lib/types'
import { openStatus } from '@/lib/hours'
import { rememberMorph } from '@/lib/morph'
import { cn, formatRating, money } from '@/lib/utils'
import { PlaceThumb } from './place-thumb'

export function VisitBadge({ place }: { place: PlaceWithStats }) {
  if (place.visit_count === 0) return <Badge variant="new">Nunca fomos</Badge>
  return (
    <Badge>
      Nota {formatRating(place.avg_rating ?? 0)} · {place.visit_count} {place.visit_count === 1 ? 'visita' : 'visitas'}
    </Badge>
  )
}

/** "Aberto agora" ou "Fechado", com um ponto que pulsa quando está aberto */
export function OpenBadge({ place, long = false, className }: { place: PlaceWithStats; long?: boolean; className?: string }) {
  const s = openStatus(place.opening_hours)
  if (!s) return null
  return (
    <Badge variant={s.open ? 'kids' : 'neutral'} className={cn('gap-1.5', className)}>
      <span className="relative flex size-1.5" aria-hidden="true">
        {s.open && <span className="absolute inset-0 animate-ping rounded-full bg-current opacity-60" />}
        <span className="relative size-1.5 rounded-full bg-current" />
      </span>
      {long ? s.label : s.open ? 'Aberto' : 'Fechado'}
    </Badge>
  )
}

export function placeMeta(p: PlaceWithStats) {
  return [p.category, money(p.price_level), p.neighborhood].filter(Boolean).join(' · ')
}

/** Nota em destaque: quadradinho amarelo com estrela */
export function RatingPill({ value, className }: { value: number; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full bg-star px-2.5 py-1 text-[13px] leading-none font-extrabold text-star-ink tabular-nums',
        className,
      )}
    >
      <Star size={12} strokeWidth={0} fill="currentColor" aria-hidden="true" />
      <span className="sr-only">Nota </span>
      {formatRating(value)}
    </span>
  )
}

/** Cartão da lista: imagem grande com a situação e a nota por cima, nome e espaço kids embaixo */
export function PlaceCard({ place, index = 0 }: { place: PlaceWithStats; index?: number }) {
  const thumb = useRef<HTMLDivElement>(null)
  return (
    <Link
      to={`/lugar/${place.id}`}
      onClick={() => rememberMorph(place.id, thumb.current?.firstElementChild as HTMLElement)}
      style={{ '--i': index } as React.CSSProperties}
      className="group animate-rise stagger flex h-full flex-col gap-2.5 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
    >
      <div className="relative">
        <div ref={thumb} data-thumb={place.id}>
          <PlaceThumb place={place} className="aspect-[1/1.05] w-full rounded-2xl" />
        </div>
        <OpenBadge place={place} className="absolute top-2.5 left-2.5 bg-background" />
        {place.visit_count > 0 ? (
          <RatingPill value={place.avg_rating ?? 0} className="absolute right-2.5 bottom-2.5" />
        ) : (
          <span className="absolute right-2.5 bottom-2.5 rounded-full bg-foreground px-2.5 py-1.5 text-xs leading-none font-bold text-background">
            Nunca fomos
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-0.5 px-0.5">
        <span className="text-base leading-tight font-extrabold tracking-tight text-balance">{place.name}</span>
        <span className="truncate text-[13px] font-medium text-muted-foreground">
          {place.category} · {money(place.price_level)}
        </span>
        {place.kids_types[0] && (
          <span className="truncate text-[13px] font-bold text-kids">
            {place.kids_types[0]}
            {place.kids_types.length > 1 && ` +${place.kids_types.length - 1}`}
          </span>
        )}
      </div>
    </Link>
  )
}
