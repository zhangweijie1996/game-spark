// Stable IDs mirror the original eight roots and the nine named characters.
// Procedural recruits use the same roll for their profile and their actual affinity.
const born = ['metal', 'wood', 'fire', 'ice', 'earth', 'fire', 'wood', 'wind', 'thunder']
export const affinities = {
  metal: { material: 'ore', form: 'sword' },
  wood: { material: 'timber', form: 'bow' },
  water: { material: 'iceJade', form: 'fan' },
  fire: { material: 'ember', form: 'saber' },
  earth: { material: 'ore', form: 'spear' },
  wind: { material: 'stardust', form: 'bow' },
  ice: { material: 'iceJade', form: 'sword' },
  thunder: { material: 'stardust', form: 'spear' },
}
const roots = ['metal', 'wood', 'water', 'fire', 'earth', 'wind', 'ice', 'thunder']
export const variantOf = (id) => (id * 48271) % 2147483647
export const rootOf = (id) => born[id] ?? roots[Math.floor(variantOf(id) / 7) % roots.length]
export const affinityOf = (id) => affinities[rootOf(id)]
export const materials = ['ore', 'ember', 'timber', 'iceJade', 'stardust']
export const emptyStock = () => Object.fromEntries(materials.map((k) => [k, 0]))

// A trip overrides, but never overwrites, the regular assignment.
export const dutyOf = (d) => (d.trip ? 'outing' : d.job)
