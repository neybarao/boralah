import { Clock, Dices, LogIn, Moon, Plus, Search, Star, Sun, Utensils } from 'lucide-react'
import { useLayoutEffect, useMemo, useRef } from 'react'
import type React from 'react'
import { Link } from 'react-router'
import { BottomNav, Screen } from '@/components/layout'
import { PullToRefresh } from '@/components/pull-to-refresh'
import { BUILD_TIME, checkForUpdate } from '@/lib/sw-update'
import { Dish, dishField } from '@/components/dish'
import { AnimatedNumber } from '@/components/animated-number'
import { ScreenDiag } from '@/components/screen-diag'
import { PlaceCard } from '@/components/place-row'
import { PlaceThumb } from '@/components/place-thumb'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { isDemo } from '@/lib/supabase'
import { morphPending, playMorph, rememberMorph } from '@/lib/morph'
import { Flip, gsap, reducedMotion } from '@/lib/motion'
import { useStore } from '@/lib/store'
import { useTheme } from '@/lib/theme'
import { CATEGORIES } from '@/lib/types'
import { applyFilters, cn, daysSince, DEFAULT_FILTERS, timeAgo } from '@/lib/utils'

const STALE_DAYS = 45

/** Categoria como prato: o escolhido ganha a cor de fundo e dá uma giradinha */
function CategoryTile({ category, active, onClick }: { category: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className="group flex w-19 shrink-0 cursor-pointer flex-col items-center gap-1.5 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span
        className={cn(
          'flex size-19 items-center justify-center rounded-3xl transition-[background-color,box-shadow] duration-300 ease-out',
          active && 'shadow-[inset_0_0_0_3px_var(--foreground)]',
        )}
        style={{ background: category === 'Todos' ? 'var(--primary)' : dishField(category) }}
      >
        <span
          className={cn(
            'flex transition-transform duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)]',
            active ? 'scale-108 rotate-[24deg]' : 'group-active:rotate-[12deg]',
          )}
        >
          {category === 'Todos' ? (
            <Utensils size={30} strokeWidth={2.2} aria-hidden="true" className="-rotate-[24deg] text-primary-foreground" />
          ) : (
            <Dish category={category} className="size-15" />
          )}
        </span>
      </span>
      <span className={cn('text-[13px]', active ? 'font-extrabold' : 'font-semibold text-muted-foreground')}>{category}</span>
    </button>
  )
}

