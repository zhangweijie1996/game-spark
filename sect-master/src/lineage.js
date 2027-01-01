import { people, v4 as v, date, realm } from './copy.js'
import { emptyStock, variantOf, rootOf } from './roots.js'
export const talent = [
  [95, 78, 82, 'train'],
  [85, 72, 92, 'farm'],
  [68, 98, 75, 'patrol'],
  [92, 80, 87, 'train'],
  [81, 75, 98, 'trade'],
  [87, 96, 64, 'patrol'],
  [99, 66, 85, 'farm'],
  [83, 77, 96, 'trade'],
  [96, 91, 70, 'train'],
]
export const ages = [19, 18, 22, 21, 23, 20, 57, 19, 24]

export function disciple(id, job = 'train') {
  return {
    id,
    job,
    rank: 0,
    xp: 0,
    pity: 0,
    weapon: 0,
    books: { sword: 0, growth: 0, earth: 0, flame: 0, tide: 0 },
    bond: 60,
    since: 0,
    ...personal(),
  }
}

// The identity sequence is saved once per sect. Names and aptitudes stay stable on reload.
export function identity(id) {
  if (id < 9) return { profile: people[id], stats: talent[id], age: ages[id], portrait: id }
  const word = (id * 7919) % 65536
  const variant = variantOf(id)
  const slot = variant % 4
  const profile = v.newcomer(word, variant, slot, rootOf(id))
  return {
    profile,
    stats: [
      56 + (variant % 44),
      56 + (Math.floor(variant / 17) % 44),
      56 + (Math.floor(variant / 113) % 44),
      ['train', 'farm', 'trade', 'patrol'][slot],
    ],
    age: 18 + (Math.floor(variant / 37) % 13),
    portrait: [0, 1, 2, 3, 4, 5, 7, 8][Math.floor(variant / 19) % 8],
  }
}
export const nameOf = (id) => identity(id).profile[0]
export const ageOf = (s, d) => identity(d.id).age + Math.floor((s.month - d.since) / 12)
export const lifespan = (d) =>
  [66, 78, 92, 110, 130, 155, 180, 210, 250, 300][Math.floor(d.rank / 3)] + d.extension
export const canAscend = (s, d) => !d.trip && d.rank === 29 && s.stage === 10
export const nextPost = [1, 3, 6]
export const estateKeys = ['forge', 'ward', 'cave', 'beast', 'shrine', 'array']
export const estateFee = (s, k) => 180 * (s.estates[k] + 1) ** 2
export function personal() {
  return {
    post: 0,
    path: 0,
    charm: 0,
    grades: {},
    mainBook: null,
    extension: 0,
    teacher: null,
    peer: null,
    affinity: 0,
    partner: false,
    trace: [],
  }
}
export const gateSize = 4

export function dynasty() {
  return {
    version: 4,
    nextId: people.length + Math.floor(Math.random() * 40000),
    gateWaiting: [],
    retired: [],
    heir: null,
    ascensions: 0,
    ancestry: [],
    archive: [],
    edict: false,
    estates: { forge: 0, ward: 0, cave: 0, beast: 0, shrine: 0, array: 0 },
    ...emptyStock(),
    beast: 0,
    factions: [
      { trust: 20, annexed: false },
      { trust: 0, annexed: false },
      { trust: -40, annexed: false },
    ],
    lastTrip: -1,
    lastEnvoy: -1,
    visits: [0, 0, 0],
    warWins: 0,
    warLosses: 0,
    secret: 0,
    scroll: 0,
    omen: null,
    assault: null,
    founderUntil: 420,
  }
}
export function trace(s, d, line) {
  d.trace.unshift(date(s.month) + ' · ' + line)
  d.trace.length = Math.min(8, d.trace.length)
}

export const switchFee = 80

// Previewing a path must not touch the disciple, the treasury or the log.
export function previewPath(s, d, to) {
  if (!Number.isInteger(to) || to < 1 || to >= v.paths.length || d.path === to) return null
  const fee = d.path === 0 ? 0 : switchFee
  if (s.jade < fee) return null
  return { id: d.id, from: d.path, to, fee }
}

export function confirmPath(s, d, choice) {
  if (!choice || choice.id !== d.id || choice.from !== d.path) return false
  const offer = previewPath(s, d, choice.to)
  if (!offer || offer.fee !== choice.fee) return false
  s.jade -= offer.fee
  d.path = offer.to
  const message = v.changedPath(nameOf(d.id), v.paths[d.path], offer.from)
  trace(s, d, message)
  return message
}

export function promote(s, d) {
  const fee = 60 * (d.post + 1)
  if (d.post >= 3 || d.rank < nextPost[d.post] || s.jade < fee) return false
  s.jade -= fee
  d.post++
  trace(s, d, v.promoted(v.posts[d.post]))
  return true
}

