import { useEffect, useRef } from 'preact/hooks'
import { frSan } from '../lib/chess'
import type { Verdict } from '../lib/analysis'

const MARK: Partial<Record<Verdict, string>> = { blunder: '??', mistake: '?', inaccuracy: '?!', best: '★' }

interface Props {
  sans: string[]
  current?: number // indice du demi-coup affiché (-1 : position initiale)
  verdicts?: (Verdict | undefined)[]
  onSelect?: (ply: number) => void
}

export function MoveList({ sans, current = sans.length - 1, verdicts, onSelect }: Props) {
  const ref = useRef<HTMLOListElement>(null)
  useEffect(() => {
    ref.current?.querySelector('.cur')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }, [current, sans.length])
  if (sans.length === 0) return <p class="muted small moves-empty">Aucun coup joué.</p>
  const rows = []
  for (let i = 0; i < sans.length; i += 2) rows.push(i)
  const cell = (ply: number) => {
    if (ply >= sans.length) return <span class="mv empty" />
    const v = verdicts?.[ply]
    const cls = `mv${ply === current ? ' cur' : ''}${v ? ` v-${v}` : ''}`
    const content = (
      <>
        {frSan(sans[ply])}
        {v && MARK[v] && <sup>{MARK[v]}</sup>}
      </>
    )
    return onSelect ? (
      <button type="button" class={cls} onClick={() => onSelect(ply)} aria-current={ply === current ? 'step' : undefined}>
        {content}
      </button>
    ) : (
      <span class={cls}>{content}</span>
    )
  }
  return (
    <ol class="moves" ref={ref} aria-label="Coups joués">
      {rows.map((i) => (
        <li key={i}>
          <span class="num">{i / 2 + 1}.</span>
          {cell(i)}
          {cell(i + 1)}
        </li>
      ))}
    </ol>
  )
}
