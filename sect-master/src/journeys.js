import { journeyText as x, item, jobsText, v4 as v, escapeHTML as esc } from './copy.js'
import { face, button, panel } from './ui.js'
import { icon } from './icons.js'
import { nameOf } from './lineage.js'
import { harvest } from './game.js'
import { affinityOf, rootOf, materials } from './roots.js'
import { formEffect, formOf, forms } from './artifice.js'
import { outingPlan, richSite, haul } from './outings.js'

export const tile = (i) => `<span class="artifact supply-art" aria-hidden="true" style="${panel(i, 3, 3)}"></span>`
// The painted row boundaries sit at 388 and 798 px in the 1254 px source.
// Inset the visible square on each side of the seam to prevent colour bleed.
export function relic(i) {
  const [top, h] = [
    [0, 388],
    [388, 410],
    [798, 456],
  ][Math.floor(i / 3)]
  const span = Math.min(418, h) - 6
  const x = (i % 3) * 418 + (418 - span) / 2
  const y = top + (h - span) / 2
  const offset = (n) => (n * 100) / (1254 - span)
  return `<span class="artifact relic-art" aria-hidden="true" style="background-size:${125400 / span}%;background-position:${offset(x)}% ${offset(y)}%"></span>`
}
export const materialArt = (k) => tile(4 + materials.indexOf(k))
export const affinityText = (id) => {
  const { material, form } = affinityOf(id)
  return x.origin(x.roots[rootOf(id)], item[material], x.forms[form])
}

const number = (stat, n) => n + (stat === 'chance' ? '%' : '')
export function effectLine(id, form, compact = false) {
  const { stat, value, matches } = formEffect(id, form)
  const amount = number(stat, value)
  if (compact) return x.stat[stat] + ' +' + amount
  const boost = matches
    ? `<small>${x.rootGain(x.roots[rootOf(id)], '+' + number(stat, forms[form].base), '+' + amount)}</small>`
    : ''
  return `<span class="form-effect">${x.formDescription(x.forms[form], x.units[stat], amount)}${boost}</span>`
}

export function rootPanel(d) {
  const { form, material } = affinityOf(d.id)
  const worn = formOf(d) === form
  const { stat, value } = formEffect(d.id, form)
  return `<div class="root-band">${materialArt(material)}<span class="grow"><b>${affinityText(d.id)}</b><small>${x.formDescription(worn ? x.active : x.wearing(x.forms[form]), x.units[stat], number(stat, value))}</small></span>${button('prepare', d.trip ? x.changeTrip : x.toGather)}</div>`
}

export function stockRow(s, selected = '') {
  const { stock } = outingPlan(s)
  const rich = richSite(s)
  return `<div class="supply-row" role="group" aria-label="${selected ? x.gatherLabel : x.owned}">${materials
    .map((k) => {
      const action = (selected ? 'site:' : 'outings:') + k
      const active = selected ? `aria-pressed="${selected === k}"` : ''
      return `<button type="button" class="supply" data-act="${action}" ${active}>${materialArt(k)}
      ${rich === k ? `<i>${x.bounty}</i>` : ''}<b>${item[k]}</b>
      <small>${v.shortAmount(s[k])}${stock[k] ? `<strong> +${stock[k]}</strong>` : ''}</small></button>`
    })
    .join('')}</div>`
}

export function tripLink(s) {
  const rich = richSite(s)
  const count = s.roster.filter((d) => d.trip).length
  return button(
    'outings',
    relic(8) +
      `<span class="grow"><b>${x.go}</b><small>${x.forecast(count, item[rich])}</small></span>` +
      icon('more'),
    'trip-link'
  )
}

export function tripNotice(s, d) {
  if (!d.trip) return ''
  return `<div class="out-duty"><span class="grow"><b>${x.quarry(x.sites[d.trip], item[d.trip])} · ${x.coming(haul(s, d).total)}</b><small>${x.shift(jobsText[d.job])} · ${x.endTrip}</small></span>${button('recall:' + d.id, x.recall)}</div>`
}

export function travelOptions(s, material, focus = null) {
  return {
    material: materials.includes(material) ? material : richSite(s),
    focus,
    away: false,
    page: 0,
    query: '',
  }
}