export function relate(s, d, other, action) {
  if (!other || !d || d === other) return false
  if (action === 'teacher') {
    if (other.rank <= d.rank || other.id === d.teacher || other.post < 1) return false
    const index = new Map(s.roster.map((m) => [m.id, m]))
    for (let ancestor = other; ancestor; ancestor = index.get(ancestor.teacher)) if (ancestor === d) return false
    d.teacher = other.id
    trace(s, d, v.studiesUnder(nameOf(other.id)))
    trace(s, other, v.takes(nameOf(d.id)))
    return true
  }
  if (action === 'separate') {
    if (d.peer !== other.id) return false
    for (const m of [d, other]) {
      m.peer = null
      m.affinity = 0
      m.partner = false
      trace(s, m, v.parted)
    }
    return true
  }
  if ((d.peer !== null && d.peer !== other.id) || (other.peer !== null && other.peer !== d.id)) return false
  if (action === 'mate') {
    if (d.peer !== other.id || d.affinity < 60 || d.partner) return false
    d.partner = other.partner = true
  } else if (action === 'tea' || action === 'duel') {
    if ((action === 'tea' && s.jade < 25) || (action === 'duel' && (d.partner || d.affinity <= -100))) return false
    if (action === 'tea') s.jade -= 25
    d.peer = other.id
    other.peer = d.id
    const score = Math.max(-100, Math.min(100, d.affinity + (action === 'tea' ? 30 : -30)))
    d.affinity = other.affinity = score
    if (action === 'duel')
      for (const m of [d, other]) if (m.rank < 29) m.xp = Math.min(80 + m.rank * 16, m.xp + 15)
  } else return false
  for (const [a, b] of [
    [d, other],
    [other, d],
  ])
    trace(s, a, v.met(nameOf(b.id), v.social[action]))
  return true
}

export function succeed(s, d, reason = 'pass') {
  if (!d || s.master === d.id || !s.roster.includes(d) || (reason === 'pass' && d.rank < 3)) return false
  s.ancestry.unshift({ end: s.month, id: s.master, reason, generation: s.generation })
  s.ancestry.length = Math.min(150, s.ancestry.length)
  if (s.master !== null) {
    const old = s.roster.find((m) => m.id === s.master)
    if (old) trace(s, old, v.passed(nameOf(d.id)))
  }
  s.master = d.id
  s.heir = null
  ++s.generation
  trace(s, d, v.throne(s.generation))
  return true
}

// Removing several people in one pass avoids stale references when a whole cohort ages out together.
export function retire(s, departing, reason) {
  const gone = new Set(departing.map((d) => d.id))
  const alive = s.roster.filter((d) => !gone.has(d.id))
  const replace = s.master === null ? s.month >= s.founderUntil : gone.has(s.master)
  for (const d of departing) {
    if (d.id < 9) s.retired.push(d.id)
    s.archive.unshift({
      id: d.id,
      age: ageOf(s, d),
      month: s.month,
      rank: d.rank,
      post: d.post,
      reason,
      trace: d.trace.slice(0, 4),
    })
  }
  s.archive.length = Math.min(120, s.archive.length)
  if (gone.has(s.heir)) s.heir = null
  if (s.omen && gone.has(s.omen.id)) s.omen = null
  for (const d of alive) {
    if (gone.has(d.peer)) {
      trace(s, d, v.farewell(nameOf(d.peer)))
      d.peer = null
      d.affinity = 0
      d.partner = false
    }
    if (gone.has(d.teacher)) {
      trace(s, d, v.teacherGone(nameOf(d.teacher)))
      d.teacher = null
    }
  }
  if (reason === 'ascend') s.ascensions += gone.size
  s.roster = alive
  let newcomers = 0
  while (s.roster.length < 3) {
    const d = disciple(s.nextId++, ['train', 'farm', 'trade'][s.roster.length])
    d.since = s.month
    trace(s, d, v.rescue)
    s.roster.push(d)
    newcomers++
  }
  const remaining = s.party.filter((id) => !gone.has(id))
  for (const d of s.roster) {
    if (remaining.length === 3) break
    if (!remaining.includes(d.id)) remaining.push(d.id)
  }
  s.party = remaining
  if (replace) {
    const heir =
      s.roster.find((d) => d.id === s.heir) ??
      s.roster.reduce((a, b) => (a.rank > b.rank || (a.rank === b.rank && a.bond >= b.bond) ? a : b))
    succeed(s, heir, reason)
  }
  return { newcomers, replace }
}
export function ascend(s, d) {
  if (!s.roster.includes(d) || !canAscend(s, d)) return false
  trace(s, d, v.soared(realm(d)))
  retire(s, [d], 'ascend')
  return true
}
export function lifeMonth(s, poor) {
  const deaths = []
  const members = new Map(s.roster.map((d) => [d.id, d]))
  for (const d of s.roster) {
    if (poor) d.bond = Math.max(0, d.bond - 5)
    if (d.peer !== null && d.id < d.peer) {
      const friend = members.get(d.peer)
      if ((d.trip ? friend.trip === d.trip : !friend.trip && friend.job === d.job) && d.affinity >= 0)
        d.affinity = friend.affinity = Math.min(100, d.affinity + 3)
    }
    if (ageOf(s, d) >= lifespan(d)) deaths.push(d)
  }
  if (!deaths.length && !(s.master === null && s.month >= s.founderUntil)) return []
  const { newcomers, replace } = retire(s, deaths, 'old')
  const lines = []
  if (deaths.length)
    lines.push(
      v.deaths(
        deaths.slice(0, 3).map((m) => nameOf(m.id)),
        deaths.length
      )
    )
  if (newcomers) lines.push(v.rescue)
  if (replace) lines.push(v.inherited(nameOf(s.master), s.generation))
  return lines
}

