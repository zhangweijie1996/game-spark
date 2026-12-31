// Draw in the disciple's own pose space. Ground is y=0 and the figure faces +x.
// The same nine costumes are used on the mountain and by the trial formation.
const costumes = [
  ['#173161', '#2876b1', '#91d9ff'],
  ['#0b5e56', '#3bb58c', '#d2ffee'],
  ['#721f21', '#cb3924', '#ffad58'],
  ['#53468a', '#9874cb', '#e4d5ff'],
  ['#875734', '#dda65a', '#ffffdf'],
  ['#861331', '#ed4554', '#ffbba5'],
  ['#252b54', '#485997', '#b8d1ff'],
  ['#a84e1a', '#f2a524', '#fff29c'],
  ['#3e245f', '#7950aa', '#dfadff'],
]
const ink = '#152338',
  gold = '#ffdb83',
  skin = '#ffd4a0',
  white = '#fff8db'
const shapes = new Map()
function silk(c, path, fill, outline = ink, width = 1.3) {
  if (!shapes.has(path)) shapes.set(path, new Path2D(path))
  const shape = shapes.get(path)
  c.fillStyle = fill
  c.fill(shape)
  if (outline) {
    c.strokeStyle = outline
    c.lineWidth = width
    c.stroke(shape)
  }
}
function oval(c, x, y, rx, ry, tint) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  c.fillStyle = tint
  c.fill()
}
export function glow(c, x, y, r, tint) {
  const light = c.createRadialGradient(x, y, 0, x, y, r)
  light.addColorStop(0, '#ffffe7')
  light.addColorStop(0.24, tint)
  light.addColorStop(1, tint + '00')
  c.fillStyle = light
  c.fillRect(x - r, y - r, r * 2, r * 2)
}

// A beat of preparation, a faster cut and a longer follow-through.
export function smooth(x) {
  const u = Math.max(0, Math.min(1, x))
  return u * u * (3 - 2 * u)
}
function blade(c, angle, cut, edge) {
  c.save()
  c.rotate(angle)
  if (cut > 0 && cut < 1) {
    const length = Math.sin(Math.PI * cut)
    c.save()
    c.globalAlpha *= length
    c.scale(1, 0.55 + 0.45 * length)
    const arc = c.createLinearGradient(-34, -40, 48, 0)
    arc.addColorStop(0, edge + '00')
    arc.addColorStop(0.68, edge + 'ab')
    arc.addColorStop(1, '#fffdec')
    silk(c, 'M -42 -42 Q 28 -95 64 4 L 37 0 Q 22 -75 -42 -42', arc, null)
    silk(c, 'M -45 -38 C 2 -87 60 -50 66 3 Q 36 -81 -45 -38', white, null)
    silk(c, 'M -12 -61 Q 37 -73 60 -30 Q 35 -70 -12 -61', white, null)
    c.restore()
  }
  silk(c, 'M -10 -2 L 8 -2 8 2 -10 2Z', '#825235')
  silk(c, 'M 6 -3 L 43 -2 56 0 43 2 6 3Z', '#80c5db', ink, 0.9)
  silk(c, 'M 6 -2.5 L 42 -1.8 56 0 6 .4Z', '#f3ffff', null)
  silk(c, 'M 8 -8 L 6 -2 11 0 6 2 8 8 3 5 3 -5Z', gold, ink, 0.85)
  oval(c, -9, 0, 2.3, 2.8, gold)
  c.restore()
}

