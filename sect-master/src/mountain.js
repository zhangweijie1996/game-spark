// Paths in the painting's native coordinate space. A walk is purely visual.
const paths = {
  train: [
    [688, 472],
    [766, 454],
    [830, 477],
    [876, 450],
    [951, 474],
    [849, 510],
    [748, 491],
  ],
  farm: [
    [186, 627],
    [290, 604],
    [380, 614],
    [465, 667],
    [365, 693],
    [311, 677],
  ],
  patrol: [
    [1062, 439],
    [1150, 404],
    [1234, 417],
    [1301, 388],
    [1201, 399],
    [1111, 420],
  ],
  trade: [
    [1206, 719],
    [1274, 706],
    [1356, 759],
    [1416, 808],
    [1505, 860],
  ],
}
const robes = ['#19518a', '#29ab82', '#c23d26', '#856abb', '#d39533', '#b41f32', '#484881', '#e19727', '#392666']

export function animateMountain(canvas, state, onDisciple) {
  const ctx = canvas.getContext('2d')
  canvas.width = 1672
  canvas.height = 941
  const walkers = []
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect()
    const x = ((event.clientX - rect.left) * canvas.width) / rect.width
    const y = ((event.clientY - rect.top) * canvas.height) / rect.height
    const person = walkers.find((w) => Math.abs(w.x - x) < 22 && Math.abs(w.y - y) < 27)
    if (person) onDisciple(person.id)
  })
  let last = -1,
    lastMonth = -1,
    lastJobs = '',
    timer = 0
  const specks = Array.from({ length: 88 }, () => [
    Math.random() * 1700,
    Math.random() * 990,
    Math.random() * 1.8 + 0.35,
  ])
  function paint(ms) {
    const s = state(),
      still = document.body.classList.contains('still')
    const jobs = s.roster
      .slice(0, 16)
      .map((d) => d.id + d.job)
      .join()
    if (!document.hidden && (!still || lastMonth !== s.month || lastJobs !== jobs)) {
      lastMonth = s.month
      lastJobs = jobs
      timer = still ? 0 : timer + Math.min(100, ms - last) / 1000
      const time = timer
      ctx.clearRect(0, 0, 1672, 941)
      const season = Math.floor(s.month / 3) % 4
      for (const [x, y, r] of specks) {
        const phase = time * r
        ctx.save()
        ctx.translate(((x + 17 * phase) % 1740) - 30 + 14 * Math.sin(phase + y), ((y + 21 * phase) % 980) - 20)
        ctx.rotate(x + phase)
        ctx.globalAlpha = 0.7 + 0.3 * Math.sin(phase * 2 + x)
        ctx.fillStyle = ['#ffd7e4', '#fffb96', '#ffab4c', '#fff'][season]
        ctx.beginPath()
        ctx.ellipse(0, 0, r * 2.2, r * (season === 3 ? 2.2 : 1), 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
      for (const [x, y, size] of [
        [1370, 315, 19],
        [685, 228, 9],
        [1083, 229, 9],
        [1103, 646, 10],
        [1414, 618, 11],
      ]) {
        const light = ctx.createRadialGradient(x, y, 0, x, y, size * 2.2)
        light.addColorStop(0, '#fff4bb')
        light.addColorStop(0.3, '#ffd870aa')
        light.addColorStop(1, '#ffc85000')
        ctx.globalAlpha = 0.65 + Math.sin(x + time * 4) * 0.22
        ctx.fillStyle = light
        ctx.fillRect(x - size * 2.2, y - size * 2.2, size * 4.4, size * 4.4)
      }
      ctx.globalAlpha = 1
      walkers.length = 0
      for (const d of s.roster.slice(0, 16)) {
        const points = paths[d.job]
        const step = (time * 0.29 + d.id * 1.49 + 0.4) % (2 * (points.length - 1))
        const back = step >= points.length - 1
        const pos = back ? 2 * (points.length - 1) - step : step
        const i = Math.min(points.length - 2, Math.floor(pos)),
          [x, y] = points[i],
          [u, v] = points[i + 1]
        const beat = Math.sin(9 * time + d.id)
        ctx.save()
        const footX = x + (u - x) * (pos - i),
          footY = y + (v - y) * (pos - i)
        walkers.push({ x: footX, y: footY - 20, id: d.id })
        ctx.translate(footX, footY)
        ctx.scale((u > x !== back ? 1 : -1) * 1.15, 1.15)
        ctx.fillStyle = 'rgba(33,24,29,.33)'
        ctx.beginPath()
        ctx.ellipse(-2, 1, 12, 3, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#212233'
        ctx.fillRect(-3 + beat * 3, -4, 5, 6)
        ctx.fillRect(-3 - beat * 3, -4, 5, 6)
        ctx.translate(0, -Math.abs(beat) * 1.3)
        ctx.lineWidth = 1
        ctx.strokeStyle = '#282830'
        ctx.fillStyle = robes[d.id % robes.length]
        ctx.beginPath()
        ctx.moveTo(-4, -24)
        ctx.quadraticCurveTo(-6, -10, -11 - beat * 1.5, -4)
        ctx.quadraticCurveTo(-2, 0, 7, -4)
        ctx.lineTo(5, -22)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = '#f7f2d8'
        ctx.fillRect(-5, -17, 11, 2)
        ctx.strokeStyle = '#1a2930'
        ctx.lineWidth = 2.5
        ctx.beginPath()
        ctx.moveTo(-5, -19)
        ctx.lineTo(-13, -4)
        ctx.stroke()
        ctx.fillStyle = '#f0bf90'
        ctx.beginPath()
        ctx.arc(1, -26, 6, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#192028'
        ctx.beginPath()
        ctx.arc(-1, -28, 7, 0.2, Math.PI * 1.99)
        ctx.fill()
        ctx.fillRect(-7, -28, 5, 9)
        ctx.fillRect(-4, -38, 6, 6)
        ctx.beginPath()
        ctx.moveTo(-5, -31)
        ctx.quadraticCurveTo(-10, -20, -15, -18 + beat * 2)
        ctx.quadraticCurveTo(-10, -13, -2, -30)
        ctx.fill()
        ctx.fillStyle = '#fac66f'
        ctx.fillRect(-5, -34, 8, 1.5)
        ctx.strokeStyle = '#ffebc4'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.moveTo(2, -21)
        ctx.lineTo(5 + beat * 4, -13)
        ctx.stroke()
        ctx.restore()
      }
    }
    last = ms
    window.setTimeout(() => requestAnimationFrame(paint), still ? 300 : 28)
  }
  requestAnimationFrame(paint)
}