export function validateDynasty(s, ids, count) {
  const lines = (a, n) =>
    Array.isArray(a) && a.length <= n && a.every((x) => typeof x === 'string' && x.length <= 160)
  const list = (a, n) => Array.isArray(a) && a.length === n
  const idOrNull = (x) => x === null || ids.has(x)
  const historic = (x) => count(x, s.nextId - 1)
  if (
    !count(s.nextId, 1e8) ||
    s.nextId < 9 ||
    !count(s.founderUntil, 2e6) ||
    !idOrNull(s.heir) ||
    (s.heir !== null && s.heir === s.master) ||
    !Array.isArray(s.retired) ||
    s.retired.length > 9 ||
    !s.retired.every((id) => count(id, 8) && !ids.has(id)) ||
    !['ascensions', 'warWins', 'warLosses'].every((k) => count(s[k])) ||
    typeof s.edict !== 'boolean' ||
    !estateKeys.every((k) => count(s.estates[k], 5)) ||
    !count(s.beast, s.estates.beast) ||
    !count(s.secret, 2) ||
    !count(s.scroll, 1) ||
    !(s.omen === null || (ids.has(s.omen.id) && count(s.omen.zone, 2) && s.lastTrip === s.month)) ||
    !list(s.visits, 3) ||
    !s.visits.every((n) => count(n)) ||
    ![s.lastTrip, s.lastEnvoy].every((x) => Number.isInteger(x) && count(x + 1, s.month + 1)) ||
    !list(s.factions, 3) ||
    !s.factions.every(
      (f) => Number.isInteger(f.trust) && count(f.trust + 100, 200) && typeof f.annexed === 'boolean'
    ) ||
    !(s.assault === null || count(s.assault, 2)) ||
    !Array.isArray(s.archive) ||
    s.archive.length > 120 ||
    !s.archive.every(
      (a) =>
        historic(a.id) &&
        count(a.month, s.month) &&
        count(a.age, 1e6) &&
        count(a.rank, 29) &&
        count(a.post, 3) &&
        ['old', 'ascend'].includes(a.reason) &&
        lines(a.trace, 4)
    ) ||
    !Array.isArray(s.ancestry) ||
    s.ancestry.length > 150 ||
    !s.ancestry.every(
      (a) =>
        (a.id === null || historic(a.id)) &&
        count(a.generation, s.generation) &&
        count(a.end, s.month) &&
        ['pass', 'ascend', 'old'].includes(a.reason)
    )
  )
    throw Error()
  // Only people passed over when recruiting a later arrival are saved.
  // Older V4 games already have the first visitor in nextId.
  if (s.gateWaiting === undefined) s.gateWaiting = []
  if (
    !Array.isArray(s.gateWaiting) ||
    s.gateWaiting.length >= gateSize ||
    !s.gateWaiting.every(
      (id, i) =>
        historic(id) &&
        id >= people.length &&
        (!i || id > s.gateWaiting[i - 1]) &&
        !ids.has(id) &&
        !s.archive.some((entry) => entry.id === id) &&
        !s.ancestry.some((entry) => entry.id === id)
    )
  )
    throw Error()
  const roster = new Map(s.roster.map((d) => [d.id, d]))
  for (const d of s.roster) {
    const pair = roster.get(d.peer)
    if (
      !historic(d.id) ||
      !count(d.post, 3) ||
      !count(d.charm, 5) ||
      !count(d.path, 6) ||
      !count(d.extension, 1e6) ||
      !idOrNull(d.peer) ||
      !idOrNull(d.teacher) ||
      !Number.isInteger(d.affinity) ||
      !count(d.affinity + 100, 200) ||
      typeof d.partner !== 'boolean' ||
      (pair
        ? pair === d || pair.peer !== d.id || d.affinity !== pair.affinity || d.partner !== pair.partner
        : d.partner || d.affinity !== 0) ||
      !lines(d.trace, 8)
    )
      throw Error()
    const chain = new Set()
    for (let p = d; p; p = roster.get(p.teacher)) {
      if (chain.has(p.id)) throw Error()
      chain.add(p.id)
    }
  }
}