function head(c, index, wind, bob, blink) {
  const silver = index === 3 || index === 6
  const hair = silver ? '#e8e2f0' : '#202035',
    sheen = silver ? '#fffdf5' : '#575569'
  const ribbon = index === 2 ? '#ed3218' : costumes[index][1]
  // Trailing ponytail, then the face and loose strands.
  c.save()
  c.translate(-5, -11)
  c.rotate(wind * 0.1 + 0.14)
  silk(c, 'M 0 0 C -17 -9 -13 19 -33 23 Q -23 25 -18 18 Q -24 26 -30 30 C -4 24 -14 12 4 4Z', hair)
  silk(c, 'M -2 1 C -18 -5 -12 19 -31 22 Q -19 21 -12 9 Q -9 2 -2 1', sheen, null)
  c.rotate(0.11 * bob - 0.38)
  silk(c, 'M 0 1 C -12 -4 -15 12 -35 5 Q -25 16 -13 9 L -22 16 Q -14 14 1 4', ribbon, null)
  c.restore()
  oval(c, -3, -14, 7, 6, hair)
  if (index === 1 || index === 7) oval(c, 7, -12, 5, 5, hair)
  silk(c, 'M -8 2 Q -10 -8 0 -10 Q 14 -12 13 0 L 15 2 13 4 Q 13 10 6 12 Q -6 12 -8 2Z', skin)
  silk(
    c,
    'M -10 9 C -20 -4 -10 -17 2 -15 Q 14 -15 16 -3 Q 10 -5 8 -9 L 11 -3 5 -7 Q 0 -6 -1 6 L -4 2 -7 16Z',
    hair
  )
  silk(c, 'M -11 -3 Q -9 -15 8 -12 Q -5 -12 -11 -3', sheen, null)
  silk(
    c,
    'M -12 -2 Q -4 -9 -6 -13 Q -8 -9 -12 -2 M -7 -3 Q 0 -4 3 -12 Q 3 -5 -7 -3 M -2 -16 Q -2 -20 3 -19 Q -2 -22 -2 -16',
    sheen,
    null
  )
  silk(c, 'M 2 -6 Q 12 -1 13 -3 L 13 -6 7 -9Z', '#a952384f', null)
  oval(c, -4, 3, 2.7, 3, skin)
  silk(c, 'M 5 -3 L 11 -1 12 0 Q 7 -1 5 -3', ink, null)
  oval(c, 9, 2, 1.8, blink ? 0.5 : 2.4, ink)
  if (!blink) oval(c, 9.6, 1.1, 0.6, 0.8, '#fff')
  oval(c, 6.5, 5, 2.2, 1, '#f79069')
  silk(c, 'M 8 8 Q 10 7 12 7 L 12 8 8 8.5Z', '#a25131', null)
  if (index === 2) silk(c, 'M -13 -7 Q -6 -11 14 -7 L 15 -4 Q 0 -8 -13 -3Z', ribbon, null)
  else if (index === 1 || index === 7) {
    for (let i = 0; i < 5; i++)
      oval(c, -9 + 3 * Math.cos(i * 1.257), -10 + 3 * Math.sin(i * 1.257), 2.25, 2.25, white)
    oval(c, -9, -10, 2, 2, '#f2ab39')
  } else {
    silk(c, 'M -10 -14 L -3 -12 4 -15 3 -11 -8 -11Z', gold, null)
    oval(c, -3, -13, 2, 2, white)
  }
  if (index === 6) silk(c, 'M 1 6 Q 10 12 13 6 Q 11 19 -3 21 Q 3 16 1 6Z', hair)
}

function basket(c, herbs) {
  c.save()
  c.translate(-15, -6)
  c.rotate(-0.22)
  if (herbs) {
    for (let j = 0; j < 5; j++) {
      c.save()
      c.rotate((j - 2) * 0.47)
      silk(c, 'M 0 -4 Q -8 -14 -1 -20 Q 4 -15 0 -4', j % 2 ? '#3ba463' : '#bdec54', '#194d2f', 0.8)
      c.restore()
    }
    oval(c, -4, -12, 3, 3, '#ff785b')
    oval(c, 5, -14, 2, 3, '#fffaba')
  } else {
    silk(c, 'M -8 -5 L -8 -16 Q -2 -20 9 -16 L 8 -5Z', '#f5cb7b')
    oval(c, -6, -14, 3.5, 3.5, '#8d532c')
  }
  silk(c, 'M -10 -10 L 10 -10 7 10 -7 10Z', '#bd7736')
  silk(c, 'M -12 -11 H 11 V -7 H -12Z M -8 -2 H 8 V 0 H -8Z M -7 5 H 7 V 7 H -7Z', gold, '#683617', 0.7)
  c.restore()
}
function lantern(c, tilt) {
  c.save()
  c.rotate(tilt)
  silk(c, 'M -1 0 L 1 0 1 10 -1 10Z M -5 9 H 5 V 12 H -5Z M -4 21 H 4 V 24 H -4Z', gold, ink, 0.95)
  silk(c, 'M -1 24 L 1 24 3 32 -2 32Z', '#da2417', null)
  oval(c, 0, 16, 7, 6.5, '#de3111')
  glow(c, 0, 16, 14, '#ffad32')
  c.restore()
}

