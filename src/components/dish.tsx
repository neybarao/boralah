import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Pratos ilustrados, um por tipo de comida, vistos de cima. São a "foto" de quem
 * ainda não tem foto e aparecem também nos filtros, no sorteio e nas telas vazias.
 * Tudo desenhado em 120x120, com a luz vindo de cima à esquerda.
 */

type Kind = 'Regional' | 'Lanches' | 'Pizza' | 'Japonesa' | 'Italiana' | 'Carnes' | 'Outro' | 'Vazio'

const polar = (r: number, deg: number, cx = 60, cy = 60) => {
  const a = (deg * Math.PI) / 180
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const
}

function Plate({ rim = '#ffffff', well = '#f3ece4', edge = '#dfd4c8' }) {
  return (
    <>
      <circle cx="60" cy="60" r="52" fill={edge} />
      <circle cx="59" cy="59" r="51" fill={rim} />
      <circle cx="60" cy="60" r="38" fill={edge} />
      <circle cx="60.8" cy="60.8" r="37.2" fill={well} />
    </>
  )
}

function Basil({ x, y, r = 0, s = 1 }: { x: number; y: number; r?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <path d="M0 0C-7-3-9-11 0-17 9-11 7-3 0 0Z" fill="#3f9142" />
      <path d="M0 0C7-3 9-11 0-17Z" fill="#2f7436" />
    </g>
  )
}

/** Sobá: caldo, macarrão, tiras de omelete, carne e cebolinha */
function Soba() {
  return (
    <>
      <circle cx="60" cy="60" r="52" fill="#173f5f" />
      <circle cx="59" cy="59" r="50.5" fill="#24577d" />
      <circle cx="60" cy="60" r="43" fill="#173f5f" />
      <circle cx="60.6" cy="61" r="41.5" fill="#b9682a" />
      <circle cx="60.6" cy="61" r="37" fill="#cc7c36" />
      <g fill="none" stroke="#f8dc9c" strokeWidth="3.6" strokeLinecap="round">
        <path d="M30 52c10-14 30-20 48-10s16 30 2 40" />
        <path d="M34 60c8-14 26-17 40-9s13 23 2 31" />
        <path d="M31 69c4 14 20 23 38 19" />
        <path d="M39 67c6 10 16 14 28 12" />
        <path d="M44 38c10-5 24-4 34 4" />
      </g>
      <g fill="none" stroke="#e3b765" strokeWidth="1.4" strokeLinecap="round">
        <path d="M32 56c9-14 27-19 44-10s15 26 3 36" />
        <path d="M35 68c5 12 19 19 34 16" />
      </g>
      <g transform="rotate(-24 78 50)">
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={65 + i * 6.4} y={38 + (i % 2) * 2.5} width="5" height="25" rx="2.2" fill={i % 2 ? '#ffc93c' : '#ffd968'} />
        ))}
      </g>
      <g>
        <path d="M34 72c6-8 20-7 24 0 3 7-5 14-14 13-8 0-14-7-10-13Z" fill="#7a3420" />
        <path d="M36 71c6-6 17-5 20 0 2 5-5 10-12 9-7 0-11-5-8-9Z" fill="#a04e30" />
        <path d="M40 72c4-3 9-3 13-1" stroke="#c8764f" strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>
      {[[52, 48], [59, 55], [66, 70], [72, 78], [60, 39], [48, 58], [80, 71], [64, 62]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2.7" fill="none" stroke={i % 2 ? '#6fbf4b' : '#4a9c38'} strokeWidth="2" />
      ))}
    </>
  )
}

