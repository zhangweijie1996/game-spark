import { identity } from './lineage.js'
import { drawDisciple, smooth, glow } from './cultivators.js'

// Paths in the painting's native coordinate space. A walk is purely visual.
const paths = {
  train: [
    [730, 472],
    [835, 486],
    [926, 462],
    [860, 445],
    [786, 470],
    [881, 493],
    [754, 458],
  ],
  farm: [
    [238, 641],
    [290, 604],
    [380, 614],
    [433, 654],
    [365, 693],
    [302, 648],
  ],
  patrol: [
    [1060, 498],
    [1115, 470],
    [1163, 467],
    [1205, 442],
    [1245, 438],
    [1295, 393],
  ],
  trade: [
    [1238, 692],
    [1295, 735],
    [1353, 770],
    [1409, 823],
    [1463, 851],
  ],
}

const width = 1672,
  height = 941
const fullCircle = Math.PI * 2
const lamps = [
  [1370, 315, 19],
  [685, 228, 9],
  [1083, 229, 9],
  [1103, 646, 10],
  [1414, 618, 11],
]
const petalColors = ['#ffbcce', '#fff79c', '#ff9a3f', '#fff']
const leaf = new Path2D('M -3 4 Q -6 0 -5 -3 L -1 -1 1 -6 3 0 6 -1 Q 4 6 -3 4')
const petal = new Path2D('M -4 0 C -4 -3 -1 -4 4 0 Q 1 5 -3 3 L -2 1Z')
// Glints accelerate down the painted falls and dissolve into spray.
const falls = [
  [82, 171, 24, 142],
  [59, 349, 39, 129],
  [574, 733, 45, 107],
  [756, 605, 28, 97],
  [829, 605, 55, 168],
  [1448, 450, 40, 144],
  [1561, 552, 37, 89],
]
function cascades(c, time) {
  c.save()
  c.lineCap = 'round'
  c.strokeStyle = '#efffff'
  for (const [x, y, w, h] of falls) {
    for (let i = 0; i < 10; i++) {
      const t = (time * (0.53 + i * 0.052) + i * 0.272 + x * 0.032) % 1
      const dx = w * 0.82 * Math.sin(i * 10 + x)
      const drop = t * (0.32 + 0.68 * t)
      const length = h * (0.025 + 0.13 * drop)
      const px = x + dx - 7 * t,
        py = y + h * drop
      c.globalAlpha = Math.sin(t * Math.PI) * 0.58
      c.lineWidth = 1 + (i % 4) * 0.45
      c.beginPath()
      c.moveTo(px, py)
      c.quadraticCurveTo(px - 2, py + length * 0.5, px - 1, py + length)
      c.stroke()
    }
  }
  c.restore()
}

function weather(c, specks, time, season) {
  for (const [x, y, r] of specks) {
    const phase = time * r
    const px = ((x + 19 * phase) % 1750) - 42 + 21 * Math.sin(phase + y)
    const py = ((y + 23 * phase) % 1020) - 40
    c.save()
    c.translate(px, py)
    c.rotate(y + phase * 1.4)
    c.globalAlpha = 0.68 + 0.3 * Math.sin(phase * 2 + x)
    if (season === 1) glow(c, 0, 0, 3 * r, petalColors[season])
    else if (season === 3) {
      c.fillStyle = '#fff'
      c.beginPath()
      c.arc(0, 0, r * 1.7, 0, fullCircle)
      c.fill()
    } else {
      c.scale(r * 0.77, r * (0.42 + 0.24 * Math.sin(x + phase)))
      c.fillStyle = petalColors[season]
      c.fill(season === 2 ? leaf : petal)
    }
    c.restore()
  }
  for (const [x, y, r] of lamps) {
    c.globalAlpha = 0.65 + Math.sin(x + time * 4) * 0.21
    glow(c, x, y, r * 1.8, '#ffd469')
  }
  c.globalAlpha = 1
}

