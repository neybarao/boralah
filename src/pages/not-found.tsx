import { Link } from 'react-router'
import { Dish } from '@/components/dish'
import { Screen } from '@/components/layout'
import { Button } from '@/components/ui/button'
import { useStore } from '@/lib/store'

export default function NotFound({ message = 'Não achamos essa página.' }: { message?: string }) {
  const { loading } = useStore()
  if (loading)
    return (
      <Screen className="flex flex-col items-center justify-center gap-3 text-sm font-semibold text-muted-foreground">
        <Dish category="Vazio" className="animate-sway size-32" />
        Carregando…
      </Screen>
    )
  return (
    <Screen className="flex flex-col">
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 pb-16 text-center">
        <Dish category="Vazio" className="animate-sway mb-3 size-52" />
        <h1 className="text-[34px] leading-none font-extrabold tracking-[-0.035em]">Ops</h1>
        <p className="text-[15px] text-muted-foreground">{message}</p>
        <Button asChild className="mt-2">
          <Link to="/">Voltar ao início</Link>
        </Button>
      </div>
    </Screen>
  )
}
