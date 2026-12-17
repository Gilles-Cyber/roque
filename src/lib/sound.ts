// Petits sons synthétisés (aucun fichier à télécharger).
import { getProgress } from './progress'

let ctx: AudioContext | null = null

function tone(freq: number, duration: number, type: OscillatorType = 'sine', gain = 0.08) {
  if (!getProgress().settings.sound) return
  try {
    ctx ??= new AudioContext()
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = type
    osc.frequency.value = freq
    g.gain.setValueAtTime(gain, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration)
    osc.connect(g).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + duration)
  } catch {
    /* audio indisponible : on reste silencieux */
  }
}

export const sound = {
  move: () => tone(420, 0.08, 'triangle', 0.12),
  capture: () => tone(260, 0.12, 'triangle', 0.16),
  good: () => {
    tone(660, 0.12)
    setTimeout(() => tone(880, 0.16), 90)
  },
  bad: () => tone(160, 0.25, 'sawtooth', 0.05),
}
