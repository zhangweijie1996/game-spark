import { drawDisciple, glow, smooth } from './cultivators.js'
import { identity } from './lineage.js'

// Project the illustrated backdrops and the stage onto the same 16:9 space.
// Values are anchored to the chest or casting hand in each painting.
const targets = [
  [635, 208],
  [743, 166],
  [660, 193],
  [700, 162],
  [672, 210],
  [702, 203],
  [722, 182],
  [696, 191],
  [705, 162],
  [686, 200],
]
const ranks = [
  [292, 424, 1.73],
  [169, 451, 1.86],
  [77, 412, 1.53],
]
const lake = '#6af6ff',
  sun = '#ffb936',
  orchid = '#da9cff',
  jade = '#76ffc8'
const circle = Math.PI * 2
const from = (time, start, duration) => smooth((time - start) / duration)

function seal(c, x, y, size, spin, tint, width = 1) {
  c.save()
  c.translate(x, y)
  c.scale(width, 1)
  c.rotate(spin)
  c.strokeStyle = tint
  c.lineWidth = 2.4
  c.beginPath()
  c.arc(0, 0, size, 0, circle)
  c.moveTo(size * 0.8, 0)
  c.arc(0, 0, size * 0.8, 0, circle)
  c.stroke()
  c.beginPath()
  for (let i = 0; i < 24; i++) {
    c.rotate(circle / 24)
    c.moveTo(0, size * 0.82)
    c.lineTo(0, size * (i % 3 ? 0.95 : 1.08))
    if (i % 3 === 0) {
      c.moveTo(0, -size * 0.76)
      c.lineTo(size * 0.76, 0)
    }
  }
  c.stroke()
  c.restore()
}

// The tail follows the same curved path as the lead. A quadratic bend
// separates the outer blades as they converge on the same point.
function bolt(c, x0, y0, x1, y1, bend, u, tint, blade = true) {
  if (u <= 0 || u >= 1.4) return
  const x = (t) => x0 + (x1 - x0) * t
  const y = (t) => y0 + (y1 - y0) * t + 4 * bend * t * (1 - t)
  const a = Math.max(0, u - 0.4),
    b = Math.min(1, u)
  c.save()
  c.globalAlpha *= Math.min(1, (1.4 - u) * 2.5)
  c.lineCap = 'round'
  const g = c.createLinearGradient(x(a), y(a), x(b), y(b))
  g.addColorStop(0, tint + '00')
  g.addColorStop(0.75, tint)
  g.addColorStop(1, '#ffffff')
  c.strokeStyle = g
  c.beginPath()
  for (let i = 0; i <= 12; i++) {
    const t = a + ((b - a) * i) / 12
    c.lineTo(x(t), y(t))
  }
  c.lineWidth = blade ? 13 : 28
  c.globalAlpha *= 0.47
  c.stroke()
  c.globalAlpha /= 0.47
  c.lineWidth = blade ? 3 : 7
  c.stroke()
  const angle = Math.atan2(y1 - y0 + 4 * bend * (1 - 2 * b), x1 - x0)
  c.translate(x(b), y(b))
  c.rotate(angle)
  glow(c, 0, 0, blade ? 23 : 56, tint)
  if (blade) {
    c.fillStyle = '#fffee4'
    c.beginPath()
    c.moveTo(-47, 0)
    c.lineTo(-36, -5)
    c.lineTo(30, 0)
    c.lineTo(-36, 5)
    c.fill()
    c.fillStyle = '#ffc968'
    c.fillRect(-46, -11, 3, 22)
    c.fillRect(-62, -2, 16, 4)
  }
  c.restore()
}

function burst(c, x, y, t, tint, scale = 1) {
  if (t < 0 || t > 0.58) return
  const u = t / 0.58
  const spread = 1 - (1 - u) ** 3
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  c.globalAlpha *= 1 - u
  glow(c, 0, 0, 129 * (1 - u) + 4, tint)
  c.strokeStyle = tint
  c.lineWidth = 4 * (1 - u)
  c.beginPath()
  c.arc(0, 0, 122 * spread, 0, circle)
  c.stroke()
  for (let i = 0; i < 30; i++) {
    const a = 2.4 * i
    const r = (63 + ((i * 43) % 123)) * spread
    const len = r * (0.28 + 0.48 * (1 - u))
    c.beginPath()
    c.strokeStyle = i % 2 ? '#fffae6' : tint
    c.lineWidth = 1 + (i % 5)
    c.moveTo(Math.cos(a) * (r - len), Math.sin(a) * (r - len) + u * u * 68)
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r + u * u * 68)
    c.stroke()
  }
  c.restore()
}