// Distant cranes bank and glide in a loose V above the terraces.
function cranes(c, time) {
  const lead = ((time * 74 + 415) % 2830) - 220
  if (lead > 1940) return
  for (let i = 0; i < 5; i++) {
    const row = Math.ceil(i / 2)
    const x = lead - row * 68 - i * 5
    const y = 195 + 54 * Math.sin(x * 0.005) + row * (i % 2 ? 30 : -27) + 3 * Math.sin(3 * time + i)
    const wing = Math.sin(time * 4.1 - i * 0.63) * 0.55 - 0.12
    c.save()
    c.translate(x, y)
    c.rotate(0.21 * Math.cos(x * 0.005))
    c.scale(1 - i * 0.055, 1 - i * 0.055)
    c.fillStyle = '#fffcdd'
    c.strokeStyle = '#33434c'
    c.lineWidth = 1.5
    c.beginPath()
    c.moveTo(-20, 2)
    c.lineTo(0, 0)
    c.bezierCurveTo(8, 0, 9, -5, 14, -4)
    c.lineTo(20, -3)
    c.stroke()
    for (let side of [-1, 1]) {
      c.save()
      c.scale(1, side)
      c.beginPath()
      c.moveTo(5, 0)
      c.quadraticCurveTo(4, 12 + wing * 4 * side, -10, 21 + wing * 13 * side)
      c.quadraticCurveTo(-9, 13, -14, 10)
      c.lineTo(-6, 0)
      c.fill()
      c.stroke()
      c.restore()
    }
    c.fillStyle = '#fffbe6'
    c.beginPath()
    c.ellipse(-1, 0, 10, 3, -0.1, 0, fullCircle)
    c.fill()
    c.fillStyle = '#c64632'
    c.beginPath()
    c.arc(13, -4, 1.6, 0, fullCircle)
    c.fill()
    c.restore()
  }
}

const jobs = {
  train: { interval: 5.4, walk: 2.65, size: 0.9 },
  farm: { interval: 5.8, walk: 2.9, size: 0.8 },
  trade: { interval: 3.8, walk: 3.5, size: 0.79 },
  patrol: { interval: 3.5, walk: 3.15, size: 0.76 },
}
// Walk from station to station, slow to a stop, then perform the assigned task.
// Tie footfalls to distance so changing the route cannot change gait speed.
function station(w, t, still) {
  const { job, id } = w
  const { interval, walk, size } = jobs[job]
  const points = w.route
  const dt = t + id * 7.67 + 3.5
  const index = Math.floor(dt / interval) % (2 * (points.length - 1))
  const at = (i) => points[i >= points.length ? 2 * (points.length - 1) - i : i]
  const [x, y] = at(index),
    [u, v] = at(index + 1)
  const local = dt % interval
  const duration = Math.min(walk, 0.8 + Math.hypot(u - x, v - y) / 38)
  const elapsed = Math.min(1, local / duration)
  const pos = 0.55 * elapsed + 0.45 * smooth(elapsed)
  const progress = Math.max(0, (local - duration) / (interval - duration))
  w.x = x + (u - x) * pos
  w.y = y + (v - y) * pos
  w.scale = size * w.depth * (u > x ? 1 : -1)
  w.move = still ? 0 : smooth(elapsed * 9) * smooth((1 - elapsed) * 9)
  w.stride = (pos * Math.hypot(u - x, v - y) * Math.PI) / (17 * size)
  w.swing = job === 'train' ? (still ? 0.4 : progress) : 0
  w.kneel = job === 'farm' ? (still ? 0.85 : smooth(progress * 2.5) * smooth((1 - progress) * 2.6)) : 0
}

