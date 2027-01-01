import { advanceCost, brewCost, chance, choices, harvest, maxRank, need, partyPower, target } from './game.js'
import { nameOf } from './lineage.js'

// The map, the handbook and the open dialog all describe the same next action.
// Read the live save instead of recording clicks, so a reload or a detour is harmless.
export function firstTrialLesson(s) {
  if (s.stage !== 0) return null
  const power = partyPower(s, s.party)
  const goal = target(s)
  if (s.pending !== null) {
    const free = choices[s.pending].findIndex((option) => Object.values(option).every((n) => n >= 0))
    return { step: 2, kind: 'event', route: 'event', focus: 'choose:' + free, event: s.pending, free }
  }
  if (power >= goal) {
    if (s.lastTrial === s.month) return { step: 4, kind: 'retry', route: 'next' }
    return { step: 4, kind: 'fight', route: 'journey', focus: 'fight', power, goal }
  }

  const party = s.roster.filter((d) => s.party.includes(d.id) && d.rank < maxRank)
  let member,
    months = Infinity
  for (const d of party) {
    const left = need(d) - d.xp
    const now = harvest(s, d).xp
    const next = d.trip && !d.monthlyTrip ? harvest(s, { ...d, trip: undefined }).xp : now
    const time = left === 0 ? 0 : 1 + Math.ceil(Math.max(0, left - now) / next)
    if (time < months) {
      member = d
      months = time
    }
  }
  if (!member) return null
  const hero = { id: member.id, name: nameOf(member.id) }
  if (months > 0)
    return {
      ...hero,
      step: 1,
      kind: months === 1 ? 'practice' : 'wait',
      route: 'next',
      months,
      left: need(member) - member.xp,
    }
  const steady = chance(s, member) < 100
  const required = advanceCost(member) + Number(steady)
  if (s.pill < required) {
    const herbs = brewCost(s)
    if (s.herb < herbs) return { ...hero, step: 3, kind: 'grow', route: 'next', herbs, missing: herbs - s.herb }
    return { ...hero, step: 3, kind: 'brew', route: 'furnace', focus: 'brew:1', herbs, missing: required - s.pill }
  }
  return {
    ...hero,
    step: 3,
    kind: steady ? 'steady' : 'advance',
    route: 'person:' + member.id,
    focus: steady ? 'steady' : 'advance',
    required,
  }
}