function formation(c, party, t, won) {
  const charge = from(t, 0.18, 0.38) - from(t, 1.04, 0.4)
  const ward = from(t, 1.21, 0.45) - from(t, 2.01, 0.35)
  const jump = Math.max(0, Math.min(1, (t - 2.25) / 1.31))
  const arch = 4 * jump * (1 - jump)
  const join = from(t, 3.4, 0.46) - from(t, 4.27, 0.4)
  const stagger = from(t, 1.82, 0.09) - from(t, 1.94, 0.39) + (won ? 0 : from(t, 4.07, 0.14))
  for (const i of [2, 0, 1]) {
    const [left, ground, size] = ranks[i]
    const advance = i === 0 ? charge * 177 : i === 1 ? arch * 140 : 0
    const lift = i === 0 ? 28 * Math.sin(charge * Math.PI) : i === 1 ? arch * 190 : 0
    const x = left + advance - 28 * stagger
    const y = ground - lift
    if (lift > 2) {
      c.fillStyle = '#07192655'
      c.beginPath()
      c.ellipse(x, ground, 32 - lift * 0.09, 5, 0, 0, circle)
      c.fill()
    }
    if (join > 0 || (i === 2 && ward > 0)) {
      c.save()
      c.translate(x, ground)
      c.scale(1, 0.24)
      c.globalAlpha = 0.85 * Math.max(join, ward)
      seal(c, 0, 0, 69, t * 3, i === 2 ? jade : lake)
      c.restore()
    }
    c.save()
    c.translate(x, y)
    c.scale(size, size)
    const first = i === 0 ? (t - 0.14) / 1.16 : i === 1 ? (t - 2.32) / 1.23 : 0
    const swing = first > 0 && first < 1 ? first : Math.max(0, Math.min(1, (t - 3.47 - i * 0.044) / 0.96))
    drawDisciple(c, party[i], t + i, { swing, guard: stagger, cast: i === 2 ? ward : 0, airborne: lift > 3 })
    c.restore()
  }
  if (ward > 0) {
    c.save()
    c.globalAlpha = ward * 0.82
    const aura = c.createRadialGradient(357, 323, 2, 357, 323, 115)
    aura.addColorStop(0, '#ecffe455')
    aura.addColorStop(0.8, '#1ce7be77')
    aura.addColorStop(1, '#bfffe2')
    c.fillStyle = aura
    c.beginPath()
    c.ellipse(357, 323, 43, 112, 0, 0, circle)
    c.fill()
    c.strokeStyle = '#d2ffec'
    c.stroke()
    seal(c, 357, 323, 115, -t * 2, jade, 0.42)
    c.restore()
  }
}