/** Hambúrguer visto de cima, com batatas */
function Burger() {
  return (
    <>
      <Plate />
      <g>
        {[[84, 26, 18], [91, 34, 34], [77, 22, -4], [95, 45, 52], [87, 40, 24], [97, 56, 74]].map(([x, y, r], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
            <rect x="-3.4" y="-15" width="6.8" height="31" rx="1.8" fill="#e89f1c" />
            <rect x="-3.4" y="-15" width="4.4" height="31" rx="1.8" fill="#ffc94d" />
          </g>
        ))}
      </g>
      <path
        d="M52 31c6-4 12 1 17 2s9 7 11 12 7 9 5 15-2 12-7 16-9 9-16 9-12 4-18 1-12-5-14-11-7-10-5-17 1-12 6-17 14-7 21-10Z"
        fill="#58a83e"
      />
      <circle cx="54" cy="61" r="27.5" fill="#d8402a" />
      <circle cx="54" cy="60" r="26.5" fill="#b96a22" />
      <circle cx="53" cy="58.6" r="25" fill="#dc8f39" />
      <path d="M33 53c3-10 12-16 22-15" stroke="#f3b767" strokeWidth="5" strokeLinecap="round" fill="none" />
      {[[50, 47, 20], [60, 50, -30], [44, 58, 60], [56, 60, 10], [66, 60, 45], [48, 69, -20], [60, 71, 30], [39, 66, 0], [68, 70, -50]].map(
        ([x, y, r], i) => (
          <ellipse key={i} cx={x} cy={y} rx="2.6" ry="1.5" transform={`rotate(${r} ${x} ${y})`} fill="#fff0cf" />
        ),
      )}
    </>
  )
}

function Pizza() {
  return (
    <>
      <circle cx="60" cy="60" r="52" fill="#a85d1e" />
      <circle cx="59" cy="59" r="50.5" fill="#e0983f" />
      <circle cx="59.6" cy="59.6" r="43" fill="#cf3f22" />
      <path
        d="M59 19c12-1 22 5 30 13s11 19 9 31-9 22-19 29-22 9-33 5-21-12-25-24-2-24 5-34 20-19 33-20Z"
        fill="#ffcf5c"
      />
      <path d="M34 40c8-12 22-16 34-13" stroke="#ffe39a" strokeWidth="6" strokeLinecap="round" fill="none" />
      {[[45, 41], [73, 38], [83, 61], [66, 82], [38, 70], [58, 60]].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="8" fill="#a82a1c" />
          <circle cx={x - 0.7} cy={y - 0.9} r="6.9" fill="#d84a30" />
          <circle cx={x - 2.4} cy={y - 2.6} r="1.4" fill="#f08a6c" />
        </g>
      ))}
      <Basil x={61} y={48} r={38} s={0.75} />
      <Basil x={50} y={86} r={-60} s={0.75} />
      <Basil x={90} y={51} r={-20} s={0.7} />
      <g stroke="#b5711f" strokeWidth="1.5" strokeLinecap="round" opacity=".75">
        {[15, 60, 105, 150].map((a) => {
          const [x1, y1] = polar(48, a)
          const [x2, y2] = polar(48, a + 180)
          return <line key={a} x1={x1} y1={y1} x2={x2} y2={y2} />
        })}
      </g>
    </>
  )
}

function Maki({ x, y, fill }: { x: number; y: number; fill: string }) {
  return (
    <g>
      <circle cx={x + 1} cy={y + 1.6} r="11.4" fill="#0b1f1c" opacity=".35" />
      <circle cx={x} cy={y} r="11" fill="#1d3a33" />
      <circle cx={x} cy={y} r="9" fill="#fffaf2" />
      <circle cx={x} cy={y} r="4.6" fill={fill} />
      <circle cx={x - 1.3} cy={y - 1.4} r="1.5" fill="#fff" opacity=".55" />
    </g>
  )
}

function Nigiri({ x, y, r, base, line }: { x: number; y: number; r: number; base: string; line: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <rect x="-15.5" y="-7" width="32" height="17" rx="8" fill="#e6dccf" />
      <rect x="-16" y="-8.5" width="32" height="16" rx="8" fill="#fffaf2" />
      <path d="M-17-3c4-8 28-9 34-2 2 5-1 9-6 9-9-2-14 1-23 1-5 0-7-4-5-8Z" fill={base} />
      <g stroke={line} strokeWidth="1.7" strokeLinecap="round" fill="none">
        <path d="M-9-7l-3 10M-2-8.5l-3 12M5-8.5l-3 11M12-6.5l-3 9" />
      </g>
    </g>
  )
}

