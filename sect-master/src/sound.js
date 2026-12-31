// Eight CC0 samples, padded to 1.5 seconds each. See assets/AUDIO.md.
export const cues = {
  tap: [0, 0.3, 0.34],
  page: [1, 0.8, 0.74],
  bell: [2, 1.49, 0.7],
  forge: [3, 0.4, 0.64],
  slash: [4, 0.62, 0.46],
  hit: [5, 0.26, 0.55],
  coins: [6, 0.88, 0.57],
  glass: [7, 0.22, 0.4],
}

// Keep playback out of the simulation clock. A slow request, an interrupted
// context or a closed dialog must never block or replay a game action.
export class GameAudio {
  constructor(open, decode, changed) {
    this.open = open
    this.decode = decode
    this.changed = changed
    this.buffers = new Map()
    this.loading = new Map()
    this.failed = new Set()
    this.voices = new Set()
    this.route = ''
    this.hidden = false
    this.status = 'idle'
    this.muted = true
  }

  report(state) {
    if (state === this.status) return
    this.status = state
    this.changed(state)
  }

  get running() {
    return !this.hidden && !this.muted && this.context?.state === 'running'
  }

  // Run creation and resume directly inside the input event, before any I/O.
  activate(settings, cue, retry = false) {
    this.muted = settings.muted
    this.volume = settings.volume / 100
    this.music = settings.music
    if (this.muted || this.hidden) {
      this.silence()
      return
    }
    if (!this.open) return this.report('unsupported')
    try {
      if (!this.context || this.context.state === 'closed') {
        const context = this.open()
        const output = context.createGain()
        output.connect(context.destination)
        this.output = output
        this.context = context
        context.onstatechange = () => {
          if (this.context !== context || this.muted || this.hidden) return
          if (context.state === 'closed') {
            this.background = null
            this.voices.clear()
          }
          if (this.running) this.refresh()
          else this.report('blocked')
        }
      }
      const ctx = this.context
      this.output.gain.value = this.volume
      if (cue) this.queued = { cue, at: performance.now() }
      if (!this.running) {
        this.report('loading')
        const blocked = () => {
          if (this.context === ctx && !this.muted && !this.hidden && !this.running) this.report('blocked')
        }
        clearTimeout(this.retryTimer)
        this.retryTimer = setTimeout(blocked, 2000)
        ctx.resume().then(() => this.refresh(), blocked)
      }
      this.prepare('effects', retry)
      if (this.music) this.prepare(this.track, retry)
      this.refresh()
    } catch {
      this.report('blocked')
    }
  }

  // Keep an unusually slow download alive, but allow an explicit retry.
  // A stale response must not displace a newer successful request.
  async prepare(id, retry = false) {
    if (this.buffers.has(id)) return
    if (this.failed.has(id)) {
      if (!retry) return
      this.failed.delete(id)
    } else if (this.loading.has(id)) return
    const pending = setTimeout(() => {
      if (this.loading.get(id) === pending) {
        this.failed.add(id)
        this.refresh()
      }
    }, 20000)
    this.loading.set(id, pending)
    try {
      const buffer = await this.decode(this.context, id)
      if (this.loading.get(id) === pending) {
        this.buffers.set(id, buffer)
        this.failed.delete(id)
      }
    } catch {
      if (this.loading.get(id) === pending) this.failed.add(id)
    } finally {
      clearTimeout(pending)
      if (this.loading.get(id) === pending) {
        this.loading.delete(id)
        this.refresh()
      }
    }
  }

  get track() {
    return this.route === 'battle' ? 'duel' : 'mountain'
  }

  scene(route) {
    this.route = route
    if (this.muted || this.hidden || !this.context || !this.music) return
    this.prepare(this.track)
    if (route === 'journey' || route === 'world') this.prepare('duel')
    this.refresh()
  }

  refresh() {
    if (!this.running) return
    clearTimeout(this.retryTimer)
    const effects = this.buffers.get('effects')
    const track = this.music ? this.track : null
    if (this.background && this.background.id !== track) this.fade()
    if (track && this.buffers.has(track) && !this.background) this.playTrack(track)
    if (this.queued && effects) {
      const { cue, at } = this.queued
      this.queued = null
      if (performance.now() - at < 3000) this.effect(cue)
    }
    if (this.failed.has('effects') || this.failed.has(track)) this.report('failed')
    else this.report(effects && (!track || this.background) ? 'on' : 'loading')
  }

  voice(buffer) {
    const source = this.context.createBufferSource()
    const gain = this.context.createGain()
    source.buffer = buffer
    source.connect(gain).connect(this.output)
    source.onended = () => {
      this.voices.delete(source)
      source.disconnect()
      gain.disconnect()
    }
    this.voices.add(source)
    return { source, gain: gain.gain }
  }

  effect(cue) {
    const clip = this.buffers.get('effects')
    if (!this.running || !clip) return
    const [index, duration, level] = cues[cue]
    const { source, gain } = this.voice(clip)
    gain.value = level
    source.start(this.context.currentTime, index * 1.5, duration)
  }

  playTrack(id) {
    const { source, gain } = this.voice(this.buffers.get(id))
    const now = this.context.currentTime
    gain.setValueAtTime(0, now)
    gain.linearRampToValueAtTime(id === 'duel' ? 0.43 : 0.48, now + 0.32)
    source.loop = true
    const offset = id === 'mountain' ? (this.position ?? 0) : 0
    source.start(now, offset)
    this.background = { source, gain, id, start: now - offset }
  }

  fade() {
    const { source, gain, id, start } = this.background
    const now = this.context.currentTime
    if (id === 'mountain') this.position = (now - start) % source.buffer.duration
    gain.cancelScheduledValues(now)
    gain.setValueAtTime(gain.value, now)
    gain.linearRampToValueAtTime(0, now + 0.24)
    source.stop(now + 0.25)
    this.background = null
  }

  silence() {
    clearTimeout(this.retryTimer)
    this.queued = null
    if (this.output) this.output.gain.value = 0
    if (this.background?.id === 'mountain') {
      this.position = (this.context.currentTime - this.background.start) % this.background.source.buffer.duration
    }
    for (const source of this.voices) source.stop()
    this.voices.clear()
    this.background = null
    this.report(this.muted ? 'muted' : 'idle')
  }

  visibility(hidden, settings) {
    if (this.hidden === hidden) return
    this.hidden = hidden
    if (hidden) this.silence()
    else if (this.context && !settings.muted) this.activate(settings)
  }
}
