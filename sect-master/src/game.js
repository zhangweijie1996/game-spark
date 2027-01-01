import {
  identity,
  disciple,
  personal,
  dynasty,
  gateSize,
  validateDynasty,
  ageOf,
  lifespan,
  lifeMonth,
  trace,
  nameOf,
} from './lineage.js'
import { dutyOf, materials, emptyStock } from './roots.js'
import { outingPlan, validateStock, homecoming } from './outings.js'
import { gearBonus, raiseGear, tierPower, validateGear } from './artifice.js'
import { skills, bookBonus, resonance, trialBook, worldBook, validateManuals } from './manuals.js'
import { raid, battle } from './jianghu.js'
import { ui, v4 as v, realm, date, people } from './copy.js'
// Pure month-based simulation. IDs, rather than display strings, are persisted.
export const jobs = ['train', 'farm', 'trade', 'patrol']
export const buildings = ['hall', 'library', 'furnace', 'arena', 'garden', 'gate']
export const resources = ['jade', 'herb', 'pill', 'fame']
export { skills }
export const need = (d) => 80 + d.rank * 16
export const capacity = (s) => [0, 4, 12, 30, 60, 100, 200, 350, 550, 750, 1000][s.level.hall]
export const maxRank = 29
export const canAdvance = (d) => d.rank < maxRank && d.xp >= need(d)
export const price = (s, key) => 90 * s.level[key] ** 2 + 30
export const visitorCost = 25
export const recruitCost = (id) => (id >= people.length ? visitorCost : 60 + 10 * id)
export const learnCost = (d, book) => (d.books[book] + 1) * 60
export const brewCost = (s) => 22 - 2 * s.level.furnace
export const advanceCost = (d) => 1 + Math.floor(d.rank / 6)
export const chance = (s, d) =>
  Math.min(
    100,
    Math.max(
      40,
      75 + Math.floor(identity(d.id).stats[2] / 6) + s.level.furnace * 2 - d.rank * 2 - (d.rank % 3 === 2 ? 15 : 0)
    ) +
      d.pity * 20 +
      gearBonus(d, 'chance') +
      bookBonus(d, 'tide', 'chance')
  )
export const strength = (d) =>
  48 +
  d.post * 25 +
  d.charm * tierPower.charm +
  (d.path === 1 ? 45 : d.path === 2 ? 30 : 0) +
  Math.round(identity(d.id).stats[1] * 0.7) +
  55 * d.rank +
  bookBonus(d, 'sword', 'power') +
  bookBonus(d, 'earth', 'power') +
  bookBonus(d, 'flame', 'power') +
  d.weapon * tierPower.weapon +
  gearBonus(d, 'power') +
  Math.floor(d.bond / 4)
export const target = (s) => [490, 700, 1080, 1490, 2040, 2700, 3480, 4200, 5100, 6000][s.stage] ?? 6100
export const renown = (s) => Math.min(40, Math.floor(s.fame / 100) * 2)
export function formationPower(s, ids, enemy = trialBook(s.stage)) {
  const party = ids.map((id) => s.roster.find((d) => d.id === id))
  const elements = resonance(party, enemy)
  const base = party.reduce(
    (power, d, i) => {
      const id = d.id
      const bonus =
        i === 0
          ? identity(id).stats[1] + bookBonus(d, 'earth', 'front')
          : i === 1
            ? identity(id).stats[0]
            : identity(id).stats[2]

      const peer = ids.includes(d.peer) ? (d.partner ? 55 : d.affinity >= 30 ? 25 : d.affinity < 0 ? -20 : 0) : 0
      const path = d.path === 4 ? 35 : d.path === 5 ? 25 : d.path === 6 ? s.beast * 18 : 0
      return (
        power +
        peer +
        path +
        (ids.includes(d.teacher) ? 40 : 0) +
        strength(d) +
        Math.floor((bonus - 60) * 0.7) +
        (s.master === id ? 40 : 0) +
        (i === 0 ? gearBonus(d, 'vanguard') : 0)
      )
    },
    50 * s.estates.array + 45 * s.beast + Math.min(500, s.ascensions * 50) + (s.secret === 2 ? 260 : 0)
  )
  return { ...elements, base, total: base + elements.bonus }
}
export const partyPower = (s, ids, enemy) => formationPower(s, ids, enemy).total
export const siteCap = { hall: 10, library: 5, furnace: 5, arena: 5, garden: 5, gate: 5 }
export function newGame() {
  const roster = [disciple(0), disciple(1, 'farm'), disciple(2, 'patrol')]
  roster[0].xp = 44
  roster[1].xp = 26
  roster[2].xp = 16
  return {
    ...dynasty(),
    month: 0,
    jade: 360,
    herb: 48,
    pill: 2,
    fame: 16,
    stage: 0,
    level: { hall: 1, library: 1, furnace: 1, arena: 1, garden: 1, gate: 1 },
    roster,
    party: [2, 0, 1],
    master: null,
    generation: 1,
    lastTrial: -1,
    pending: null,
    previous: -1,
    log: [],
    title: '',
    muted: false,
    volume: 65,
    music: true,
    reduced: false,
  }
}