function Sushi() {
  return (
    <>
      <circle cx="60" cy="60" r="52" fill="#122c3b" />
      <circle cx="59" cy="59" r="50.5" fill="#1f4457" />
      <circle cx="60" cy="60" r="42" fill="#193a4b" />
      <Nigiri x={47} y={38} r={-14} base="#ff8a5c" line="#ffc3a4" />
      <Nigiri x={56} y={57} r={-14} base="#e4473a" line="#f58d7c" />
      <Maki x={82} y={42} fill="#ff8a5c" />
      <Maki x={36} y={71} fill="#7cc04c" />
      <Maki x={58} y={81} fill="#ff8a5c" />
      <g>
        <circle cx="81" cy="73" r="8" fill="#6fb03e" />
        <circle cx="79.5" cy="71.5" r="6" fill="#93cc5a" />
      </g>
      <g strokeLinecap="round">
        <path d="M22 103 108 78" stroke="#7d3b1c" strokeWidth="4.2" />
        <path d="M26 110 111 88" stroke="#7d3b1c" strokeWidth="4.2" />
        <path d="M22 102 108 77" stroke="#c8733a" strokeWidth="2" />
        <path d="M26 109 111 87" stroke="#c8733a" strokeWidth="2" />
      </g>
    </>
  )
}

function Pasta() {
  return (
    <>
      <Plate />
      <circle cx="61" cy="62" r="31" fill="#d9a23a" />
      <g fill="none" strokeLinecap="round">
        <g stroke="#ffd877" strokeWidth="4.6">
          <circle cx="60" cy="60" r="28" />
          <path d="M37 50c12-16 38-14 44 6s-16 32-32 24" />
          <path d="M38 68c-2-18 18-28 32-18s10 28-6 32" />
          <path d="M46 82c16 6 34-4 38-20" />
        </g>
        <g stroke="#eeb648" strokeWidth="1.5">
          <circle cx="60" cy="60" r="24.5" />
          <path d="M35 55c10-18 40-20 49 1" />
          <path d="M40 78c12 12 36 8 44-10" />
        </g>
      </g>
      <path d="M45 56c-1-10 11-14 18-11s16 4 15 13-4 9-7 14-13 6-19 2-6-10-7-18Z" fill="#b92d1b" />
      <path d="M47 55c0-8 10-11 16-8s13 4 12 11-4 7-7 11-10 4-15 1-5-8-6-15Z" fill="#dd4a2e" />
      {[[54, 54], [68, 57], [58, 67]].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="7" fill="#6d2f1b" />
          <circle cx={x - 0.8} cy={y - 1} r="5.8" fill="#94492c" />
          <circle cx={x - 2.4} cy={y - 2.7} r="1.5" fill="#c47a55" />
        </g>
      ))}
      <Basil x={64} y={52} r={24} s={0.85} />
      <Basil x={62} y={52} r={-42} s={0.75} />
    </>
  )
}

function Steak() {
  return (
    <>
      <circle cx="60" cy="60" r="52" fill="#6f3f1e" />
      <circle cx="59" cy="59" r="50.5" fill="#b87842" />
      <g fill="none" stroke="#a2652f" strokeWidth="1.6" strokeLinecap="round">
        <path d="M18 44c26 6 58-6 84 0M12 60c30 5 62-4 96 1M17 78c28 5 58-5 85-1M30 95c20 3 42-3 60-1M32 24c18 3 38-3 56 1" />
      </g>
      <path d="M31 50c6-18 34-24 48-13 13 9 12 25 1 33-9 6-15 3-23 10s-21 6-26-5-3-16 0-25Z" fill="#3c160f" />
      <path d="M31 47c6-18 34-23 47-13 13 9 12 24 1 32-9 6-15 3-23 10s-20 6-25-5-3-15 0-24Z" fill="#f0cfae" />
      <path d="M35 49c6-15 30-19 41-11 10 8 9 19 0 25-8 5-15 3-22 9s-15 4-19-4-3-12 0-19Z" fill="#8a3524" />
      <g stroke="#51190f" strokeWidth="3.4" strokeLinecap="round">
        <path d="M44 42 40 66M55 37l-6 33M66 36l-5 28M76 41l-4 20" />
      </g>
      <g transform="translate(83 82) rotate(12)">
        <circle r="11.5" fill="#4d9134" />
        <circle r="9.7" fill="#eaf3c0" />
        <circle r="8.2" fill="#a9d052" />
        <g stroke="#eaf3c0" strokeWidth="1.3">
          {[0, 45, 90, 135].map((a) => (
            <path key={a} d="M-8.2 0H8.2" transform={`rotate(${a})`} />
          ))}
        </g>
      </g>
      <g transform="translate(36 95) rotate(-30)" stroke="#3b7d3d" strokeWidth="2.4" strokeLinecap="round">
        <path d="M0 0h32" stroke="#6b5a2a" strokeWidth="1.8" />
        {[4, 9, 14, 19, 24, 29].map((x) => (
          <path key={x} d={`M${x} 0l4-6M${x} 0l4 6`} />
        ))}
      </g>
    </>
  )
}

