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

export function dispatch(s, d, material) {
  if (!s.roster.includes(d) || !materials.includes(material) || d.trip === material) return false
  d.trip = material
  return true
}

export function recall(s, d) {
  if (!s.roster.includes(d) || !d.trip) return false
  delete d.trip
  return true
}

// A previous crew is a suggestion only. Never replace this month's choices.
export function repeatCrew(s) {
  if (s.roster.some((d) => d.trip)) return 0
  let sent = 0
  for (const d of s.roster)
    if (d.lastSite && materials.includes(d.lastSite)) {
      d.trip = d.lastSite
      sent++
    }
  return sent
}
export function homecoming(s) {
  for (const d of s.roster) {
    if (d.trip) {
      d.lastSite = d.trip
      delete d.trip
    } else if (d.lastSite) delete d.lastSite
  }
}
export function outingPlan(s, previous = false) {
  const stock = emptyStock()
  const travelers = []
  for (const d of s.roster) {
    const material = previous ? d.lastSite : d.trip
    if (!material) continue
    const { total } = haul(s, d, material)
    stock[material] += total
    travelers.push({ id: d.id, material, total })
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