export function harvest(s, d) {
  const [mind, body, luck, aptitude] = identity(d.id).stats
  const job = dutyOf(d)
  const bonus = aptitude === job ? 1.5 : 1
  const xp = Math.floor(
    (job === 'train' ? (17 + Math.floor(mind / 10) + 5 * s.level.arena) * bonus + gearBonus(d, 'practice') : 9) +
      bookBonus(d, 'growth', 'xp') +
      gearBonus(d, 'xp') +
      renown(s) +
      d.post * 3 +
      3 * s.estates.cave +
      2 * s.estates.shrine * Math.min(s.generation - 1, 5) +
      (d.teacher === null ? 0 : 12) +
      (d.partner ? 6 : 0) +
      (s.secret === 1 ? 15 : 0) +
      (s.master !== null && s.master !== d.id ? 5 : 0)
  )
  const herb =
    job === 'farm'
      ? Math.floor(
          (6 +
            (d.path === 3 ? 14 : 0) +
            s.level.garden * 4 +
            bookBonus(d, 'growth', 'herb') +
            gearBonus(d, 'herb')) *
            bonus
        )
      : 0
  const jade =
    job === 'trade'
      ? Math.floor(
          (18 +
            (d.path === 5 ? 20 : 0) +
            luck / 5 +
            6 * s.level.gate +
            bookBonus(d, 'tide', 'jade') +
            gearBonus(d, 'jade')) *
            bonus
        )
      : 0
  const fame =
    job === 'patrol'
      ? Math.floor(
          (2 +
            (d.path === 2 ? 6 : 0) +
            body / 20 +
            d.rank +
            bookBonus(d, 'flame', 'fame') +
            gearBonus(d, 'fame')) *
            bonus
        )
      : 0
  return { jade, herb, fame, xp: d.rank === maxRank ? 0 : Math.min(need(d) - d.xp, xp) }
}

export function monthly(s) {
  const pay = {
    jade:
      26 +
      s.factions.filter((f) => f.annexed).length * 80 +
      s.level.hall * 15 +
      s.level.gate * 5 -
      5 * s.roster.length,
    herb: 4 * s.level.garden,
    fame: 0,
  }
  for (const d of s.roster) {
    const produced = harvest(s, d)
    for (const key of Object.keys(pay)) pay[key] += produced[key]
  }
  return pay
}

