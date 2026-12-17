import { useEffect, useState } from 'preact/hooks'
import { ENGINE_BYTES, engineLoaded, loadEngine } from '../lib/engine'

export const mo = (bytes: number) => `${(bytes / 1_000_000).toFixed(1).replace('.', ',')} Mo`

/** Le moteur est-il déjà dans le cache de l'appareil ? */
export function useEngineCached() {
  const [cached, setCached] = useState<boolean | null>(engineLoaded() ? true : null)
  useEffect(() => {
    if (cached || !('caches' in window)) return
    caches
      .match('/engine/stockfish-19-lite-single.wasm')
      .then((hit) => setCached(!!hit))
      .catch(() => setCached(false))
  }, [])
  return cached
}

/** Charge le moteur en affichant la progression ; appelle onReady une fois prêt. */
export function useEngineLoader() {
  const [state, setState] = useState<{ status: 'idle' | 'loading' | 'ready' | 'error'; loaded: number; total: number; error?: string }>({
    status: engineLoaded() ? 'ready' : 'idle',
    loaded: 0,
    total: ENGINE_BYTES,
  })
  async function start() {
    setState((s) => ({ ...s, status: 'loading', error: undefined }))
    try {
      await loadEngine((loaded, total) => setState((s) => ({ ...s, loaded, total })))
      setState((s) => ({ ...s, status: 'ready' }))
      return true
    } catch (e) {
      setState((s) => ({ ...s, status: 'error', error: (e as Error).message }))
      return false
    }
  }
  return { ...state, start }
}

export function EngineProgress({ loaded, total }: { loaded: number; total: number }) {
  const pct = Math.round((100 * loaded) / (total || 1))
  return (
    <div class="engine-progress" role="status" aria-live="polite">
      <div class="bar">
        <span style={{ width: `${pct}%` }} />
      </div>
      <p>
        Téléchargement de Stockfish : {mo(loaded)} / {mo(total)} ({pct} %)
      </p>
    </div>
  )
}
