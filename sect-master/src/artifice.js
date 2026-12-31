// Equipment tier stays in the original weapon/charm counters. Quality and
// rolled affixes belong to the physical piece and survive every temper.
export const slots = ['weapon', 'charm']
export const recipes = {
  breeze: { slot: 'weapon', art: 0, shop: 0, polish: 0, cost: { jade: 75 } },
  frost: { slot: 'weapon', art: 1, shop: 1, polish: 1, cost: { jade: 75, herb: 12, ore: 1 }, gift: ['xp', 4] },
  phoenix: {
    slot: 'weapon',
    art: 2,
    shop: 2,
    polish: 2,
    cost: { jade: 140, ore: 3, pill: 1 },
    gift: ['power', 24],
  },
  bronze: { slot: 'charm', art: 3, shop: 1, polish: 0, cost: { ore: 2 } },
  lotus: { slot: 'charm', art: 4, shop: 1, polish: 1, cost: { jade: 50, herb: 24, ore: 1 }, gift: ['herb', 6] },
  moon: { slot: 'charm', art: 5, shop: 2, polish: 2, cost: { jade: 100, ore: 3, pill: 1 }, gift: ['chance', 4] },
}
const basic = { weapon: 'breeze', charm: 'bronze' }
export const tierPower = { weapon: 26, charm: 58 }
export const qualityPower = [0, 6, 14, 25, 40]
export const traitCounts = [1, 1, 2, 2, 3]
// Minimum, increase per quality step, random spread (inclusive).
const traitRanges = {
  power: [5, 5, 4],
  xp: [1, 1, 1],
  herb: [1, 1, 2],
  jade: [3, 2, 3],
  fame: [1, 1, 1],
  chance: [1, 1, 1],
}

export function odds(s, recipe) {
  const heat = s.estates.forge + recipes[recipe].polish
  return [50 - 7 * heat, 32 - 2 * heat, 14 + 3 * heat, 4 + 4 * heat, 2 * heat]
}

export function traitRange(key, quality) {
  const [base, step, width] = traitRanges[key]
  const low = base + quality * step
  return [low, low + width]
}

function rollItem(s, recipe, random) {
  let roll = random() * 100
  const quality = odds(s, recipe).findIndex((weight) => (roll -= weight) < 0)
  const pool = Object.keys(traitRanges)
  const traits = []
  while (traits.length < traitCounts[quality]) {
    const [key] = pool.splice(Math.floor(random() * pool.length), 1)
    const [low, high] = traitRange(key, quality)
    traits.push([key, low + Math.floor(random() * (high - low + 1))])
  }
  return { recipe, quality, traits }
}

// A pre-update item has its exact old power and no invented random bonuses.
export function equipped(d, slot) {
  if (!d[slot]) return null
  return d.gear?.[slot] ?? { recipe: basic[slot], quality: 0, traits: [] }
}

export function itemBonus(item, key) {
  if (!item) return 0
  const gift = recipes[item.recipe].gift
  let value = key === 'power' ? qualityPower[item.quality] : 0
  if (gift && gift[0] === key) value += gift[1]
  for (const [stat, n] of item.traits) if (key === stat) value += n
  return value
}

export function gearBonus(d, key) {
  return d.gear ? itemBonus(d.gear.weapon, key) + itemBonus(d.gear.charm, key) : 0
}

export function gearOrder(s, d, recipe, temper = false) {
  if (!Object.hasOwn(recipes, recipe)) return null
  const { slot, shop, cost } = recipes[recipe]
  const level = d[slot]
  if (temper && (!level || equipped(d, slot).recipe !== recipe)) return null
  const kind = temper ? 'temper' : level ? 'reroll' : 'craft'
  const required = temper ? (slot === 'charm' ? level + 1 : 0) : Math.max(shop, level ? 1 : 0)
  const price = temper ? (slot === 'weapon' ? { jade: 75 * (level + 1) } : { ore: 2 * (level + 1) }) : cost
  let blocked = ''
  if (d.gear?.pending) blocked = 'pending'
  else if (temper && level >= 5) blocked = 'max'
  else if (s.estates.forge < required) blocked = 'shop'
  else if (Object.entries(price).some(([key, n]) => s[key] < n)) blocked = 'cost'
  return { id: d.id, recipe, slot, level, kind, price, required, blocked }
}

// Payment and the roll happen together, only after the player confirms.
// A reroll is persisted separately until the player explicitly selects a piece.
export function smith(s, d, order, random = Math.random) {
  if (!order || order.blocked || order.id !== d.id || !s.roster.includes(d)) return false
  const now = gearOrder(s, d, order.recipe, order.kind === 'temper')
  if (!now || now.blocked || now.kind !== order.kind || now.level !== order.level) return false
  const { slot, recipe, price, kind } = now
  const item = kind === 'temper' ? null : rollItem(s, recipe, random)
  for (const [key, n] of Object.entries(price)) s[key] -= n
  if (kind === 'temper') d[slot]++
  else {
    d.gear ??= {}
    if (kind === 'craft') {
      d[slot] = 1
      d.gear[slot] = item
    } else d.gear.pending = item
  }
  return true
}

export function choosePiece(d, useNew) {
  const offer = d.gear?.pending
  if (!offer || typeof useNew !== 'boolean') return false
  const slot = recipes[offer.recipe].slot
  if (useNew) d.gear[slot] = offer
  delete d.gear.pending
  return true
}

export function raiseGear(s, d, slot) {
  const current = equipped(d, slot)
  return smith(s, d, gearOrder(s, d, current?.recipe ?? basic[slot], Boolean(current)))
}

export function validateGear(d, count) {
  if (d.gear === undefined) return
  if (!d.gear || typeof d.gear !== 'object' || Array.isArray(d.gear)) throw Error()
  for (const [key, item] of Object.entries(d.gear)) {
    if (!item || typeof item.recipe !== 'string' || !Object.hasOwn(recipes, item.recipe)) throw Error()
    const { slot } = recipes[item.recipe]
    if (
      (key !== 'pending' && key !== slot) ||
      !d[slot] ||
      !count(item.quality, qualityPower.length - 1) ||
      !Array.isArray(item.traits) ||
      item.traits.length !== traitCounts[item.quality]
    )
      throw Error()
    const seen = new Set()
    for (const entry of item.traits) {
      if (!Array.isArray(entry) || entry.length !== 2) throw Error()
      const [stat, n] = entry
      if (typeof stat !== 'string' || !Object.hasOwn(traitRanges, stat) || seen.has(stat)) throw Error()
      const [low, high] = traitRange(stat, item.quality)
      if (!count(n, high) || n < low) throw Error()
      seen.add(stat)
    }
  }
}
