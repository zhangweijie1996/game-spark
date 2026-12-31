// Values are per level. A promotion improves that rate for all levels
// already learned. Selecting a lead manual affects elements only.
export const manuals = {
  sword: { art: 6, element: 'metal', rates: { power: [36, 6] } },
  growth: { art: 7, element: 'wood', rates: { xp: [6, 2], herb: [2, 1] } },
  earth: { art: 8, element: 'earth', rates: { power: [15, 4], front: [8, 2] } },
  flame: { art: 9, element: 'fire', rates: { power: [22, 4], fame: [2, 1] } },
  tide: { art: 10, element: 'water', rates: { jade: [8, 4], chance: [1, 1] } },
}
export const skills = Object.keys(manuals)
export const promotions = [
  { level: 1, jade: 80, fame: 10 },
  { level: 3, jade: 180, fame: 25 },
  { level: 5, jade: 320, fame: 45 },
]
export const gradeOf = (d, key) => d.grades[key] ?? 0
export function effect(key, stat, level, grade) {
  const [base, step] = manuals[key].rates[stat]
  return level * (base + grade * step)
}
export const bookBonus = (d, key, stat) => effect(key, stat, d.books[key], gradeOf(d, key))

export function promoteManual(s, d, key) {
  if (!skills.includes(key) || !s.roster.includes(d)) return false
  const grade = gradeOf(d, key)
  const price = promotions[grade]
  if (!price || d.books[key] < price.level || s.jade < price.jade || s.fame < price.fame) return false
  s.jade -= price.jade
  s.fame -= price.fame
  d.grades[key] = grade + 1
  return true
}

export function leadWith(d, key) {
  if (d.mainBook === key || (key !== null && (!skills.includes(key) || !d.books[key]))) return false
  d.mainBook = key
  return true
}

// Metal → Water → Wood → Fire → Earth → Metal. Two steps forward overcomes.
export const cycle = ['sword', 'tide', 'growth', 'flame', 'earth']
export const feeds = (key) => cycle[(cycle.indexOf(key) + 1) % 5]
export const counters = (key) => cycle[(cycle.indexOf(key) + 2) % 5]
const trials = ['earth', 'growth', 'tide', 'flame', 'earth', 'flame', 'sword', 'tide', 'growth', 'sword']
const factions = ['growth', 'sword', 'flame', 'growth', 'tide', 'flame']
export const trialBook = (stage) => trials[stage] ?? null
export const worldBook = (place) => factions[place] ?? null

// Two directed links: vanguard to centre and centre to rear. No automatic
// lead is assigned on loading an old save or learning a new passive.
export function resonance(party, enemy) {
  const books = party.map((d) => d.mainBook)
  const force = party.map((d, i) => (books[i] ? d.books[books[i]] + gradeOf(d, books[i]) * 2 : 0))
  const links = books.slice(0, 2).map((left, i) => {
    const right = books[i + 1]
    if (!left || !right) return 0
    const total = force[i] + force[i + 1]
    if (feeds(left) === right) return 12 + total * 2
    if (counters(left) === right) return -8 - total
    return 0
  })
  const duels = books.map((key, i) => {
    if (!key || !enemy) return 0
    const amount = 12 + force[i] * 3
    return counters(key) === enemy ? amount : counters(enemy) === key ? -amount : 0
  })
  const bonus = links[0] + links[1] + duels[0] + duels[1] + duels[2]
  return { books, enemy, links, duels, bonus }
}

export function validateManuals(d, count) {
  if (d.books.flame === undefined) d.books.flame = 0
  if (d.books.tide === undefined) d.books.tide = 0
  if (d.grades === undefined) d.grades = {}
  if (d.mainBook === undefined) d.mainBook = null
  if (
    !skills.every((key) => count(d.books[key], 5)) ||
    !d.grades ||
    typeof d.grades !== 'object' ||
    Array.isArray(d.grades) ||
    (d.mainBook !== null && (!skills.includes(d.mainBook) || !d.books[d.mainBook]))
  )
    throw Error()
  for (const [key, grade] of Object.entries(d.grades)) {
    if (
      !skills.includes(key) ||
      !count(grade, promotions.length) ||
      (grade > 0 && d.books[key] < promotions[grade - 1].level)
    )
      throw Error()
  }
}