export default function Home() {
  const { places, loading, error, isAdmin, filters, setFilters, refresh } = useStore()
  const { theme, toggle } = useTheme()
  const list = useMemo(() => applyFilters(places, filters), [places, filters])
  const stale = useMemo(
    () =>
      places
        .filter((p) => p.last_visit && daysSince(p.last_visit) >= STALE_DAYS && p.kids_space)
        .sort((a, b) => a.last_visit!.localeCompare(b.last_visit!)),
    [places],
  )
  const listRef = useRef<HTMLDivElement>(null)
  const flipState = useRef<Flip.FlipState | null>(null)

  // Voltando da tela do lugar: a capa encolhe até o cartão de onde saiu
  useLayoutEffect(() => {
    // Um quadro depois, quando a rolagem da lista já voltou para o lugar
    const frame = requestAnimationFrame(() => {
      const id = morphPending()
      if (id) playMorph(id, document.querySelector<HTMLElement>(`[data-thumb="${CSS.escape(id)}"] > *`))
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  const searching = filters.query.trim() !== ''

  // Antes de trocar o filtro, guarda onde cada lugar estava
  const set = (patch: Partial<typeof filters>) => {
    if (listRef.current && !reducedMotion()) flipState.current = Flip.getState(listRef.current.children)
    setFilters({ ...filters, ...patch })
  }

  // Depois de trocar, os lugares que ficaram deslizam até a posição nova
  useLayoutEffect(() => {
    const state = flipState.current
    flipState.current = null
    if (!state || !listRef.current) return
    Flip.from(state, {
      targets: listRef.current.children,
      duration: 0.55,
      ease: 'power3.out',
      onEnter: (els) =>
        gsap.fromTo(els, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out', stagger: 0.03 }),
    })
  }, [list])

  return (
    <Screen className="pb-32">
      <PullToRefresh onRefresh={() => Promise.all([refresh(), checkForUpdate({ wait: true })])} />
      {isDemo && (
        <p className="bg-notice px-5 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-2 text-center text-xs font-semibold text-notice-foreground">
          Modo demonstração: dados fictícios
        </p>
      )}

      <header
        className={cn('flex items-center justify-between gap-3 px-5 pb-2', isDemo ? 'pt-5' : 'pt-[calc(1.25rem+env(safe-area-inset-top))]')}
      >
        <div className="flex flex-col gap-0.5">
          <span className="text-[15px] font-extrabold tracking-tight text-primary">BoraLah</span>
          <h1 className="text-[34px] leading-[1.02] font-extrabold tracking-[-0.035em]">
            Onde comer <span className="inline-block">hoje?</span>
          </h1>
          <span className="pt-1 text-sm font-medium text-muted-foreground">Só lugares com espaço kids</span>
        </div>
        <div className="flex items-center gap-2 self-start">
          <Button
            variant="muted"
            size="icon"
            onClick={toggle}
            aria-label={theme === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'}
          >
            {theme === 'dark' ? (
              <Sun key="sun" size={21} className="animate-pop" />
            ) : (
              <Moon key="moon" size={20} className="animate-pop" />
            )}
          </Button>
          {!isDemo && !isAdmin && (
            <Button asChild variant="muted" size="icon" aria-label="Entrar para editar">
              <Link to="/entrar">
                <LogIn size={20} />
              </Link>
            </Button>
          )}
          {isAdmin && (
            <Button asChild variant="muted" size="icon" aria-label="Cadastrar novo lugar">
              <Link to="/novo">
                <Plus size={22} />
              </Link>
            </Button>
          )}
        </div>
      </header>

      <div className="px-5 pt-2 pb-1">
        <label className="flex h-13 items-center gap-2.5 rounded-full border-[1.5px] border-transparent bg-muted px-4.5 transition-colors duration-200 focus-within:border-foreground">
          <Search size={20} aria-hidden="true" />
          <span className="sr-only">Buscar</span>
          <input
            type="search"
            value={filters.query}
            onChange={(e) => set({ query: e.target.value })}
            placeholder="Buscar lugar, comida ou bairro"
            className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
        </label>
      </div>

      {/* Buscando, o convite e a lembrança saem da frente e o resultado sobe */}
      <div className="collapsible" data-closed={searching} aria-hidden={searching} inert={searching}>
        <div className="min-h-0 overflow-hidden">
          <div className="px-5 pt-3">
            <div className="relative overflow-hidden rounded-[28px] bg-primary text-primary-foreground">
              <span aria-hidden="true" className="absolute -right-16 -bottom-24 size-72 rounded-full bg-white/10" />
              <Dish category="Pizza" className="animate-bob absolute -right-9 -bottom-8 size-43" />
              <Dish category="Regional" className="animate-sway absolute -top-9 -right-5 size-29 [animation-delay:-3s]" />
              <Dish category="Japonesa" className="animate-bob absolute right-26 -bottom-13 size-25 [animation-delay:-4.5s]" />
              <div className="relative flex min-h-54 flex-col items-start justify-between gap-5 p-5.5">
                <div className="flex w-[68%] flex-col gap-2">
                  <span className="text-[26px] leading-[1.05] font-extrabold tracking-[-0.03em]">
                    Sem ideia? <span className="block">A gente escolhe.</span>
                  </span>
                  <span className="text-sm leading-snug font-medium text-primary-soft-foreground">
                    {list.length === 1 ? 'Só' : 'São'}{' '}
                    <AnimatedNumber value={list.length} className="font-extrabold text-primary-foreground" />{' '}
                    {list.length === 1 ? 'lugar' : 'lugares'} no sorteio.
                  </span>
                </div>
                <Button asChild variant="inverse" className="group h-12 shadow-[0_8px_20px_-8px_rgb(60_10_0/0.6)]">
                  <Link to="/sortear">
                    <Dices
                      size={19}
                      aria-hidden="true"
                      className="transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:rotate-[200deg] group-active:rotate-[200deg]"
                    />{' '}
                    Decide pra mim
                  </Link>
                </Button>
              </div>
            </div>
          </div>

          {stale.length > 0 && (
            <section className="pt-7">
              <h2 className="px-5 text-xl font-extrabold tracking-tight">Faz tempo que não vamos</h2>
              <div className="no-scrollbar flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pt-3 pb-1">
                {stale.map((p, i) => (
                  <Link
                    key={p.id}
                    to={`/lugar/${p.id}`}
                    onClick={(e) => rememberMorph(p.id, e.currentTarget.firstElementChild as HTMLElement)}
                    style={{ '--i': i } as React.CSSProperties}
                    className="group animate-rise stagger relative flex w-56 shrink-0 snap-start flex-col gap-2 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <PlaceThumb place={p} className="h-34 w-56 rounded-2xl" />
                    <span className="truncate px-0.5 text-[15px] leading-tight font-bold">{p.name}</span>
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-background px-2.5 py-1.5 text-xs leading-none font-bold">
                      {timeAgo(p.last_visit!)}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      <div className="no-scrollbar flex gap-2.5 overflow-x-auto px-5 pt-6 pb-1">
        {['Todos', ...CATEGORIES].map((c) => (
          <CategoryTile key={c} category={c} active={filters.category === c} onClick={() => set({ category: c })} />
        ))}
      </div>

      <div className="no-scrollbar flex gap-2 overflow-x-auto px-5 pt-3 pb-1">
        {/* Com o convite recolhido, o sorteio continua a um toque */}
        {searching && (
          <Button asChild className="animate-pop shrink-0 px-4 text-sm">
            <Link to="/sortear">
              <Dices size={17} aria-hidden="true" /> Decide pra mim
            </Link>
          </Button>
        )}
        <Chip active={filters.open} onClick={() => set({ open: !filters.open })}>
          <Clock size={16} aria-hidden="true" /> Aberto agora
        </Chip>
        <Chip active={filters.never} onClick={() => set({ never: !filters.never })}>
          <Star size={16} aria-hidden="true" /> Nunca fomos
        </Chip>
        <Chip active={filters.cheap} onClick={() => set({ cheap: !filters.cheap })}>
          Até $$
        </Chip>
      </div>

      <section className="px-5 pt-5">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-extrabold tracking-tight">Todos os lugares</h2>
          <span className="text-[13px] font-semibold text-muted-foreground">
            {list.length === 1 ? '1 lugar' : `${list.length} lugares`}
          </span>
        </div>

        {loading && (
          <div aria-label="Carregando" className="mt-4 grid grid-cols-2 gap-x-3.5 gap-y-6">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex flex-col gap-2.5">
                <div className="animate-shimmer aspect-[1/1.05] rounded-2xl bg-muted" style={{ animationDelay: `${i * 120}ms` }} />
                <div className="animate-shimmer h-4 w-4/5 rounded-full bg-muted" />
                <div className="animate-shimmer h-3 w-1/2 rounded-full bg-muted" />
              </div>
            ))}
          </div>
        )}
        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-primary/10 p-4 text-sm font-semibold text-primary">
            Não deu pra carregar os lugares: {error}
          </p>
        )}

        {!loading && !error && list.length === 0 && (
          <div className="animate-rise flex flex-col items-center gap-1.5 px-4 py-8 text-center">
            <Dish category="Vazio" className="animate-sway mb-3 size-36" />
            <span className="text-lg font-extrabold tracking-tight">Nenhum lugar com esses filtros</span>
            <span className="text-sm leading-snug text-muted-foreground">Tente tirar um filtro ou cadastre um lugar novo.</span>
            <Button variant="outline" className="mt-3" onClick={() => setFilters(DEFAULT_FILTERS)}>
              Limpar filtros
            </Button>
          </div>
        )}

        <div ref={listRef} className="mt-4 grid grid-cols-2 gap-x-3.5 gap-y-6">
          {list.map((p, i) => (
            <div key={p.id} data-flip-id={p.id}>
              <PlaceCard place={p} index={i} />
            </div>
          ))}
        </div>
      </section>

      <p className="px-5 pt-8 text-center text-[11px] font-medium text-muted-foreground">
        Versão de{' '}
        {BUILD_TIME.toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
        <br />
        <ScreenDiag />
      </p>

      <BottomNav />
    </Screen>
  )
}