// All decisions reference the same material deltas that the player sees.
export const choices = [
  [{ herb: -18, fame: 26 }, { jade: 60 }],
  [{ jade: -80, pill: 3 }, { herb: 20 }],
  [
    { fame: -12, jade: 180 },
    { fame: 18, herb: 12 },
  ],
  [{ herb: -24, pill: 3 }, { jade: 72 }],
  [{ jade: -60, fame: 32 }, { herb: 16 }],
  [
    { pill: -1, fame: 28 },
    { jade: 55, herb: 4 },
  ],
  [{ jade: -90, herb: 48 }, { fame: 18 }],
  [{ fame: -18, pill: 4 }, { jade: 70 }],
]
export const affordable = (s, delta) => Object.entries(delta).every(([k, v]) => s[k] + v >= 0)
export function nextMonth(s, random = Math.random) {
  if (s.pending !== null) return
  s.omen = null
  const yieldAll = monthly(s)
  const { stock, travelers } = outingPlan(s)
  for (const k of materials) if (stock[k]) yieldAll[k] = stock[k]
  const training = []
  for (const d of s.roster) {
    const { xp } = harvest(s, d)
    d.xp += xp
    if (xp) training.push({ id: d.id, xp })
    d.bond = Math.min(100, d.bond + 1)
  }
  for (const key of Object.keys(yieldAll)) s[key] += yieldAll[key]

  const poor = s.jade < 0
  if (poor) {
    yieldAll.jade -= s.jade
    s.jade = 0
  }
  ++s.month
  refreshVisitors(s)
  const lines = lifeMonth(s, poor)
  if (poor) lines.push(v.unpaid)
  lines.push(...raid(s, partyPower(s, s.party, null)))
  // Outings still occupy this month's work and patrol until the gates close.
  const continuing = homecoming(s)
  const promoted = s.edict ? performBreakthroughs(s, s.roster, true).steps.length : 0
  const ready = s.roster.filter(canAdvance).map((d) => d.id)
  for (const line of lines) s.log.unshift(date(s.month) + '    ' + line)
  s.log.length = Math.min(60, s.log.length)
  if (s.month % 2 === 1) {
    const roll = Math.floor(random() * (choices.length - 1))
    s.pending = (s.previous + 1 + roll) % choices.length
    s.previous = s.pending
  }
  return { yieldAll, ready, training, lines, promoted, travelers, continuing }
}

export function resolveEvent(s, pick) {
  const delta = choices[s.pending]?.[pick]
  if (!delta || !affordable(s, delta)) return false
  for (const [key, val] of Object.entries(delta)) s[key] += val
  s.pending = null
  return true
}

export function advance(s, d, steady, random = Math.random) {
  const cost = advanceCost(d) + (steady ? 1 : 0)
  if (!canAdvance(d) || s.pill < cost) return null
  s.pill -= cost
  if (!steady && random() * 100 >= chance(s, d)) {
    d.pity++
    return false
  }
  d.rank++
  d.xp = 0
  d.pity = 0
  trace(s, d, ui.rise(nameOf(d.id), realm(d)))
  s.fame += 10
  return true
}

// Use the least expensive guaranteed option for each disciple. A shortage
// can block a high rank without blocking someone who needs fewer pills.
export function planBreakthroughs(s, group, refine) {
  const remaining = new Set(s.roster)
  const supply = s.pill + (refine ? Math.floor(s.herb / brewCost(s)) : 0)
  let ready = 0,
    total = 0,
    spend = 0
  const steps = []
  for (const d of group) {
    if (!remaining.delete(d) || !canAdvance(d)) continue
    const steady = chance(s, d) < 100
    const cost = advanceCost(d) + Number(steady)
    ready++
    total += cost
    if (spend + cost > supply) continue
    spend += cost
    steps.push({ id: d.id, rank: d.rank, steady })
  }
  const brewed = Math.max(0, spend - s.pill)
  return {
    ready,
    steps,
    pills: spend - brewed,
    brewed,
    herbs: brewed * brewCost(s),
    missing: Math.max(0, total - supply),
  }
}

// A confirmation is bound to the displayed members and costs. Recheck the
// entire quote before brewing or writing to anyone's history.
export function performBreakthroughs(s, group, refine, quote) {
  const plan = planBreakthroughs(s, group, refine)
  if (
    quote &&
    (plan.ready !== quote.ready ||
      plan.pills !== quote.pills ||
      plan.brewed !== quote.brewed ||
      plan.herbs !== quote.herbs ||
      plan.steps.length !== quote.steps.length ||
      plan.steps.some(({ id, rank, steady }, i) => {
        const previous = quote.steps[i]
        return id !== previous.id || rank !== previous.rank || steady !== previous.steady
      }))
  )
    return null
  if (!plan.steps.length) return plan
  const disciples = new Map(s.roster.map((d) => [d.id, d]))
  if (plan.brewed) brew(s, plan.brewed)
  for (const { id, steady } of plan.steps) advance(s, disciples.get(id), steady)
  return plan
}

