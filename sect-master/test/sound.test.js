import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { newGame, readSave } from '../src/game.js'
import { GameAudio, cues } from '../src/sound.js'

const flush = () => new Promise((resolve) => setImmediate(resolve))
const clip = (id) => ({ id, duration: id === 'mountain' ? 64 : id === 'duel' ? 6.857 : 12 })

function player(decode = clip) {
  const starts = [],
    requests = [],
    events = []
  const connect = (target) => target
  const ctx = {
    state: 'running',
    currentTime: 0,
    destination: {},
    createGain() {
      const change = function (value) {
        this.value = value
      }
      return {
        connect,
        disconnect() {},
        gain: { value: 1, setValueAtTime: change, linearRampToValueAtTime: change, cancelScheduledValues() {} },
      }
    },
    createBufferSource() {
      return {
        connect,
        disconnect() {},
        start(at, offset, duration) {
          starts.push({ id: this.buffer.id, at, offset, duration, loop: this.loop })
        },
        stop(when) {
          this.stopAt = when ?? ctx.currentTime
          this.onended()
        },
      }
    },
    async resume() {
      this.state = 'running'
      this.onstatechange()
    },
  }
  const sound = new GameAudio(
    () => ctx,
    (_, id) => {
      requests.push(id)
      return decode(id)
    },
    (event) => events.push(event)
  )
  return { sound, ctx, starts, requests, events, settings: newGame() }
}

test('new games enable audio on input, old V1/V4 saves keep their mute preference', () => {
  const s = newGame(),
    load = (fields) => readSave(JSON.stringify({ ...s, ...fields }))
  assert.deepEqual([s.muted, s.music, s.volume], [false, true, 65])
  delete s.music
  delete s.volume
  for (const version of [1, 4])
    for (const muted of [true, false]) {
      const migrated = load({ version, muted })
      assert.deepEqual([migrated.version, migrated.muted, migrated.music, migrated.volume], [4, muted, true, 65])
    }
  const restored = load({ muted: true, music: false, volume: 24 })
  assert.deepEqual([restored.muted, restored.music, restored.volume], [true, false, 24])
  for (const bad of [
    { music: 0 },
    { volume: 0 },
    { volume: null },
    { volume: 101 },
    { volume: 1.5 },
    { muted: 'yes' },
  ])
    assert.throws(() => load(bad))
})

test('first interaction unlocks one background loop and only the most recent pending cue', async () => {
  const { sound, starts, requests, settings } = player()
  sound.scene('journey')
  sound.activate({ ...settings, muted: true }, 'tap')
  assert.equal(sound.context, undefined)
  assert.deepEqual(requests, [])
  sound.activate(settings, 'tap')
  sound.activate(settings, 'bell')
  await flush()
  assert.deepEqual(requests, ['effects', 'mountain'])
  assert.deepEqual(
    starts.map((s) => [s.id, s.offset]),
    [
      ['effects', 3],
      ['mountain', 0],
    ]
  )
  assert.equal(starts[1].loop, true)
  assert.equal(sound.output.gain.value, 0.65)
  assert.equal(sound.status, 'on')
  sound.activate({ ...settings, volume: 26 }, 'page')
  assert.equal(sound.output.gain.value, 0.26)
  assert.equal(starts.at(-1).offset, 1.5)
  assert.equal(starts.length, 3)
})

test('muting while a download is in flight cancels deferred effects and playback', async () => {
  const { sound, starts, settings, requests } = player()
  sound.activate(settings, 'tap')
  settings.muted = true
  sound.activate(settings)
  await flush()
  assert.equal(sound.status, 'muted')
  assert.deepEqual(starts, [])
  sound.visibility(true, settings)
  sound.visibility(false, settings)
  sound.scene('battle')
  assert.deepEqual(requests, ['effects', 'mountain'])
  settings.muted = false
  settings.music = false
  sound.activate(settings, 'bell')
  assert.deepEqual(
    starts.map((s) => s.offset),
    [3]
  )
  assert.equal(sound.background, null)
})

test('a duel starts once and the mountain theme resumes where it left off, including after tab changes', async () => {
  const { sound, ctx, settings, requests, starts } = player()
  sound.activate(settings)
  await flush()
  sound.scene('journey')
  await flush()
  assert.deepEqual(requests, ['effects', 'mountain', 'duel'])
  ctx.currentTime = 76
  const mountain = sound.background.source
  sound.scene('battle')
  sound.scene('battle')
  assert.equal(mountain.stopAt, 76.25)
  assert.equal(sound.background.id, 'duel')
  ctx.currentTime = 81
  sound.scene('result')
  assert.deepEqual(
    starts.map((s) => [s.id, s.offset]),
    [
      ['mountain', 0],
      ['duel', 0],
      ['mountain', 12],
    ]
  )
  ctx.currentTime = 84
  sound.effect('coins')
  sound.visibility(true, settings)
  assert.equal(sound.voices.size, 0)
  assert.equal(sound.output.gain.value, 0)
  sound.effect('tap')
  ctx.currentTime = 188
  sound.visibility(false, settings)
  sound.visibility(false, settings)
  assert.equal(starts.length, 5)
  assert.equal(starts.at(-1).offset, 15)
  assert.equal(sound.status, 'on')
})

