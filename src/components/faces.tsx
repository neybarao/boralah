import type { BabyLiked } from '@/lib/types'

const SKIN: Record<BabyLiked, string> = { amou: '#ffc93c', mais_ou_menos: '#ffd98a', nao_curtiu: '#f7b39a' }

/** Carinha de bebê para a reação ao espaço kids */
export function BabyFace({ mood, className }: { mood: BabyLiked; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <circle cx="8" cy="35" r="6" fill={SKIN[mood]} />
      <circle cx="56" cy="35" r="6" fill={SKIN[mood]} />
      <circle cx="32" cy="34" r="25" fill={SKIN[mood]} />
      <path d="M30 10c-2-6 7-8 7-3 0 4-5 4-5 1" fill="none" stroke="#7a4a1e" strokeWidth="2.6" strokeLinecap="round" />
      <g fill="none" stroke="#4a2a12" strokeWidth="3.2" strokeLinecap="round">
        {mood === 'amou' && <path d="M18 32c1-5 7-5 8 0M38 32c1-5 7-5 8 0" />}
        {mood === 'mais_ou_menos' && <path d="M25 45h14" />}
        {mood === 'nao_curtiu' && <path d="M17 27l8 3M47 27l-8 3M25 48c3-5 11-5 14 0" />}
      </g>
      {mood !== 'amou' && (
        <g fill="#4a2a12">
          <circle cx="22" cy="33" r="2.8" />
          <circle cx="42" cy="33" r="2.8" />
        </g>
      )}
      {mood === 'amou' && (
        <>
          <path d="M22 40h20c0 13-20 13-20 0Z" fill="#8c2a1a" />
          <path d="M27 47c3-3 7-3 10 0-3 3-7 3-10 0Z" fill="#ff8a7a" />
        </>
      )}
      <circle cx="15" cy="41" r="3.6" fill="#f0705a" opacity=".5" />
      <circle cx="49" cy="41" r="3.6" fill="#f0705a" opacity=".5" />
    </svg>
  )
}
