import { Star } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { BabyFace } from '@/components/faces'
import { BackButton, Screen, StickyAction, TopBar } from '@/components/layout'
import { PlaceThumb } from '@/components/place-thumb'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { backend } from '@/lib/data'
import { useStore } from '@/lib/store'
import type { BabyLiked, WouldReturn } from '@/lib/types'
import { cn, todayIso } from '@/lib/utils'
import NotFound from './not-found'

const BABY: [BabyLiked, string][] = [['amou', 'Amou'], ['mais_ou_menos', 'Mais ou menos'], ['nao_curtiu', 'Não curtiu']]
/** O que cada nota quer dizer, mostrado embaixo das estrelas */
const RATING_WORDS = ['Toque para dar a nota', 'Não valeu', 'Deu pro gasto', 'Legal', 'Muito bom', 'Virou favorito!']

const AGAIN: [WouldReturn, string][] = [['sim', 'Sim'], ['talvez', 'Talvez'], ['nao', 'Não']]

export default function VisitForm() {
  const { id } = useParams()
  const { getPlace, refresh } = useStore()
  const navigate = useNavigate()
  const place = getPlace(id)

  const [date, setDate] = useState(todayIso())
  const [rating, setRating] = useState(0)
  const [baby, setBaby] = useState<BabyLiked | null>(null)
  const [again, setAgain] = useState<WouldReturn | null>(null)
  const [spent, setSpent] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!place) return <NotFound />

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!rating) return setError('Dê uma nota de 1 a 5.')
    setSaving(true)
    setError(null)
    try {
      const value = spent.trim() ? Number(spent.replace(/[^\d,.]/g, '').replace(',', '.')) : null
      await backend.addVisit({
        place_id: place!.id,
        visited_on: date,
        rating,
        baby_liked: baby,
        would_return: again,
        spent: value != null && Number.isFinite(value) ? value : null,
        notes: notes.trim() || null,
      })
      await refresh()
      navigate(`/lugar/${place!.id}`, { replace: true, state: { back: true, toast: 'Visita salva' } })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não deu pra salvar')
      setSaving(false)
    }
  }

  return (
    <Screen className="pb-32">
      <TopBar
        title="Registrar visita"
        subtitle={place.name}
        back={<BackButton close />}
        end={<PlaceThumb place={place} eager className="animate-pop size-13 rounded-2xl" />}
      />
      <form id="visit" onSubmit={submit} className="flex flex-col gap-7 px-5 pt-4">
        <Label>
          Quando fomos
          <Input type="date" required value={date} max={todayIso()} onChange={(e) => setDate(e.target.value)} />
        </Label>

        <fieldset className="flex flex-col">
          <legend className="sr-only">Nota geral</legend>
          <div
            className={cn(
              'flex flex-col items-center gap-3 rounded-[28px] px-3 pt-5 pb-4 transition-colors duration-500',
              rating ? 'bg-star text-star-ink' : 'bg-muted',
            )}
          >
            <span
              key={rating}
              aria-live="polite"
              className={cn('animate-rise text-xl font-extrabold tracking-tight', !rating && 'text-muted-foreground')}
            >
              {RATING_WORDS[rating]}
            </span>
            <div className="flex w-full justify-center">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={n === 1 ? '1 estrela' : `${n} estrelas`}
                  aria-pressed={rating === n}
                  onClick={() => setRating(n)}
                  className="flex h-14 min-w-0 flex-1 cursor-pointer items-center justify-center rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Star
                    key={n <= rating ? `on-${rating}` : 'off'}
                    size={42}
                    strokeWidth={1.8}
                    style={{ animationDelay: `${(n - 1) * 45}ms` }}
                    className={cn(
                      n <= rating ? 'animate-pop fill-current' : rating ? 'opacity-40' : 'text-star-off',
                    )}
                  />
                </button>
              ))}
            </div>
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2.5 text-sm font-bold">O bebê curtiu o espaço kids?</legend>
          <div className="grid grid-cols-3 gap-2">
            {BABY.map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={baby === value}
                onClick={() => setBaby(baby === value ? null : value)}
                className={cn(
                  'flex cursor-pointer flex-col items-center gap-2 rounded-2xl px-1 pt-4 pb-3 text-[13px] transition-[background-color,color] duration-300 ease-out outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  baby === value ? 'bg-foreground font-extrabold text-background' : 'bg-muted font-semibold',
                )}
              >
                {/* A carinha escolhida balança; as outras ficam mais apagadas */}
                <BabyFace
                  key={baby === value ? 'on' : 'off'}
                  mood={value}
                  className={cn('size-15 transition-opacity duration-300', baby === value && 'animate-wiggle', baby && baby !== value && 'opacity-45')}
                />
                {label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2.5 text-sm font-bold">Voltaríamos?</legend>
          <div className="grid grid-cols-3 gap-2">
            {AGAIN.map(([value, label]) => (
              <Chip
                key={value}
                active={again === value}
                onClick={() => setAgain(again === value ? null : value)}
                className="h-12 justify-center"
              >
                {label}
              </Chip>
            ))}
          </div>
        </fieldset>

        <Label>
          <span>
            Quanto gastamos <span className="font-medium text-muted-foreground">(opcional)</span>
          </span>
          <Input inputMode="decimal" placeholder="R$ 0,00" value={spent} onChange={(e) => setSpent(e.target.value)} />
        </Label>

        <Label>
          Anotações
          <Textarea
            rows={4}
            placeholder="O que pedimos, o que valeu, dicas pra próxima vez"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </Label>

        {error && (
          <p role="alert" className="animate-rise rounded-lg bg-primary/10 p-3.5 text-sm font-semibold text-primary">
            {error}
          </p>
        )}
      </form>

      <StickyAction>
        <Button type="submit" form="visit" size="lg" className="w-full" disabled={saving}>
          {saving ? 'Salvando…' : 'Salvar visita'}
        </Button>
      </StickyAction>
    </Screen>
  )
}