/** Salada colorida: serve para qualquer lugar fora das categorias */
function Salad() {
  return (
    <>
      <Plate />
      {Array.from({ length: 10 }, (_, i) => {
        const [x, y] = polar(12, i * 36)
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${i * 36 + 90})`}>
            <path d="M0 6C-12 0-13-13 0-22 13-13 12 0 0 6Z" fill={i % 2 ? '#5fae45' : '#83c757'} />
            <path d="M0 4V-16" stroke="#dff0b8" strokeWidth="1.2" strokeLinecap="round" />
          </g>
        )
      })}
      {[[46, 50], [74, 52], [62, 76]].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="8.5" fill="#b92d1b" />
          <circle cx={x - 0.5} cy={y - 0.8} r="7.4" fill="#ec5a3c" />
          <path d={`M${x - 4} ${y - 1}h8M${x} ${y - 5}v8`} stroke="#ffb59c" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      ))}
      <circle cx="60" cy="59" r="9" fill="#fffaf2" />
      <circle cx="59.5" cy="58.5" r="5" fill="#ffc02e" />
      {[[48, 68], [78, 66], [60, 42]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="4.5" fill="none" stroke="#a767b5" strokeWidth="2" />
      ))}
    </>
  )
}

/** Prato vazio com farelos, para as telas sem resultado */
function EmptyPlate() {
  return (
    <>
      <Plate rim="#ffd35c" well="#fff6e2" edge="#e3a92f" />
      {[[52, 66, 2.4], [61, 72, 1.7], [70, 64, 2.8], [58, 58, 1.4], [66, 54, 1.9]].map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="#d59a4e" />
      ))}
      <path d="M43 49c3-6 9-9 15-10" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
    </>
  )
}

const ART: Record<Kind, () => ReactNode> = {
  Regional: Soba,
  Lanches: Burger,
  Pizza,
  Japonesa: Sushi,
  Italiana: Pasta,
  Carnes: Steak,
  Outro: Salad,
  Vazio: EmptyPlate,
}

const kindOf = (category: string): Kind => (category in ART ? (category as Kind) : 'Outro')

/** Cor de fundo da categoria; os tokens --dish-* mudam no tema escuro */
export const dishField = (category: string) => `var(--dish-${kindOf(category).toLowerCase()})`

/** Só o prato, com a sombra dele sobre a mesa */
export function Dish({ category, className, turn = 0 }: { category: string; className?: string; turn?: number }) {
  const Art = ART[kindOf(category)]
  return (
    <svg viewBox="0 0 128 132" aria-hidden="true" className={cn('shrink-0 overflow-visible', className)}>
      <circle cx="68" cy="73" r="53" fill="#1f0d05" opacity=".2" />
      <g transform={`translate(4 4) rotate(${turn} 60 60)`}>
        <Art />
      </g>
    </svg>
  )
}

/** Prato sobre a cor da categoria, ocupando o espaço de uma foto */
export function DishCover({ category, seed = 0, className }: { category: string; seed?: number; className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('relative flex shrink-0 items-center justify-center overflow-hidden', className)}
      style={{ background: dishField(category) }}
    >
      {/* Dois círculos grandes de luz, como toalha de mesa, para o fundo não ficar chapado */}
      <span className="absolute -top-1/3 -left-1/4 aspect-square w-4/5 rounded-full bg-white/12" />
      <span className="absolute -right-1/4 -bottom-1/2 aspect-square w-4/5 rounded-full bg-black/7" />
      <div data-dish className="relative flex h-[82%] items-center justify-center">
        <Dish category={category} turn={(seed % 8) * 14 - 49} className="h-full w-auto" />
      </div>
    </div>
  )
}
