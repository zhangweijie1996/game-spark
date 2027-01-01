import { ageOf, lifespan, nameOf } from './lineage.js'
import { capacity, jobs, maxRank, need, strength, canAdvance, brewCost } from './game.js'
import { escapeHTML as esc, jobsText, realm, ui as t, v4 as v, item, journeyText as x } from './copy.js'
import { button, face } from './ui.js'
import { icon } from './icons.js'
import { dutyOf } from './roots.js'
import { haul } from './outings.js'

export function rosterOptions(mode = '', duty = 'all') {
  const sort = mode === 'party' || mode === 'teacher' ? 'power' : 'join'
  return { mode, duty, sort, filter: 'all', query: '', page: 0, bulk: false }
}

function paginate(list, requested, size) {
  const pages = Math.max(1, Math.ceil(list.length / size))
  const page = Math.max(0, Math.min(requested, pages - 1))
  return { page, pages, rows: list.slice(page * size, (page + 1) * size) }
}

// The shortcut only mounts the portraits the player can see, even for a full hall.
export function directoryPage(roster, requested) {
  return paginate(roster, requested, 3)
}

export function directoryContent({ rows, page, pages }) {
  const portraits = rows
    .map((d) => {
      const ready = canAdvance(d)
      return button(
        'person:' + d.id,
        `<span class="ring" style="--percent:${(100 * d.xp) / need(d)}%">${face(d.id)}</span>
      <span class="directory-name"><b>${nameOf(d.id)}</b><small>${d.trip ? x.toSite(item[d.trip], d.monthlyTrip) : ready ? t.pending : jobsText[d.job]}</small></span>`,
        ready ? 'directory-person ripe' : 'directory-person'
      )
    })
    .join('')
  if (pages === 1) return portraits
  return (
    portraits +
    `<div class="directory-paging">
    <button data-act="directoryPage:-1" aria-label="${v.prev}" ${page === 0 ? 'disabled' : ''}>${icon('back')}</button>
    <small aria-live="polite">${page + 1}/${pages}</small>
    <button data-act="directoryPage:1" aria-label="${v.next}" ${page === pages - 1 ? 'disabled' : ''}>${icon('more')}</button>
  </div>`
  )
}

function groupsByDuty(roster) {
  const groups = Object.fromEntries(jobs.map((job) => [job, []]))
  for (const d of roster) (groups[dutyOf(d)] ??= []).push(d)
  return groups
}

export function mountainDuties(roster) {
  const groups = groupsByDuty(roster)
  return jobs
    .map((job) => groups[job][0])
    .filter(Boolean)
    .map(({ id, job }) => ({ id, job }))
}

// Recompute from each disciple's assignment, not their natural aptitude.
// Candidate pickers retain their flat ranking and never affect the main roster.
export function rosterResults(s, selected, { mode, duty, filter, query, sort }) {
  const student = mode === 'teacher' ? s.roster.find((d) => d.id === selected) : null
  const matches = s.roster.filter((d) => {
    if (query && !nameOf(d.id).includes(query)) return false
    if (student && (d.id === selected || d.post < 1 || d.rank <= student.rank)) return false
    if (mode === 'friend' && (d.id === selected || d.peer !== null)) return false
    return (
      filter === 'all' ||
      filter === dutyOf(d) ||
      filter === String(d.post) ||
      (filter === 'ready' && canAdvance(d))
    )
  })
  if (sort === 'power') matches.sort((a, b) => strength(b) - strength(a))
  if (sort === 'age') matches.sort((a, b) => lifespan(a) - ageOf(s, a) - (lifespan(b) - ageOf(s, b)))
  const groups = groupsByDuty(matches)
  const list = mode ? matches : duty === 'all' ? Object.values(groups).flat() : (groups[duty] ?? [])
  return { groups, list, total: matches.length }
}

const dutyArt = { train: 'arena', farm: 'herb', trade: 'jade', patrol: 'fame', outing: 'journey' }
function dutyTabs(duty, groups, total) {
  const choices = ['all', ...jobs, ...(groups.outing || duty === 'outing' ? ['outing'] : [])]
    .map((job) => {
      const all = job === 'all'
      const text = all ? v.allDuties : jobsText[job]
      const count = all ? total : (groups[job]?.length ?? 0)
      return `<button type="button" data-act="duty:${job}" aria-pressed="${job === duty}">
      ${text}<b>${count}</b></button>`
    })
    .join('')
  return `<div class="duty-tabs${groups.outing || duty === 'outing' ? ' with-outings' : ''}" role="group" aria-label="${v.duties}">${choices}</div>`
}

function rosterRow(s, m, { mode, sort }) {
  const title = s.master === m.id ? t.master : s.heir === m.id ? v.heir : v.posts[m.post]
  const progress =
    sort === 'age'
      ? v.life(ageOf(s, m), lifespan(m))
      : m.rank === maxRank
        ? t.max
        : canAdvance(m)
          ? t.pending
          : m.xp + '/' + need(m)
  return button(
    (mode ? 'select:' : 'person:') + m.id,
    `${face(m.id)}<span class="grow"><b>${nameOf(m.id)} · ${realm(m)}</b>
    <small>${title} · ${m.trip ? x.current(item[m.trip], haul(s, m).total, m.monthlyTrip) + ' · ' : mode ? jobsText[m.job] + ' · ' : ''}${t.power} ${strength(m)}</small>
    <span class="bar"><i style="width:${(100 * m.xp) / need(m)}%"></i></span></span><em>${progress}</em>${icon('more')}`,
    'row'
  )
}