test('a delayed battle download cannot restart combat music after skipping', async () => {
  const duel = Promise.withResolvers()
  const { sound, settings, starts } = player((id) => (id === 'duel' ? duel.promise : clip(id)))
  sound.activate(settings)
  await flush()
  sound.scene('battle')
  sound.scene('result')
  duel.resolve(clip('duel'))
  await flush()
  assert.deepEqual(
    starts.map((s) => s.id),
    ['mountain', 'mountain']
  )
  assert.equal(sound.status, 'on')
})

test('effects only mode avoids both music downloads and the volume control affects all voices', async () => {
  const { sound, settings, requests, starts } = player()
  settings.music = false
  sound.activate(settings, 'tap')
  await flush()
  sound.scene('journey')
  sound.scene('battle')
  assert.deepEqual(requests, ['effects'])
  Object.keys(cues).forEach((key) => sound.effect(key))
  assert.equal(starts.length, 9)
  settings.music = true
  sound.activate(settings)
  await flush()
  assert.equal(sound.background.id, 'duel')
  settings.music = false
  sound.activate(settings)
  assert.equal(sound.background, null)
  sound.activate({ ...settings, muted: true })
  assert.equal(sound.voices.size, 0)
  assert.equal(sound.output.gain.value, 0)
})

test('an explicit retry fetches only failed audio, leaving actions and other samples available', async () => {
  let fail = true
  const { sound, requests, settings, starts } = player((id) => {
    if (id === 'mountain' && fail) throw new Error('offline')
    return clip(id)
  })
  sound.activate(settings, 'page')
  await flush()
  assert.equal(sound.status, 'failed')
  sound.activate(settings, 'forge')
  sound.scene('settings')
  assert.deepEqual(requests, ['effects', 'mountain'])
  assert.deepEqual(
    starts.map((s) => s.offset),
    [1.5, 4.5]
  )
  fail = false
  sound.activate(settings, 'bell', true)
  await flush()
  assert.deepEqual(requests, ['effects', 'mountain', 'mountain'])
  assert.equal(sound.status, 'on')
  assert.equal(sound.background.id, 'mountain')
})

test('a stalled request may recover, but a late result cannot replace a successful retry', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const slow = Promise.withResolvers()
  let retried = false
  const { sound, settings, starts } = player((id) => (id === 'mountain' && !retried ? slow.promise : clip(id)))
  sound.activate(settings, 'tap')
  await flush()
  assert.equal(sound.status, 'loading')
  t.mock.timers.tick(20000)
  assert.equal(sound.status, 'failed')
  retried = true
  sound.activate(settings, 'bell', true)
  await flush()
  assert.equal(sound.status, 'on')
  slow.resolve(clip('obsolete'))
  await flush()
  assert.equal(sound.buffers.get('mountain').id, 'mountain')
  assert.equal(starts.filter((s) => s.loop).length, 1)
})

test('a denied or interrupted AudioContext can recover from the next gesture', async () => {
  const { sound, ctx, settings, starts } = player()
  ctx.state = 'suspended'
  const resume = ctx.resume
  ctx.resume = async () => {
    throw new Error('gesture required')
  }
  sound.activate(settings, 'tap')
  await flush()
  assert.equal(sound.status, 'blocked')
  assert.equal(starts.length, 0)
  ctx.resume = resume
  sound.activate(settings, 'bell', true)
  await flush()
  assert.equal(sound.status, 'on')
  assert.equal(starts.filter((s) => s.id === 'effects').length, 1)
  ctx.state = 'interrupted'
  ctx.onstatechange()
  assert.equal(sound.status, 'blocked')
  sound.activate(settings, 'tap')
  await flush()
  assert.equal(sound.status, 'on')
  assert.equal(starts.filter((s) => s.id === 'mountain').length, 1)
  for (const open of [
    null,
    () => {
      throw new Error('unavailable')
    },
  ]) {
    const silent = new GameAudio(open, null, () => {})
    silent.activate(settings, 'tap')
    assert.equal(silent.status, open ? 'blocked' : 'unsupported')
  }
})

test('shipped FLAC files contain the full loop, combat phrase and eight non-overlapping slots', () => {
  const duration = (name) => {
    const file = readFileSync(new URL(`../assets/${name}.flac`, import.meta.url))
    assert.equal(file.toString('ascii', 0, 4), 'fLaC')
    assert.equal(file[4] & 127, 0)
    // FLAC STREAMINFO: upper 20 bits of sample rate, lower 36 bits of sample count.
    const rate = file.readUIntBE(18, 3) >>> 4,
      frames = file.readUIntBE(21, 5) % 2 ** 36
    assert.equal(rate, 24000)
    return frames / rate
  }
  assert.equal(duration('lotus-pond'), 64)
  assert.ok(Math.abs(duration('dragon-dance') - 6.857) < 0.01)
  assert.equal(duration('sect-sounds'), 12)
  assert.deepEqual(
    Object.values(cues).map((c) => c[0]),
    [0, 1, 2, 3, 4, 5, 6, 7]
  )
  for (const [, length, level] of Object.values(cues))
    assert.ok(length > 0 && length <= 1.5 && level > 0 && level <= 1)
})
