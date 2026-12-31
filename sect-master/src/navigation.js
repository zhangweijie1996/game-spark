// A frame contains the UI that opened the next sheet, never a copy of the save.
// Changes made to disciples and resources therefore survive a trip back.
export class MenuTrail {
  #parents = []
  #current

  get previous() {
    return this.#parents.at(-1)
  }

  visit(page, position) {
    const from = this.#current
    this.#current = page
    if (!from) return false

    // A different disciple is a new detail page. Picking a target in the
    // library, filtering the roster or selecting a map pin just repaints it.
    if (from.route === page.route && (page.route !== 'person' || from.selected === page.selected)) return false
    // A fresh encounter replaces the single combat record in the game.
    if (page.route === 'battle' || page.route === 'result')
      this.#parents = this.#parents.filter((entry) => entry.route !== 'result')
    // Playback and completed confirmations must never be replayed by Back.
    if (!['battle', 'inherit', 'ascend'].includes(from.route)) this.#parents.push({ ...from, ...position })
    return true
  }

  back() {
    this.#current = this.#parents.pop()
    return this.#current
  }

  // After a long retreat or ascension, keep the menus that still make sense.
  refresh(roster) {
    this.#parents = this.#parents.filter(({ route, selected }) => {
      if (['summary', 'event', 'result'].includes(route)) return false
      return (
        !['person', 'arts', 'book', 'relations', 'foundry', 'manual'].includes(route) ||
        roster.some((d) => d.id === selected)
      )
    })
  }

  clear() {
    this.#parents.length = 0
    this.#current = undefined
  }
}
