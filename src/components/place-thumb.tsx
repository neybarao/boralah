import type { Place } from '@/lib/types'
import { cn } from '@/lib/utils'
import { DishCover } from './dish'

function seedOf(id: string) {
  let h = 0
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h
}

/** Primeira foto do lugar ou, enquanto não tem foto, o prato ilustrado da categoria. */
export function PlaceThumb({ place, className, eager = false }: { place: Place; className?: string; eager?: boolean }) {
  const photo = place.photos[0]
  if (photo) {
    return (
      <img
        src={photo}
        alt=""
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        className={cn('shrink-0 bg-muted object-cover', className)}
      />
    )
  }
  return <DishCover category={place.category} seed={seedOf(place.id)} className={className} />
}