// All strokes stay in local joint coordinates. Movement of the wrist also
// changes the direction of the blade, the sword trail and the hanging lamp.
export function drawDisciple(
  c,
  index,
  t,
  { job = 'train', stride = 0, move = 0, swing = 0, kneel = 0, guard = 0, cast = 0, airborne = false } = {}
) {
  const [dark, robe, edge] = costumes[index]
  const cloth = c.createLinearGradient(-7, 9, 8, -9)
  cloth.addColorStop(0, dark)
  cloth.addColorStop(0.54, robe)
  cloth.addColorStop(0.78, robe)
  cloth.addColorStop(1, edge)
  const lift = smooth(swing / 0.3),
    cut = smooth((swing - 0.3) / 0.25),
    rest = smooth((swing - 0.57) / 0.43)
  const windup = lift - cut,
    hit = cut - rest
  const bob = Math.sin(t * 3.5 + index),
    wind = Math.sin(t * 5 + index) + hit * 3
  const step = Math.sin(stride) * move
  const squat = 11 * kneel + 5 * guard + 4 * windup + 3 * hit
  const height = 28 + 2 * Math.abs(step) - squat + bob * 0.55
  const lean = 0.09 + 0.05 * move + 0.77 * kneel - 0.32 * windup + 0.38 * hit - 0.2 * guard
  const spread = 5 + (1 - move) * (4 + 7 * hit + 4 * guard)
  c.save()
  c.lineJoin = 'round'
  if (!airborne) oval(c, 0, 0, 22, 4, '#17243655')
  if (!airborne) oval(c, 0, -0.6, 15, 2.4, '#14152363')
  // Shoes land on the path during the support half of each stride.
  for (let side of [-1, 1]) {
    const foot = side * (spread + 10 * step)
    const heel = airborne ? (side === 1 ? 12 : 4) : move * Math.max(0, side * Math.cos(stride)) * 5.3
    const knee = side * 4 + foot * 0.5 + squat * 0.7 + heel
    c.lineWidth = 7
    c.lineCap = 'round'
    c.strokeStyle = ink
    c.beginPath()
    c.moveTo(0, -height)
    c.lineTo(knee, -height * 0.53 - heel)
    c.lineTo(foot, -5 - heel)
    c.stroke()
    c.save()
    c.translate(foot, -heel)
    silk(c, 'M -4 -7 L 3 -7 Q 6 -4 10 -4 L 10 0 -4 0Z', ink)
    silk(c, 'M -4 -1 H 10 V 0 H -4Z', white, null)
    c.restore()
  }
  c.translate(0, -height)
  c.save()
  c.scale(1, height / 28)
  c.rotate(0.04 * wind + 0.05 * step)
  silk(c, 'M -8 -4 Q -13 7 -28 17 Q -10 25 6 18 L 19 20 Q 13 8 8 -4Z', dark)
  silk(c, 'M -6 -4 Q -6 9 -17 21 L 4 19 11 22 5 -3Z', cloth, null)
  silk(c, 'M -25 16 Q -16 20 -3 18 Q -14 22 -25 16 M 1 0 Q 7 12 14 18 L 6 16Z', edge, null)
  silk(c, 'M -9 0 Q -10 12 -18 17 L -11 15 -13 18 Q -3 10 -9 0 M -6 17 L -1 5 1 18Z', dark + '95', null)
  silk(c, 'M -3 0 L 2 5 -4 14 -1 7Z M -14 19 L 4 17 8 19 -7 19Z', gold, null)
  silk(c, 'M -9 -2 Q -15 5 -28 6 L -37 14 Q -14 11 0 -2', robe, dark, 0.8)
  c.restore()
  c.rotate(lean)
  // Far sleeve counterbalances the cut.
  c.save()
  c.translate(-5, -16)
  c.rotate(1.5 - step * 0.64 + 0.83 * hit + windup * 0.4 + 0.6 * cast)
  silk(c, 'M 0 -6 Q 10 -5 22 -7 L 21 5 Q 6 13 -3 5Z', dark)
  oval(c, 21, 0, 3.7, 3, skin)
  c.restore()
  if (job === 'farm' || job === 'trade') basket(c, job === 'farm')
  silk(c, 'M -12 -20 Q -5 -26 9 -23 Q 15 -13 9 -1 L -9 0Z', cloth)
  silk(c, 'M -9 -21 L 0 -23 7 -15 9 -23 12 -18 2 -2 -3 -2 4 -13Z', white, null)
  silk(c, 'M -10 -21 L 3 -10 1 -8 -9 -16Z M -8 -4 H 10 V 1 H -9Z', dark, null)
  silk(c, 'M -9 -4 H 9 V -2 H -9Z', gold, null)
  oval(c, 6, -1.5, 2.4, 2.4, edge)
  c.save()
  c.translate(0, -33)
  c.rotate(-0.62 * lean + 0.12 * kneel - 0.16 * cast)
  head(c, index, wind, bob, (t + index * 0.73) % 4.2 < 0.105)
  c.restore()
  c.translate(-3, -17)
  const sword = job === 'train'
  const angle = sword
    ? 0.55 - windup * 1.47 - 0.49 * hit - 0.87 * guard - 0.97 * cast + 0.16 * step
    : job === 'farm'
      ? 1.3 - kneel * 0.7 + step * 0.42
      : job === 'trade'
        ? 1.02 + step * 0.6
        : 0.23 + step * 0.14
  c.rotate(angle)
  silk(c, 'M -5 -6 Q -1 -11 9 -7 L 18 -6 18 6 Q 9 9 5 15 Q -6 13 -5 -6Z', cloth)
  silk(c, 'M -3 3 Q 5 6 17 2 L 16 6 Q 9 7 5 13Z M 14 -6 L 23 -4 23 4 14 6Z', dark, null)
  silk(c, 'M -5 -4 Q -1 -12 11 -6 Q -2 -8 -5 -1 M 12 -6 L 15 -6 15 6 12 7Z', edge, null)
  silk(c, 'M 19 -5 H 21 V 5 H 19Z', gold, null)
  silk(
    c,
    'M -3 3 C -4 -7 7 -5 6 0 C 4 4 -1 2 1 -1 Q 3 -3 4 0 Q 1 -2 3 1 C 9 0 1 -7 -2 2 Q -1 8 10 1 Q 1 11 -3 3Z M 13 -5 H 14 V 6 H 13Z',
    gold,
    null
  )
  silk(c, 'M 5 -5 Q 11 -5 12 0 Q 8 -4 5 -5 M 0 7 Q 5 8 10 5 L 4 11Z', edge + 'a8', null)
  c.translate(24, 0)
  if (sword) {
    const direction = -0.89 - 1.22 * windup + 1.29 * hit - 0.47 * guard - 0.73 * cast - 0.2 * step
    blade(c, direction - angle - lean, cut, edge)
  } else if (job === 'patrol') lantern(c, -angle - lean - 0.19 * step + 0.06 * wind)
  else if (job === 'farm' && kneel > 0.42) {
    c.save()
    c.rotate(-angle - lean)
    silk(c, 'M 0 2 Q -8 -4 -6 -12 Q 0 -9 0 0 Q 0 -10 9 -9 Q 7 -2 0 2', '#b4ed6b', '#155335', 0.9)
    glow(c, 2, -6, 8, '#c4fa75')
    c.restore()
  }
  oval(c, 0, 0, 3.5, 3.7, skin)
  c.restore()
}
