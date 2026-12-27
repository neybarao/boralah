import { gsap, reducedMotion } from './motion'

/**
 * Continuidade entre a lista e a tela do lugar: a imagem tocada cresce até virar
 * a capa e, ao voltar, encolhe até o cartão de onde saiu.
 *
 * Quem sai chama rememberMorph() com o elemento; quem entra chama playMorph()
 * com o destino. No meio, uma cópia da imagem viaja por cima das duas telas.
 */
let pending: { id: string; from: DOMRect; radius: string; ghost: HTMLElement; at: number } | null = null

/** Memória curta: se a tela seguinte não vier logo, a cópia não vale mais */
const fresh = () => !!pending && performance.now() - pending.at < 1000
/** Id do lugar com uma imagem a caminho, se houver */
export const morphPending = () => (fresh() ? pending!.id : null)

export function rememberMorph(id: string, el: HTMLElement | null | undefined) {
  pending = null
  if (!el || reducedMotion()) return
  pending = {
    id,
    from: el.getBoundingClientRect(),
    radius: getComputedStyle(el).borderTopLeftRadius,
    ghost: el.cloneNode(true) as HTMLElement,
    at: performance.now(),
  }
}

/** Leva a cópia guardada até `to`. Devolve false se não havia nada a animar. */
export function playMorph(id: string, to: HTMLElement | null | undefined, offsetY = 0): boolean {
  const p = pending
  const ok = fresh()
  pending = null
  if (!p || !ok || p.id !== id || !to) return false
  const end = to.getBoundingClientRect()
  // Destino fora da tela: melhor só aparecer do que voar para longe
  if (end.bottom < 0 || end.top > window.innerHeight) return false

  const { ghost, from } = p
  ghost.removeAttribute('data-thumb')
  ghost.className = ghost.className.replace(/\banimate-\S+/g, '')
  Object.assign(ghost.style, {
    position: 'fixed',
    zIndex: '20',
    margin: '0',
    pointerEvents: 'none',
    transform: 'none',
    transition: 'none',
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    borderRadius: p.radius,
  })
  document.body.append(ghost)
  // O destino espera escondido, para a imagem não aparecer duas vezes
  to.style.visibility = 'hidden'
  const reveal = () => {
    to.style.visibility = ''
  }
  gsap
    .timeline({ onComplete: () => ghost.remove() })
    .to(ghost, {
      left: end.left,
      top: end.top + offsetY,
      width: end.width,
      height: end.height,
      borderRadius: getComputedStyle(to).borderTopLeftRadius,
      duration: 0.5,
      ease: 'power3.out',
    })
    .call(reveal)
    .to(ghost, { opacity: 0, duration: 0.16, ease: 'power1.out' })
  return true
}