// Consecutive identities often share a root. A stride of nine spreads
// roots and portraits while cycling through the four aptitudes.
const visitorStride = 9

// Keep the first unallocated ID as the cursor. Recruiting out of order
// only reserves the earlier visitors, so nobody else disappears on reload.
export function gateVisitors(s) {
  const ids = s.gateWaiting.slice()
  for (let next = s.nextId; ids.length < gateSize; next += visitorStride) ids.push(next)
  return ids
}

export function refreshVisitors(s) {
  s.nextId += (gateSize - s.gateWaiting.length) * visitorStride
  s.gateWaiting = []
}

export function gateNotables(s) {
  const unavailable = new Set([...s.retired, ...s.roster.map((d) => d.id)])
  const available = people.map((_, id) => id).filter((id) => !unavailable.has(id))
  if (!available.length) return []
  const start = s.month % available.length
  return available.slice(start).concat(available.slice(0, start)).slice(0, 3)
}

export function recruit(s, id) {
  if (
    !Number.isSafeInteger(id) ||
    id < 0 ||
    s.retired.includes(id) ||
    s.roster.some((d) => d.id === id) ||
    s.roster.length >= capacity(s) ||
    s.jade < recruitCost(id)
  )
    return false
  const wandering = id >= people.length
  if (wandering) {
    const visitors = gateVisitors(s)
    if (!visitors.includes(id)) return false
    s.nextId = Math.max(s.nextId, id + visitorStride)
    s.gateWaiting = visitors.filter((candidate) => candidate < s.nextId && candidate !== id)
  }
  const d = disciple(id, wandering ? identity(id).stats[3] : 'train')
  d.since = s.month
  s.roster.push(d)
  s.jade -= recruitCost(id)
  return true
}

export function intake(s, n) {
  if (![5, 20, 100].includes(n)) return 0
  let total = 0
  while (total < n && recruit(s, s.gateWaiting[0] ?? s.nextId)) total++
  return total
}

export function retreat(s, n) {
  if (![12, 60].includes(n) || s.pending !== null || s.assault !== null) return
  const begin = s.month
  const generation = s.generation
  // Sum real deliveries, including the final month before a warning or retirement.
  // A route cannot change during retreat, so keep just one receipt per disciple.
  const stock = emptyStock()
  const receipts = new Map()
  let promoted = 0,
    continuing = 0
  const lines = []
  for (let i = 0; i < n; i++) {
    const report = nextMonth(s)
    promoted += report.promoted
    continuing = report.continuing
    for (const delivery of report.travelers) {
      stock[delivery.material] += delivery.total
      const prior = receipts.get(delivery.id)
      if (prior) prior.total += delivery.total
      else receipts.set(delivery.id, delivery)
    }
    if (s.pending !== null) resolveEvent(s, 1)
    lines.push(...report.lines)
    if (s.assault !== null || generation !== s.generation || report.lines.length) break
  }
  return { elapsed: s.month - begin, promoted, lines, stock, travelers: [...receipts.values()], continuing }
}

export function upgrade(s, site) {
  const fee = price(s, site)
  if (!buildings.includes(site) || s.jade < fee || s.level[site] >= siteCap[site]) return false
  s.jade -= fee
  ++s.level[site]
  return true
}

export function learn(s, d, book) {
  if (!skills.includes(book) || !s.roster.includes(d)) return false
  const fee = learnCost(d, book)
  if (s.jade < fee || d.books[book] >= s.level.library) return false
  s.jade -= fee
  ++d.books[book]
  return true
}

export function forge(s, d) {
  return raiseGear(s, d, 'weapon')
}

export function brew(s, count) {
  const fee = count * brewCost(s)
  if (!Number.isSafeInteger(count) || count < 1 || s.herb < fee) return false
  s.herb -= fee
  s.pill += count
  return true
}

export function expedition(s, place, gather = false, random = Math.random) {
  const formation = formationPower(s, s.party, worldBook(place))
  const result = battle(s, place, formation.total, gather, random)
  if (result && !gather) result.formation = formation
  return result
}

