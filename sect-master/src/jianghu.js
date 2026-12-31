import { v4 as v } from './copy.js'
import { estateKeys, estateFee, nameOf, trace } from './lineage.js'

export const sites = [
  [17, 36],
  [50, 21],
  [84, 31],
  [16, 78],
  [50, 84],
  [84, 69],
  [50, 46],
]
export const opposing = [1350, 2500, 3650, 425, 1400, 3100]
export const aid = (s) => s.factions.filter((f) => !f.annexed && f.trust >= 60).length * 90
export const invasion = (s) => 800 + Math.min(4200, Math.floor(s.month / 12) * 280)
export const defence = (s, power) =>
  power + 180 * s.estates.ward + aid(s) + Math.min(800, s.roster.filter((d) => d.job === 'patrol').length * 45)
export function construction(s, k) {
  if (!estateKeys.includes(k) || s.estates[k] === 5 || s.jade < estateFee(s, k)) return false
  s.jade -= estateFee(s, k)
  ++s.estates[k]
  return true
}
export function equip(s, d) {
  const fee = (d.charm + 1) * 2
  if (s.ore < fee || d.charm >= s.estates.forge) return false
  s.ore -= fee
  trace(s, d, v.crafted(++d.charm))
  return true
}
export function trainPet(s) {
  if (s.beast >= s.estates.beast || s.herb < 60 || s.ore < 2) return false
  s.herb -= 60
  s.ore -= 2
  ++s.beast
  return true
}

export function envoy(s, i) {
  const f = s.factions[i]
  if (!f || f.annexed || s.lastEnvoy === s.month || f.trust >= 100 || s.jade < 60) return false
  s.jade -= 60
  s.lastEnvoy = s.month
  f.trust = Math.min(100, f.trust + 25)
  if (s.assault === i && f.trust > -30) s.assault = null
  return true
}
export function battle(s, i, power, gather = false, random = Math.random) {
  if (!Number.isInteger(i) || i < 0 || i >= 6 || s.lastTrip === s.month) return
  const faction = s.factions[i]
  if (faction && (faction.annexed || gather)) return
  s.lastTrip = s.month
  const difficulty = gather ? 0 : opposing[i]
  const won = power >= difficulty
  let reward
  if (faction) {
    faction.annexed = won
    faction.trust = won ? 0 : -100
    if (won && s.assault === i) s.assault = null
    if (won) s.warWins++
    else s.warLosses++
    reward = won ? { jade: 400 + i * 300, fame: 120 + i * 60, ore: 5 + i } : { jade: -Math.min(s.jade, 90) }
  } else {
    const zone = i - 3
    if (won && !gather) {
      ++s.visits[zone]
      s.omen = { zone, id: s.party[Math.floor(random() * s.party.length)] }
    }
    reward = gather
      ? [{ herb: 36 }, { jade: 70 }, { ore: 1 }][zone]
      : won
        ? { ore: 2 + 2 * zone, herb: 20 + zone * 10, fame: 20 + zone * 15, pill: 1 + zone }
        : { herb: 6 }
  }
  for (const [k, delta] of Object.entries(reward)) s[k] += delta
  return { power, difficulty, won, reward, place: i, gather }
}

// The recipient is rolled once on victory. Returning to the map never rerolls the encounter.
export function resolveOmen(s, choice) {
  if (!s.omen || s.lastTrip !== s.month || !['keep', 'share'].includes(choice)) return
  const { id, zone } = s.omen
  const d = s.roster.find((m) => m.id === id)
  if (!d) return
  if (choice === 'keep') {
    if (d.extension >= 30) return
    d.extension = Math.min(30, d.extension + 2)
  } else {
    s.pill += 2 + zone
  }
  const line = v.omens[zone][0] + ' · ' + (choice === 'keep' ? v.extend : v.share(2 + zone))
  trace(s, d, line)
  s.omen = null
  return nameOf(id) + ' · ' + line
}

// At the start of the twelfth month the defender gets a full turn to negotiate or fortify.
export function raid(s, power) {
  if (s.assault !== null) {
    const i = s.assault
    s.assault = null
    const f = s.factions[i]
    if (f.annexed || f.trust > -30) return []
    const enemy = invasion({ ...s, month: s.month - 1 })
    const ours = defence(s, power)
    const won = ours >= enemy
    const jade = won ? 150 : -Math.min(250, s.jade)
    s.jade += jade
    if (won) {
      s.warWins++
      s.fame += 60
      f.trust = 0
    } else {
      s.warLosses++
      f.trust = Math.min(-30, f.trust + 10)
    }
    return [v.defended(v.nodes[i], ours, enemy, won, jade)]
  }
  if (s.month % 12 === 11) {
    const i = s.factions.findIndex((f) => !f.annexed && f.trust <= -30)
    if (i >= 0) {
      s.assault = i
      return [v.warning(v.nodes[i], invasion(s))]
    }
  }
  return []
}

export function secret(s, choice) {
  if (!s.visits.every((n) => n > 0) || s.secret > 0) return false
  if (!s.scroll && choice === 'open') {
    s.scroll = 1
    return true
  }
  if (s.scroll !== 1 || !['light', 'seal'].includes(choice)) return false
  s.secret = choice === 'light' ? 1 : 2
  if (s.secret === 2) s.ore += 20
  return true
}
