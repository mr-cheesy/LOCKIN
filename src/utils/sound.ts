export type AmbientSoundType = 'off' | 'rain' | 'pink' | 'drone'

class FocusAudioEngine {
  private ctx: AudioContext | null = null
  private activeNodes: AudioNode[] = []
  private masterGain: GainNode | null = null
  private currentSound: AmbientSoundType = 'off'

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext
    if (!AudioCtx) return null
    if (!this.ctx) {
      this.ctx = new AudioCtx()
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  /** Plays a gentle, minimalist two-note harmonic chime on session completion. */
  playCompletionChime() {
    try {
      const ctx = this.getContext()
      if (!ctx) return
      const now = ctx.currentTime
      const notes = [523.25, 659.25, 783.99] // C5, E5, G5 soft triad

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, now + idx * 0.14)

        gain.gain.setValueAtTime(0.0001, now + idx * 0.14)
        gain.gain.exponentialRampToValueAtTime(0.09, now + idx * 0.14 + 0.04)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.9)

        osc.connect(gain)
        gain.connect(ctx.destination)

        osc.start(now + idx * 0.14)
        osc.stop(now + idx * 0.14 + 0.95)
      })
    } catch {
      // Ignore Web Audio errors when autoplay is blocked
    }
  }

  stopAmbient() {
    if (this.masterGain && this.ctx) {
      try {
        const now = this.ctx.currentTime
        this.masterGain.gain.cancelScheduledValues(now)
        this.masterGain.gain.setTargetAtTime(0.0001, now, 0.08)
      } catch {
        // Ignore teardown errors
      }
    }
    const nodesToClean = this.activeNodes
    this.activeNodes = []
    this.masterGain = null
    this.currentSound = 'off'

    window.setTimeout(() => {
      for (const node of nodesToClean) {
        try {
          if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
            ;(node as OscillatorNode).stop()
          }
          node.disconnect()
        } catch {
          // Already stopped
        }
      }
    }, 250)
  }

  setAmbientSound(type: AmbientSoundType, volume = 0.25) {
    if (type === this.currentSound) {
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(volume * 0.35, this.ctx.currentTime, 0.1)
      }
      return
    }

    this.stopAmbient()
    if (type === 'off') return

    try {
      const ctx = this.getContext()
      if (!ctx) return

      const master = ctx.createGain()
      master.gain.setValueAtTime(0.0001, ctx.currentTime)
      master.gain.exponentialRampToValueAtTime(
        Math.max(0.005, volume * 0.35),
        ctx.currentTime + 0.5,
      )
      master.connect(ctx.destination)
      this.masterGain = master
      this.currentSound = type

      if (type === 'rain' || type === 'pink') {
        const bufferSize = ctx.sampleRate * 3
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
        const data = buffer.getChannelData(0)

        let lastOut = 0
        let b0 = 0
        let b1 = 0
        let b2 = 0
        let b3 = 0
        let b4 = 0
        let b5 = 0
        let b6 = 0

        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1
          if (type === 'rain') {
            lastOut = (lastOut + 0.02 * white) / 1.02
            data[i] = lastOut * 3.2
          } else {
            b0 = 0.99886 * b0 + white * 0.0555179
            b1 = 0.99332 * b1 + white * 0.0750759
            b2 = 0.969 * b2 + white * 0.153852
            b3 = 0.8665 * b3 + white * 0.3104856
            b4 = 0.55 * b4 + white * 0.5329522
            b5 = -0.7616 * b5 - white * 0.016898
            data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06
            b6 = white * 0.115926
          }
        }

        const noise = ctx.createBufferSource()
        noise.buffer = buffer
        noise.loop = true

        const filter = ctx.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.setValueAtTime(type === 'rain' ? 620 : 1100, ctx.currentTime)

        noise.connect(filter)
        filter.connect(master)
        noise.start()
        this.activeNodes.push(noise, filter, master)
      } else if (type === 'drone') {
        const freqs = [110, 164.81, 220]
        const filter = ctx.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.setValueAtTime(340, ctx.currentTime)
        filter.connect(master)

        for (const freq of freqs) {
          const osc = ctx.createOscillator()
          const oscGain = ctx.createGain()
          osc.type = 'sine'
          osc.frequency.setValueAtTime(freq, ctx.currentTime)
          oscGain.gain.setValueAtTime(0.14, ctx.currentTime)
          osc.connect(oscGain)
          oscGain.connect(filter)
          osc.start()
          this.activeNodes.push(osc, oscGain)
        }
        this.activeNodes.push(filter, master)
      }
    } catch {
      this.currentSound = 'off'
    }
  }
}

export const focusAudio = new FocusAudioEngine()