// Split a busy location into practice positions. Each worker can walk
// inside a short stretch of the terrain without walking through their neighbours.
function assignRoutes(roster) {
  const actors = roster.slice(0, 16).map(({ id, job }, order) => ({
    order,
    id,
    job,
    portrait: identity(id).portrait,
    route: paths[job],
    depth: 1,
  }))
  for (const job of Object.keys(paths)) {
    const group = actors.filter((w) => w.job === job)
    if (group.length < 2) continue
    const rows = Math.ceil(group.length / 4)
    const road = job === 'trade' || job === 'patrol'
    const path = paths[job]
    const [left, right, base, slope] = road
      ? [path[0][0], path.at(-1)[0], 0, 0]
      : job === 'farm'
        ? [220, 493, 658, 0.12]
        : [676, 984, 479, 0]
    group.forEach((w, i) => {
      const row = Math.floor(i / 4)
      const count = Math.min(4, group.length - row * 4)
      const gap = (right - left) / count
      const offset = row - (rows - 1) / 2
      const x = left + ((i % 4) + 0.5) * gap + offset * 13
      const stride = Math.min(37, gap * 0.18)
      const point = (at) => {
        if (!road) return [at, base + slope * (at - (left + right) / 2) + offset * 29 + (i % 2 ? 10 : -8)]
        const k = Math.max(
          0,
          path.findLastIndex((p) => p[0] <= at)
        )
        const [start, y] = path[k]
        const [end, v] = path[Math.min(k + 1, path.length - 1)]
        return [at, y + ((v - y) * (at - start)) / Math.max(1, end - start) + offset * 10]
      }
      w.depth = 1 - 0.09 * (rows - 1) + offset * 0.035
      w.route = [point(x - stride), point(x + stride)]
    })
  }
  return actors
}

export function animateMountain(canvas, state, onDisciple) {
  const c = canvas.getContext('2d')
  canvas.width = width
  canvas.height = height
  const specks = Array.from({ length: 103 }, () => [
    Math.random() * 1750,
    Math.random() * 1020,
    Math.random() * 1.6 + 0.43,
  ])
  let walkers = [],
    month = -1,
    still,
    last = 0,
    time = 0
  const underPointer = (event) => {
    const rect = canvas.getBoundingClientRect()
    const x = ((event.clientX - rect.left) * width) / rect.width
    const y = ((event.clientY - rect.top) * height) / rect.height
    return walkers.findLast((w) => Math.abs(w.x - x) < 26 && y > w.y - 65 && y < w.y + 7)
  }
  canvas.addEventListener('click', (e) => {
    const person = underPointer(e)
    if (person) onDisciple(person.id)
  })
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') canvas.style.cursor = underPointer(e) ? 'pointer' : ''
  })
  function paint(ms) {
    const s = state()
    const quiet = document.body.classList.contains('still')
    const changed =
      still !== quiet ||
      month !== s.month ||
      walkers.length !== Math.min(16, s.roster.length) ||
      walkers.some((w) => s.roster[w.order].id !== w.id || s.roster[w.order].job !== w.job)
    const paused = document.hidden || document.querySelector('dialog[open]') !== null
    if (changed || (!paused && !quiet && ms - last >= 30)) {
      const delta = Math.min(90, ms - last) / 1000
      last = ms
      still = quiet
      if (changed) {
        month = s.month
        walkers = assignRoutes(s.roster)
      }
      if (!still) time += delta
      c.clearRect(0, 0, width, height)
      weather(c, specks, time, Math.floor(month / 3) % 4)
      if (!still) {
        cascades(c, time)
        cranes(c, time)
      }
      for (const w of walkers) station(w, time, still)
      walkers.sort((a, b) => a.y - b.y)
      for (const w of walkers) {
        c.save()
        c.translate(w.x, w.y)
        c.scale(w.scale, Math.abs(w.scale))
        drawDisciple(c, w.portrait, time + w.id * 0.31, w)
        c.restore()
      }
    }
    if (quiet || paused) window.setTimeout(() => requestAnimationFrame(paint), 220)
    else requestAnimationFrame(paint)
  }
  requestAnimationFrame(paint)
}
