import { affinityOf, materials, emptyStock } from './roots.js'
import { weaponBonus } from './artifice.js'

// The rich seam moves every month and is deterministic across saves.
export const richSite = (s) => materials[s.month % materials.length]

export function haul(s, d, material = d.trip) {
  if (!materials.includes(material)) return null
  const base = 2
  const rich = richSite(s) === material ? 1 : 0
  const root = affinityOf(d.id).material === material ? 1 : 0
  const bow = weaponBonus(d, 'gather')
  const seal = s.secret === 2 ? 1 : 0
  return { base, rich, root, bow, seal, total: base + rich + root + bow + seal }
}

// trip overrides the home job. Only an explicit standing order survives a delivery.
function setMonthly(d, monthly) {
  if (monthly) {
    d.monthlyTrip = true
    delete d.lastSite
  } else delete d.monthlyTrip
}

// Redirecting a trip preserves its duration unless the player also selects a new one.
export function dispatch(s, d, material, monthly) {
  if (!s.roster.includes(d) || !materials.includes(material)) return false
  if (monthly === undefined) monthly = Boolean(d.monthlyTrip)
  if (typeof monthly !== 'boolean') return false
  if (d.trip === material && Boolean(d.monthlyTrip) === monthly) return false
  d.trip = material
  setMonthly(d, monthly)
  return true
}

export function recall(s, d) {
  if (!s.roster.includes(d) || !d.trip) return false
  delete d.trip
  delete d.monthlyTrip
  return true
}

// A duration change never dispatches a new worker or replaces anyone's route.
export function changeDuration(s, members, monthly) {
  if (typeof monthly !== 'boolean') return 0
  const selected = new Set(members)
  let changed = 0
  for (const d of s.roster) {
    if (!selected.has(d) || !d.trip || Boolean(d.monthlyTrip) === monthly) continue
    setMonthly(d, monthly)
    changed++
  }
  return changed
}

// Only last month's one-off workers are offered. Standing orders are independent.
export function repeatCrew(s, monthly = false) {
  if (typeof monthly !== 'boolean' || s.roster.some((d) => d.trip && !d.monthlyTrip)) return 0
  let sent = 0
  for (const d of s.roster) {
    if (!d.trip && materials.includes(d.lastSite)) {
      d.trip = d.lastSite
      setMonthly(d, monthly)
      sent++
    }
  }
  return sent
}

export function homecoming(s) {
  let continuing = 0
  for (const d of s.roster) {
    if (d.monthlyTrip) {
      continuing++
    } else if (d.trip) {
      d.lastSite = d.trip
      delete d.trip
    } else if (d.lastSite) delete d.lastSite
  }
  return continuing
}

export function outingPlan(s, previous = false) {
  const stock = emptyStock()
  const travelers = []
  for (const d of s.roster) {
    if (previous && d.trip) continue
    const material = previous ? d.lastSite : d.trip
    if (!material) continue
    const { total } = haul(s, d, material)
    stock[material] += total
    travelers.push({ id: d.id, material, total, monthly: Boolean(d.monthlyTrip) })
  }
  return { stock, travelers }
}

// Old v4 saves already have iron. Only the four new counters can be missing.
export function validateStock(s, count) {
  for (const k of materials) {
    if (k !== 'ore' && s[k] === undefined) s[k] = 0
    if (!count(s[k])) throw Error()
  }
}