function pageGroups(s, rows, view, groups) {
  const member = (m) => rosterRow(s, m, view)
  if (view.mode) return rows.map(member).join('')
  const onPage = groupsByDuty(rows)
  return Object.keys(onPage)
    .filter((job) => onPage[job].length)
    .map(
      (job) => `<section class="duty-group" aria-labelledby="duty-${job}">
    <h3 class="duty-title" id="duty-${job}">${icon(dutyArt[job])}${jobsText[job]}<small>${v.dutyCount(groups[job].length)}</small></h3>
    ${onPage[job].map(member).join('')}
  </section>`
    )
    .join('')
}

function switchButton(action, label, on, hint = '') {
  return `<button type="button" class="rise-switch" role="switch" aria-checked="${on}" data-act="${action}"${hint ? ` title="${hint}"` : ''}>${label}<span aria-hidden="true"></span></button>`
}

export function breakthroughTools(s, ready) {
  return `<div class="rise-tools">
    ${button('breakthroughs', icon('pill') + v.riseCount(ready), 'rise-open', !ready)}
    ${switchButton('edict', v.autoSwitch, s.edict, v.autoHint)}
  </div>`
}

export function breakthroughSheet(s, { plan, refine, view }) {
  const { steps, ready, pills, herbs, brewed, missing } = plan
  const count = steps.length
  const first = steps.slice(0, 3)
  const scope = view
    ? v.riseRoster(view.duty === 'all' ? v.allDuties : jobsText[view.duty], v.posts[view.filter], view.query)
    : v.riseSect
  const names = v.riseExtra(
    first.map((step) => nameOf(step.id)),
    count > first.length ? count : 0
  )
  return `<div class="rise-preview">
    <div class="rise-banner">
      <div><h3>${v.riseQuota(count, ready)}</h3>${count ? `<small>${names}</small>` : ''}</div>
      <div class="rise-faces">${first.map(({ id }) => face(id)).join('')}</div>
    </div>
    <p>${esc(scope)}${v.riseHint}</p>
    <div class="line rise-options">
      ${switchButton('refine', v.useHerbs, refine)}
      <small>${t.pricePill(brewCost(s))}</small>
    </div>
    <div class="rise-ledger">
      <div>${icon('pill')}<span>${v.risePills}</span><b>${v.fromStock(pills, s.pill)}</b></div>
      <div>${icon('herb')}<span>${v.riseHerbs}</span><b>${v.fromStock(herbs, s.herb)}</b></div>
    </div>
    ${count ? `<p>${v.riseBrew(brewed, pills + brewed)}</p>` : ''}
    ${missing ? `<p class="rise-short">${v.riseShort(ready - count, missing)}</p>` : ''}
    ${count > first.length ? `<details class="rise-list"><summary>${v.riseList(count)}</summary><p tabindex="0">${v.riseNames(steps.map((step) => nameOf(step.id)))}</p></details>` : ''}
    <div class="actions">${button('back', t.cancel)}${button('applyBreakthroughs', count ? v.riseConfirm(count) : v.needMore, 'primary', !count)}</div>
  </div>`
}

export function rosterSheet(s, selected, view) {
  const { mode, duty, filter, sort, query, bulk } = view
  const heading =
    mode === 'teacher' ? v.mentor : mode === 'friend' ? v.friend : mode === 'party' ? v.troops : t.status
  const { groups, list, total } = rosterResults(s, selected, view)
  const { page, pages, rows } = paginate(list, view.page, 10)
  const filters = [
    ['all', mode ? v.all : v.allRanks],
    ['ready', t.pending],
    ...(mode ? Object.entries(jobsText) : []),
    ...Object.entries(v.posts),
  ]
  const order = [
    ['join', v.byJoin],
    ['power', v.byPower],
    ['age', v.byAge],
  ]
  const options = (choices, value) =>
    choices
      .map(([key, label]) => `<option value="${key}" ${value === key ? 'selected' : ''}>${label}</option>`)
      .join('')
  const tools = mode
    ? ''
    : `<div class="line roster-tools"><b class="full-cap">${t.cap(s.roster.length, capacity(s))}</b><b class="short-cap" aria-label="${t.cap(s.roster.length, capacity(s))}">${s.roster.length}/${capacity(s)}</b>
    ${button('bulk', v.batch, bulk ? 'on' : '')}${button('gate', t.recruitNow, 'primary')}</div>
    ${dutyTabs(duty, groups, total)}`
  const search = `<form class="filters">
    <select id="filter" aria-label="${mode ? v.all : v.allRanks}">${options(filters, filter)}</select>
    <select id="sort" aria-label="${v.byJoin}">${options(order, sort)}</select>
    <input type="search" maxlength="8" id="query" value="${esc(query)}" placeholder="${v.search}" aria-label="${v.search}">
    <button>${v.searchGo}</button></form>`
  const assignable = list.filter((d) => !d.trip).length
  const assignment =
    bulk && !mode
      ? `<p>${v.count(assignable)} · ${v.batchHint}${assignable < list.length ? x.paused : ''}</p>
    <div class="actions mini">${[...jobs, 'auto'].map((k) => button('assign:' + k, jobsText[k] ?? v.match, '', !assignable)).join('')}</div>`
      : ''
  const members = rows.length ? pageGroups(s, rows, view, groups) : `<p>${mode ? v.noCandidate : v.empty}</p>`
  const paging =
    pages > 1
      ? `<div class="line roster-paging">${button('page:-1', v.prev, '', page === 0)}${v.pager(page + 1, pages)}${button('page:1', v.next, '', page === pages - 1)}</div>`
      : ''
  const rise = mode ? '' : breakthroughTools(s, list.filter(canAdvance).length)
  const content = tools + search + rise + assignment + `<div class="list">${members}</div>` + paging
  return { heading, content, page }
}