// One clock drives captions, the two spirit bars, choreography and hit sounds.
// It only reads the verdict. Skipping or closing never awards anything twice.
const beats = [0, 1.1, 1.7, 2.28, 3.5, 4.22]
const impacts = [0.86, 1.84, 3.11, 4.18]
const duration = 4.98
export function stageDuel(root, ids, result, captions, onHit, onFinish) {
  const party = ids.map((id) => identity(id).portrait)
  const [x, y] =
    result.place === undefined
      ? targets[result.stage]
      : [
          [707, 177],
          [726, 159],
          [710, 155],
          [576, 186],
          [670, 207],
          [730, 155],
        ][result.place]
  const c = root.querySelector('canvas').getContext('2d')
  const art = root.querySelector('.encounter-art')
  const label = root.querySelector('.move-name')
  const ally = root.querySelector('.allies .hp')
  const enemy = root.querySelector('.foe .hp')
  const won = result.won
  const counter =
    result.place === undefined
      ? [sun, jade, lake, '#ff5532', orchid, lake, sun, lake, orchid, sun][result.stage]
      : ['#ff94bd', lake, '#ff5532', jade, lake, sun][result.place]
  let active = -1
  function paint(t) {
    c.clearRect(0, 0, 960, 540)
    formation(c, party, t, won)
    // The spirit's eyes flare just before it strikes.
    const charge = from(t, 1.08, 0.45) - from(t, 1.56, 0.37)
    if (charge > 0) {
      c.save()
      c.globalCompositeOperation = 'lighter'
      c.globalAlpha = charge * 0.8
      if (result.stage === 0) {
        glow(c, 642, 183, 30, jade)
        glow(c, 587, 200, 18, jade)
        glow(c, 417, 252, 58, sun)
      } else {
        glow(c, x, y, 92, counter)
        seal(c, x, y, 80, 4 * t, counter)
      }
      c.restore()
    }
    for (let i = 0; i < 38; i++) {
      c.fillStyle = i % 2 ? '#fff5bcaa' : '#a4ffffac'
      c.fillRect(
        (i * 39 + Math.sin(t + i) * 12 + 960) % 960,
        510 - ((i * 79 + t * (42 + (i % 7))) % 515),
        2 + (i % 3),
        2 + (i % 3)
      )
    }
    bolt(c, 525, 325, x, y, -25, (t - 0.57) / 0.29, lake, false)
    burst(c, x, y, t - 0.86, lake)
    for (let i = -1; i <= 1; i++) {
      bolt(
        c,
        result.stage === 0 ? 435 : x,
        result.stage === 0 ? 250 : y,
        363,
        323 + i * 49,
        i * 41,
        (t - 1.42) / 0.42,
        counter,
        false
      )
    }
    burst(c, 361, 313, t - 1.84, jade, 1.21)
    for (let i = -2; i <= 2; i++) {
      const start = 2.64 + 0.05 * Math.abs(i)
      bolt(c, 329, 180, x, y - 14, 55 * i, (t - start) / 0.47, lake)
    }
    burst(c, x, y - 15, t - 3.11, sun, 1.26)
    const channel = from(t, 3.41, 0.4) - from(t, 3.84, 0.4)
    if (channel > 0) {
      c.save()
      c.globalAlpha = channel
      seal(c, 365, 276, 104, t * 3, lake, 0.5)
      glow(c, 365, 276, 93, lake)
      c.restore()
    }
    const finish = (t - 3.77) / 0.41
    if (won) {
      for (let i = 0; i < 3; i++) {
        const [px, py] = ranks[i]
        bolt(c, px + 34, py - 68, x, y, (i - 1) * 100, finish, [sun, lake, jade][i], false)
      }
    } else {
      bolt(c, x, y, 220, 383, -103, finish, counter, false)
    }
    burst(c, won ? x : 220, won ? y : 383, t - 4.18, won ? sun : counter, 1.64)

    let shake = 0
    for (const when of impacts) {
      const dt = t - when
      const f = from(dt, 0, 0.19)
      if (dt > 0 && dt < 0.23) shake += Math.sin(dt * 108) * 0.68 * (1 - f)
    }
    art.style.translate = `${shake}% ${-shake * 0.43}%`
    ally.style.transform = `scaleX(${1 - 0.35 * from(t, 1.84, 0.17) - (won ? 0.17 : 0.65) * from(t, 4.18, 0.26)})`
    enemy.style.transform = `scaleX(${1 - 0.31 * from(t, 0.86, 0.18) - 0.31 * from(t, 3.11, 0.22) - (won ? 0.38 : 0.15) * from(t, 4.18, 0.26)})`
    const index = beats.findLastIndex((when) => when <= t)
    if (index !== active) {
      active = index
      const portrait = [party[0], null, party[2], party[1], null, null][index]
      label.classList.toggle('solo', portrait !== null)
      if (portrait !== null) {
        label.style.setProperty('--face-position', `${(portrait % 3) * 50}% ${Math.floor(portrait / 3) * 50}%`)
      }
      label.textContent = captions[index]
      label.classList.toggle('red', index === 1 || (index === 5 && !won))
    }
  }
  if (!onFinish) {
    paint(duration)
    return
  }
  let last = performance.now(),
    elapsed = 0,
    rate = 1,
    handle
  function frame(ms) {
    const dt = Math.max(0, ms - last)
    last = ms
    const next = elapsed + (rate * dt) / 1000
    if (next >= duration) {
      onFinish()
      return
    }
    for (const when of impacts) {
      if (elapsed < when && when <= next && next - when < 0.21) onHit(when === 1.84 || (when === 4.18 && !won))
    }
    elapsed = next
    paint(elapsed)
    handle = requestAnimationFrame(frame)
  }
  paint(0)
  handle = requestAnimationFrame(frame)
  return {
    speedUp() {
      rate = 3
    },
    stop() {
      cancelAnimationFrame(handle)
    },
  }
}
