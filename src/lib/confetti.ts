import { gsap, reducedMotion } from './motion'

const COLORS = ['var(--primary)', 'var(--star)', 'var(--kids)', 'var(--dish-japonesa)', 'var(--dish-outro)']

/** Chuva curta de confete a partir do centro de `box`. Some sozinha. */
export function confetti(box: HTMLElement | null, count = 26) {
  if (!box || reducedMotion()) return
  const layer = document.createElement('div')
  layer.setAttribute('aria-hidden', 'true')
  layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:5'
  box.append(layer)
  const { width, height } = box.getBoundingClientRect()
  const tl = gsap.timeline({ onComplete: () => layer.remove() })
  for (let i = 0; i < count; i++) {
    const bit = document.createElement('i')
    const size = gsap.utils.random(7, 13)
    const round = i % 3 === 0
    bit.style.cssText = `position:absolute;left:50%;top:45%;width:${size}px;height:${round ? size : size * 0.5}px;border-radius:${round ? '50%' : '2px'};background:${COLORS[i % COLORS.length]}`
    layer.append(bit)
    const angle = (i / count) * Math.PI * 2 + gsap.utils.random(-0.2, 0.2)
    const x = Math.cos(angle) * width * gsap.utils.random(0.4, 0.62)
    const y = Math.sin(angle) * height * gsap.utils.random(0.4, 0.66)
    // Sobe e abre rápido, depois cai devagar girando, como papel
    tl.fromTo(
      bit,
      { x: 0, y: 0, scale: 0.2, rotation: 0 },
      { x, y, scale: 1, rotation: gsap.utils.random(-200, 200), duration: 0.6, ease: 'power3.out' },
      0,
    ).to(
      bit,
      { y: y + gsap.utils.random(50, 120), rotation: '+=140', opacity: 0, duration: gsap.utils.random(0.9, 1.4), ease: 'sine.in' },
      0.45,
    )
  }
}
