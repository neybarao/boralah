import type { ComponentProps } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Select nativo: no celular abre o seletor do sistema, que é o mais rápido de usar. */
export function NativeSelect({ className, ...props }: ComponentProps<'select'>) {
  return (
    <span className="relative block">
      <select
        data-slot="select"
        className={cn(
          'h-13 w-full appearance-none rounded-lg border-[1.5px] border-input bg-background pr-10 pl-3.5 text-base font-medium text-foreground transition-colors outline-none focus-visible:border-ring',
          className,
        )}
        {...props}
      />
      <ChevronDown
        size={18}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-muted-foreground"
      />
    </span>
  )
}