// A trial is settled once. Replay speed and closing the animation cannot change its outcome.
export function trial(s) {
  if (s.lastTrial === s.month || s.party.length !== 3 || s.stage >= 10) return
  const formation = formationPower(s, s.party)
  const power = formation.total,
    difficulty = target(s),
    won = power >= difficulty
  s.lastTrial = s.month
  const stage = s.stage
  const reward = won
    ? { jade: 150 + stage * 60, herb: 24 + stage * 4, fame: 40 + 20 * stage, pill: 2 + stage }
    : { herb: 8 }
  if (won) ++s.stage
  for (const [key, value] of Object.entries(reward)) s[key] += value
  for (const d of s.roster.filter((d) => s.party.includes(d.id))) d.bond = Math.min(100, d.bond + 4)
  return { power, difficulty, won, stage, reward, formation }
}

// Imports are untrusted. Validate the complete shape before replacing a running game.
export function readSave(raw) {
  if (raw.length > 3000000) throw Error()
  const s = JSON.parse(raw)
  const count = (x, max = 1e10) => Number.isSafeInteger(x) && x >= 0 && x <= max
  // Keep the mute decision in pre-audio saves, including older muted-by-default games.
  if (s.volume === undefined) s.volume = 65
  if (s.music === undefined) s.music = true
  const legacy = s.version === 1
  if (
    (!legacy && s.version !== 4) ||
    (legacy && s.level.hall > 6) ||
    !count(s.month, 1e6) ||
    !resources.every((k) => count(s[k])) ||
    !count(s.stage, 10) ||
    !count(s.generation) ||
    !count(s.lastTrial + 1, s.month + 1) ||
    !Number.isInteger(s.lastTrial) ||
    typeof s.title !== 'string' ||
    s.title.length > 16 ||
    typeof s.muted !== 'boolean' ||
    typeof s.music !== 'boolean' ||
    !count(s.volume, 100) ||
    s.volume === 0 ||
    typeof s.reduced !== 'boolean' ||
    !Number.isInteger(s.previous) ||
    !count(s.previous + 1, choices.length) ||
    !(s.pending === null || count(s.pending, choices.length - 1)) ||
    !buildings.every((k) => count(s.level[k], siteCap[k]) && s.level[k] > 0) ||
    !Array.isArray(s.roster) ||
    s.roster.length < 3 ||
    s.roster.length > capacity(s) ||
    !Array.isArray(s.party) ||
    s.party.length !== 3 ||
    !Array.isArray(s.log) ||
    s.log.length > 60 ||
    !s.log.every((entry) => typeof entry === 'string' && entry.length < 500)
  )
    throw Error()
  const ids = new Set()
  for (const d of s.roster) {
    if (
      !count(d.id, legacy ? 8 : 1e8) ||
      ids.has(d.id) ||
      !jobs.includes(d.job) ||
      (d.trip !== undefined && (legacy || !materials.includes(d.trip))) ||
      (d.monthlyTrip !== undefined && (d.monthlyTrip !== true || !d.trip || d.lastSite !== undefined)) ||
      (d.lastSite !== undefined && (legacy || s.month === 0 || !materials.includes(d.lastSite))) ||
      !count(d.rank, maxRank) ||
      !count(d.xp, need(d)) ||
      !count(d.since, s.month) ||
      !count(d.weapon, 5) ||
      !count(d.pity, 4) ||
      !count(d.bond, 100)
    )
      throw Error()
    if (legacy) delete d.gear
    validateManuals(d, count)
    validateGear(d, count)
    ids.add(d.id)
  }
  if (
    new Set(s.party).size !== 3 ||
    !s.party.every((id) => ids.has(id)) ||
    !(s.master === null || ids.has(s.master))
  )
    throw Error()

  if (legacy) {
    const migrated = { ...s, ...dynasty() }
    migrated.founderUntil = Math.max(420, s.month + 120)
    for (const d of migrated.roster) {
      Object.assign(d, personal())
      // Old games had no ageing. Give each veteran at least ten more years.
      d.extension = Math.max(0, ageOf(migrated, d) + 10 - lifespan(d))
    }
    return migrated
  }
  s.omen ??= null
  validateStock(s, count)
  validateDynasty(s, ids, count)
  return s
}