export function candidates(s, view) {
  const { material, query, away, focus, page: requested } = view
  const choices = s.roster.filter((d) => (!away || d.trip) && (!query || nameOf(d.id).includes(query)))
  const rows = choices.map((d) => ({ d, estimate: haul(s, d, material) }))
  // Keep a dispatched disciple in place so the next tap can't hit somebody else.
  rows.sort((a, b) => Number(b.d.id === focus) - Number(a.d.id === focus) || b.estimate.total - a.estimate.total)
  const pages = Math.max(1, Math.ceil(rows.length / 8))
  const page = Math.max(0, Math.min(requested, pages - 1))
  return { page, pages, rows: rows.slice(page * 8, page * 8 + 8) }
}

function missedIncome(s, d, material) {
  const key = { train: 'xp', farm: 'herb', trade: 'jade', patrol: 'fame' }[d.job]
  const regular = harvest(s, { ...d, trip: undefined })
  const loss = regular[key] - harvest(s, { ...d, trip: material })[key]
  return loss > 0 ? x.skip(jobsText[d.job], item[key], loss) : jobsText[d.job]
}
function crewRow(s, { d, estimate }, material) {
  const { base, rich, root, bow, seal, total } = estimate
  const same = d.trip === material
  const bonus = [
    x.base(base),
    rich ? x.rich(rich) : '',
    root ? x.affinity(root) : '',
    bow ? x.ranged(bow) : '',
    seal ? x.sealBonus(seal) : '',
  ]
    .filter(Boolean)
    .join(' · ')
  const order = same ? 'recall:' : 'dispatch:'
  const label = same ? x.recall : d.trip ? x.redirect : x.dispatch
  const duty = d.trip ? x.current(item[d.trip], haul(s, d).total) : missedIncome(s, d, material)
  return `<div class="crew-member${same ? ' underway' : ''}">
    ${face(d.id)}
    <span class="grow"><b>${nameOf(d.id)} <em>${x.roots[rootOf(d.id)]}</em></b>
    <small>${duty}${d.trip ? ' · ' + x.shift(jobsText[d.job]) : ''}</small>
    <small class="haul-detail">${bonus}</small></span>
    <span class="crew-action"><b>${item[material]} +${total}</b>${button(order + d.id, label, same ? '' : 'primary')}${d.trip && !same ? button('recall:' + d.id, x.recall, 'recall') : ''}</span>
  </div>`
}

function previousCrew(s) {
  const { stock, travelers } = outingPlan(s, true)
  if (!travelers.length) return ''
  const names = travelers.slice(0, 3).map((t) => nameOf(t.id))
  const items = materials
    .filter((k) => stock[k])
    .map((k) => x.current(item[k], stock[k]))
    .join(' · ')
  return `<div class="repeat-crew"><span class="grow"><b>${x.lastCrew(names, travelers.length)}</b><small>${items}</small></span>
    ${button('repeatCrew', x.repeat)}</div>`
}

export function journeySheet(s, view) {
  const { material, away, query } = view
  const { rows, pages, page } = candidates(s, view)
  const count = s.roster.filter((d) => d.trip).length
  const instructions = count ? x.expectedStock : x.gatherHint
  const filter = `<form class="crew-filters">
    ${button('crew:all', x.crew, !away ? 'on' : '') + button('crew:away', x.totalOut(count), away ? 'on' : '')}
    <input type="search" id="query" maxlength="8" aria-label="${x.crewSearch}" placeholder="${v.search}" value="${esc(query)}"><button>${v.searchGo}</button>
  </form>`
  const paging =
    pages > 1
      ? `<div class="line roster-paging">${button('travelPage:-1', v.prev, '', page === 0)}${v.pager(page + 1, pages)}${button('travelPage:1', v.next, '', page === pages - 1)}</div>`
      : ''
  const group = rows.length
    ? rows.map((row) => crewRow(s, row, material)).join('')
    : `<p>${away && !count ? x.empty : v.noCandidate}</p>`
  return {
    page,
    content: `<div class="gathering">
    <div class="line"><b>${x.owned}</b><small>${instructions}</small></div>
    ${stockRow(s, material)}
    <div class="site-info"><b>${x.quarry(x.sites[material], item[material])}</b><small>${x.uses[material]}</small></div>
    <p>${x.tripHelp}</p>${count || away || query ? '' : previousCrew(s)}${filter}${group}${paging}
  </div>`,
  }
}

export function tripRecap({ travelers }) {
  if (!travelers.length) return ''
  const list = travelers
    .map(({ id, material, total }) => `<small>${x.details(nameOf(id), item[material], total)}</small>`)
    .join('')
  return `<details class="delivery"${travelers.length <= 3 ? ' open' : ''}><summary>${x.backHome(travelers.length)}</summary><div>${list}</div></details>`
}
