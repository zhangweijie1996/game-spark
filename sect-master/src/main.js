import {
  identity,
  nameOf,
  ageOf,
  lifespan,
  canAscend,
  estateKeys,
  relate,
  ascend,
  promote,
  succeed,
  nextPost,
  previewPath,
  confirmPath,
  switchFee,
  trace,
} from './lineage.js'
import {
  opposing,
  sites,
  defence,
  invasion,
  envoy,
  secret,
  resolveOmen,
  construction,
  trainPet,
} from './jianghu.js'
import { MenuTrail } from './navigation.js'
import {
  directoryPage,
  directoryContent,
  mountainDuties,
  rosterOptions,
  rosterResults,
  rosterSheet,
  breakthroughTools,
  breakthroughSheet,
} from './roster.js'
import { firstTrialLesson } from './tutorial.js'
import atlas from '../assets/world.webp'
import encounter from '../assets/dragon.webp'
import sentinel from '../assets/sentinel.webp'
import opponents from '../assets/trials.webp'
import crane from '../assets/crane.webp'
import homecoming from '../assets/return.webp'
import stories from '../assets/tales.webp'
import frontiers from '../assets/frontiers.webp'
import artifacts from '../assets/artifacts.webp'
import arms from '../assets/arms.webp'
import relics from '../assets/relics.webp'
import estates from '../assets/estates.webp'
import { button, face, panel } from './ui.js'
import { gearOrder, equipped, recipes, smith, choosePiece, forms, formOf } from './artifice.js'
import { dutyOf, affinityOf, materials } from './roots.js'
import { dispatch, recall, haul, repeatCrew, changeDuration } from './outings.js'
import {
  affinityText,
  rootPanel,
  stockRow,
  travelOptions,
  crewMatches,
  retreatNotice,
  journeySheet,
  tripLink,
  tripNotice,
  tripRecap,
} from './journeys.js'
import { mapEstates, workshopList, petOptions, estateSheet } from './estates.js'
import { gradeOf, leadWith, promoteManual, worldBook } from './manuals.js'
import {
  gearLinks,
  forgeLink,
  foundry,
  smithSheet,
  bookList,
  manualSheet,
  studySheet,
  tacticsLink,
  tactics,
  outcome,
} from './studio.js'
import {
  newGame,
  readSave,
  jobs,
  buildings,
  resources,
  intake,
  retreat,
  need,
  capacity,
  price,
  siteCap,
  recruitCost,
  gateVisitors,
  gateNotables,
  visitorCost,
  refreshVisitors,
  canAdvance,
  planBreakthroughs,
  performBreakthroughs,
  upgrade,
  learn,
  brew,
  renown,
  brewCost,
  advanceCost,
  chance,
  strength,
  partyPower,
  formationPower,
  expedition,
  target,
  monthly,
  harvest,
  choices,
  affordable,
  nextMonth,
  resolveEvent,
  advance,
  recruit,
  trial,
  maxRank,
} from './game.js'
import {
  escapeHTML as esc,
  ui as t,
  tutorial as guide,
  v4 as v,
  places,
  item,
  books,
  studio as u,
  journeyText as x,
  jobsText,
  date,
  season,
  tier,
  realm,
  trials,
  enemies,
  tales,
} from './copy.js'
import { icon, menuIcon, horizon } from './icons.js'
import { stageDuel } from './combat.js'
import { animateMountain } from './mountain.js'
import mountain from '../assets/mountain.webp'
import portraits from '../assets/disciples.webp'
import { decodeSound, offerReload } from '../../shared/media.ts'
import { GameAudio } from './sound.js'
import mountainMusic from '../assets/lotus-pond.flac'
import duelMusic from '../assets/dragon-dance.flac'
import effects from '../assets/sect-sounds.flac'

const key = 'sect-master.v4'
const sheet = document.querySelector('#sheet'),
  hud = document.querySelector('#hud'),
  notice = document.querySelector('#notice')
const view = document.querySelector('#view'),
  picker = document.querySelector('#import')
const pan = document.querySelector('#pan'),
  hills = document.querySelector('#hills')
const shortMotion = matchMedia('(prefers-reduced-motion: reduce)')
let s = newGame(),
  storageError = false,
  unreadable = false,
  selected = 0,
  slot = 0,
  screen = '',
  result,
  recap,
  imported,
  pathChoice,
  riseOrder,
  smithChoice,
  studyGrade = false,
  gearSlot = 'weapon',
  weaponForm = 'sword',
  activeEstate,
  newEstate,
  travel,
  manualKey = 'sword',
  worldMatch = false
let toastClock, playback
const menus = new MenuTrail()
const guideKey = key + '.hideTutorial'
const plotsKey = key + '.hidePlots'
let hidePlots = false,
  hideTutorial = false,
  lesson
try {
  const raw = localStorage.getItem(key) ?? localStorage.getItem('sect-master.v1')
  if (raw) {
    try {
      s = readSave(raw)
    } catch {
      unreadable = true
    }
  }
  hideTutorial = localStorage.getItem(guideKey) === '1'
  hidePlots = localStorage.getItem(plotsKey) === '1'
} catch {
  storageError = true
}

selected = s.roster[0].id
let locationId = 6,
  report,
  rosterView = rosterOptions(),
  rosterBookmark,
  mountainView,
  directoryOpen = false,
  directoryIndex = 0,
  directoryMember = null
document.documentElement.style.setProperty('--atlas', `url("${atlas}")`)
document.documentElement.style.setProperty('--encounter', `url("${encounter}")`)
for (const [key, url] of Object.entries({
  sentinel,
  opponents,
  crane,
  homecoming,
  stories,
  frontiers,
  artifacts,
  arms,
  relics,
  estates,
})) {
  document.documentElement.style.setProperty('--' + key, `url("${url}")`)
}
hills.onerror = () => offerReload(mountain)
hills.src = mountain
document.documentElement.style.setProperty('--faces', `url("${portraits}")`)
document.documentElement.style.setProperty('--scene', `url("${mountain}")`)
const pre = new Image()
pre.onerror = () => offerReload(portraits)
pre.src = portraits
const markers = {
  hall: [53, 26],
  library: [23, 42],
  furnace: [81, 42],
  arena: [49, 57],
  garden: [26, 76],
  gate: [74, 77],
}
const nav = ['roster', 'build', 'world', 'journey', 'history']
const names = { ...t, ...v, ...u.routes, ...Object.fromEntries(buildings.map((k) => [k, places[k][0]])) }

const amounts = (values, sign = true) =>
  Object.entries(values)
    .filter(([, v]) => v)
    .map(([k, v]) => `<span class="amt">${item[k]} ${sign && v > 0 ? '+' : ''}${v}</span>`)
    .join('')

const cost = (k, v) => `<span class="cost ${s[k] < v ? 'poor' : ''}">${icon(k)}${v}</span>`

function opponent(stage, place) {
  if (place !== undefined && place !== 4) {
    return `<div class="encounter-art frontier" aria-hidden="true" style="${panel(place, 3, 2)};--offset:${place < 3 ? '3%' : '83%'}"></div>`
  }
  return `<div class="encounter-art ${stage === 0 ? 'guardian' : stage === undefined ? 'dragon' : 'opponent'}" aria-hidden="true" style="${stage ? panel(stage - 1, 3, 3) : ''}"></div>`
}
function vista(place) {
  const [x, y] = {
    hall: [54, 13],
    garden: [24, 70],
    furnace: [81, 31],
    library: [23, 30],
    gate: [75, 65],
    arena: [49, 49],
  }[place]
  return `<span aria-hidden="true" class="vista" style="--x:${x}%;--y:${y}%"></span>`
}
const title = () => esc(s.title || t.sect)
function toast(text) {
  ;(sheet.open ? sheet : document.body).append(notice)
  notice.textContent = text
  notice.classList.add('show')
  clearTimeout(toastClock)
  toastClock = setTimeout(() => {
    notice.classList.remove('show')
    notice.textContent = ''
  }, 2000)
}
function save(message) {
  if (message) {
    s.log.unshift(date(s.month) + '    ' + message)
    s.log.length = Math.min(s.log.length, 60)
  }
  if (!unreadable) {
    try {
      localStorage.setItem(key, JSON.stringify(s))
      storageError = false
    } catch {
      storageError = true
    }
  }
  render()
}
const clips = { mountain: mountainMusic, duel: duelMusic, effects }
const Context = window.AudioContext ?? window.webkitAudioContext
const sound = new GameAudio(
  Context ? () => new Context() : null,
  (ctx, id) => decodeSound(ctx, clips[id]),
  syncAudio
)
const cueFor = {
  manual: 'page',
  library: 'page',
  history: 'page',
  page: 'page',
  brew: 'glass',
  gift: 'coins',
  hire: 'coins',
  refreshVisitors: 'page',
  recipe: 'page',
}
const impact = (counter) => sound.effect(counter ? 'hit' : 'slash')
function syncAudio() {
  const state = s.muted ? 'muted' : sound.status === 'on' && !s.music ? 'effects' : sound.status
  const retry = state === 'blocked' || state === 'failed'
  const waiting = state === 'idle' || s.muted || retry
  const label = retry ? t.listenAgain : waiting ? t.sound : t.mute
  const badge = hud.querySelector('[data-act="sound"]')
  if (badge) {
    badge.title = label
    badge.setAttribute('aria-label', label)
    badge.classList.toggle('quiet', waiting)
    badge.innerHTML =
      icon(s.muted || retry ? 'mute' : 'sound') + (waiting ? `<b>${retry ? t.listenAgain : t.soundOn}</b>` : '')
  }
  const panel = sheet.querySelector('.audio-panel')
  if (!panel) return
  panel.querySelector('[role="status"]').textContent = t.audioStatus[state]
  panel.querySelector('[data-act="sound"]').textContent = s.muted ? t.sound : t.mute
  panel.querySelector('[data-act="testSound"]').textContent = s.muted
    ? t.listenOn
    : retry
      ? t.listenAgain
      : t.listen
  const music = panel.querySelector('[data-act="music"]')
  music.textContent = s.music ? t.musicOff : t.musicOn
  music.disabled = s.muted
  const value = s.muted ? 0 : s.volume
  panel.querySelector('input').value = value
  panel.querySelector('output').textContent = value + '%'
}
function audioSettings() {
  return `<div class="audio-panel"><div class="line"><b role="status"></b>${button('testSound', t.listen, 'primary')}</div>
    <label>${t.volume}<input id="volume" type="range" min="0" max="100" step="1" aria-label="${t.volume}"><output></output></label>
    <div class="actions">${button('sound', t.sound)}${button('music', t.musicOff)}</div>
    <small>${t.audioHint}</small></div>`
}
function updateAudio(cue) {
  sound.activate(s, cue, true)
  save()
  syncAudio()
}

document.addEventListener('visibilitychange', () => sound.visibility(document.hidden, s))
window.addEventListener('pagehide', () => sound.visibility(true, s))
window.addEventListener('pageshow', () => sound.visibility(document.hidden, s))

function render() {
  if (!s.roster.some((d) => d.id === selected)) selected = s.roster[0].id
  const power = partyPower(s, s.party),
    required = target(s),
    complete = s.stage >= trials.length
  view.dataset.season = Math.floor(s.month / 3) % 4
  document.body.classList.toggle('still', s.reduced || shortMotion.matches)
  document.querySelector('#sites').innerHTML =
    buildings
      .map((k) => {
        const [x, y] = markers[k]
        const dot =
          (k === 'gate' && s.roster.length < capacity(s)) ||
          (k === 'furnace' && s.pill === 0 && s.herb >= brewCost(s))
        return `<button data-act="${k}" class="marker ${dot ? 'dot' : ''}" style="left:${x}%;top:${y}%" aria-label="${names[k]} ${tier(s.level[k])}"><span>${names[k]}</span><small>${s.level[k]}</small></button>`
      })
      .join('') + mapEstates(s, newEstate, hidePlots)

  lesson = firstTrialLesson(s)
  const tutoring = lesson && !hideTutorial && !unreadable
  hud.classList.toggle('tutoring', Boolean(tutoring))
  mountainView = { month: s.month, representatives: mountainDuties(s.roster) }
  hud.innerHTML = `
    <header>
      ${button('hall', `<i class="crest">${icon('crest')}</i><span><strong>${title()}</strong><small>${date(s.month)} <b>${season(s.month)}</b></small></span>`, 'brand')}
      <button class="resources" data-act="stats" aria-label="${t.info}">${resources.map((k) => `<span>${icon(k)}<span>${item[k]}</span><b>${v.shortAmount(s[k])}</b></span>`).join('')}</button>
      <aside>
        <button class="circle handbook" data-act="help" aria-label="${guide.heading}">${icon('help')}<b>${guide.label}</b></button>
        <button class="circle sound-switch" data-act="sound"></button>
        <button class="circle" data-act="settings" aria-label="${t.settings}">${icon('settings')}</button></aside>
    </header>
    <button class="quest" data-act="journey">
      <small>${icon('star')}${t.progress} <i>${s.stage}/10</i></small>
      <strong>${complete ? t.end : trials[s.stage]}${icon('more')}</strong>
      ${complete ? '' : `<div class="bar"><i style="width:${Math.min(100, (power * 100) / required)}%"></i></div><span>${t.strength(power, required)}</span>`}
    </button>

    <div class="orders">${button('time', icon('history') + v.time)}${button(s.assault !== null ? 'warning' : 'legacy', icon(s.assault !== null ? 'arena' : 'crest') + (s.assault !== null ? v.watch : x.legacy), s.assault !== null ? 'alert' : '')}</div>
    <div class="directory">
      <button type="button" data-act="directory" class="directory-toggle" aria-controls="directoryList" aria-expanded="false">
        ${icon('roster')}<b>${t.directory}</b>${icon('more')}
      </button>
      <section id="directoryList" aria-label="${t.directoryList}" hidden></section>
    </div>
    <button data-act="${s.pending !== null ? 'event' : 'history'}" class="message">
      <span>${icon(s.pending !== null ? 'event' : 'history')}${s.pending !== null ? t.event : t.history} ${icon('more')}</span>
      <p>${s.pending !== null ? tales[s.pending][0] : esc(s.log[0]?.split('    ').at(-1) ?? t.welcome)}</p>
    </button>
    <nav aria-label="${t.nav}">${nav.map((k) => button(k, `<span>${menuIcon(k)}</span>${names[k]}`, (k === 'world' && s.assault !== null) || (k === 'journey' && !complete && power >= required && s.month !== s.lastTrial) ? 'dot' : '')).join('')}</nav>
    <button class="turn" data-act="next"><span>${icon(s.pending !== null ? 'event' : 'next')}<b>${s.pending !== null ? t.handleEvent : t.finish}</b></span></button>

    ${
      tutoring
        ? `<section class="coach" aria-label="${guide.heading}" aria-live="polite">
      <span class="guide-crane" aria-hidden="true"></span>
      <div class="lesson-copy">
        <div class="lesson-title">${button('help', guide.step(lesson.step) + icon('more'))}${button('guideOff', guide.skip, 'skip-guide')}</div>
        <p id="lessonText">${guide.hint[lesson.kind](lesson)}</p>
        ${lesson.route !== 'next' ? button('guideGo', guide.go[lesson.route] ?? guide.go.person(lesson.name), 'go-guide') : ''}
      </div>
    </section>`
        : ''
    }
    <div class="swipe">‹　${t.pan}　›</div>
    ${storageError || unreadable ? button('settings', unreadable ? t.invalid : t.storage, 'storage') : ''}`
  syncAudio()
  renderDirectory()
  fitMapToGuide()
}

function renderDirectory() {
  const toggle = hud.querySelector('[data-act="directory"]')
  const region = hud.querySelector('#directoryList')
  toggle.setAttribute('aria-expanded', String(directoryOpen))
  region.hidden = !directoryOpen
  if (directoryOpen) {
    const items = directoryPage(s.roster, directoryIndex)
    directoryIndex = items.page
    region.innerHTML = directoryContent(items)
  } else {
    region.replaceChildren()
    directoryMember = null
  }
  const previous = hud.querySelector('.guide-target')
  if (previous) {
    previous.classList.remove('guide-target')
    previous.removeAttribute('aria-describedby')
  }
  if (hud.classList.contains('tutoring')) {
    const aim =
      lesson.route === 'journey'
        ? 'nav [data-act="journey"]'
        : lesson.route === 'event'
          ? '.turn'
          : `[data-act="${lesson.route}"]`
    const target = hud.querySelector(aim) ?? hud.querySelector('.go-guide')
    target.classList.add('guide-target')
    target.setAttribute('aria-describedby', 'lessonText')
  }
}
function turnDirectory(step, focus = false) {
  const next = directoryPage(s.roster, directoryIndex + step)
  if (next.page === directoryIndex) return
  directoryIndex = next.page
  renderDirectory()
  if (focus) {
    const control = hud.querySelector(`[data-act="directoryPage:${step}"]:not(:disabled)`)
    ;(control ?? hud.querySelector('.directory-person')).focus({ preventScroll: true })
  }
}
function members(active) {
  return `<div class="members">${s.roster
    .filter((m, i) => i < 8 || m.id === active)
    .map((d) => button('pick:' + d.id, face(d.id) + nameOf(d.id), d.id === active ? 'on' : ''))
    .join('')}</div>`
}
function omenPanel() {
  if (!s.omen) return ''
  const { zone, id } = s.omen
  const [title, story] = v.omens[zone]
  const d = s.roster.find((m) => m.id === id)
  return `<div class="tale"><h3>${title}</h3><p>${story(nameOf(id))}</p><small>${v.omenHint}</small>
   <div class="actions">${button('omen:keep', v.extend, 'primary', d.extension >= 30)}${button('omen:share', v.share(2 + zone))}</div></div>`
}
function gateContent() {
  const notables = gateNotables(s)
  const full = s.roster.length >= capacity(s)
  const row = (id) => {
    const { profile, stats } = identity(id)
    const price = recruitCost(id)
    return `<div class="row gate-row">${face(id)}
      <span class="grow"><b>${profile[0]} · ${profile[2]}</b>
       <small>${affinityText(id)} · ${t.talent}${jobsText[stats[3]]}</small>
       <small class="gate-stats">${t.mind} ${stats[0]}　${t.body} ${stats[1]}　${t.luck} ${stats[2]}</small></span>
      ${button('hire:' + id, t.hire + cost('jade', price), 'primary', full || s.jade < price)}</div>`
  }
  return `<div class="line gate-cap"><b>${t.cap(s.roster.length, capacity(s))}</b>
    ${full && capacity(s) < 1000 ? button('hall', places.hall[0]) : ''}</div>
    ${full ? `<p>${capacity(s) === 1000 ? v.full : t.full}</p>` : ''}
    ${
      notables.length
        ? `<section aria-label="${t.notables}">
      <div class="gate-heading"><h3>${t.notables}</h3><small>${t.notableHint}</small></div>
      ${notables.map(row).join('')}</section>`
        : ''
    }
    <section aria-label="${t.visitors}">
      <div class="gate-heading"><div><h3>${t.visitors}</h3><small>${t.gateHint}</small></div>
      ${button('refreshVisitors', t.refreshVisitors)}</div>
      <div class="gate-roll">${gateVisitors(s).map(row).join('')}</div>
      <p>${v.batchTip(visitorCost)}</p>
      <div class="actions gate-intake">${[5, 20, 100].map((n) => button('intake:' + n, v.bulk(n), '', full || s.jade < visitorCost)).join('')}</div>
    </section>`
}

function breakthroughGroup(view) {
  return view ? rosterResults(s, selected, view).list : s.roster
}

function sheetPosition(control = document.activeElement) {
  return {
    top: sheet.querySelector('.body')?.scrollTop ?? 0,
    left: sheet.querySelector('.members')?.scrollLeft ?? 0,
    focus: control?.dataset?.act,
    draft: sheet.querySelector('#query, #sectName')?.value,
  }
}

// The quick directory and the main roll have separate, session-only positions.
// Temporary party, mentor and friend selection must not replace this bookmark.
function rememberRoster(control) {
  if (screen !== 'roster' || rosterView.mode) return
  const position = sheetPosition(control)
  if (!position.focus?.startsWith('person:')) position.focus = undefined
  rosterBookmark = { view: { ...rosterView }, position }
}
function goBack() {
  const previous = menus.back()
  if (!previous) {
    sheet.close()
    return
  }
  ;({ selected, slot, gearSlot, weaponForm, activeEstate, travel, manualKey, worldMatch, locationId, rosterView } =
    previous)
  if (!s.roster.some((d) => d.id === selected)) selected = s.roster[0].id
  show(previous.route, false, previous)
}

function show(route, keepScroll = false, restored) {
  playback?.stop()
  playback = undefined
  let captions
  if (!sheet.open) menus.clear()
  if (route !== 'breakthroughs') riseOrder = null
  if (route !== 'confirmPath') pathChoice = null
  if (route !== 'smithOrder') smithChoice = null
  if (route !== 'manualOrder') studyGrade = false
  const position = sheetPosition()
  if (screen === 'roster' && route === 'person') position.focus = 'person:' + selected
  screen = route
  sound.scene(route)
  if (route === 'result' && result.won && !restored) sound.effect(result.gather ? 'coins' : 'bell')
  sheet.dataset.view = route
  const d = s.roster.find((p) => p.id === selected) ?? s.roster[0]
  if (route === 'smithOrder' && restored) smithChoice = gearOrder(s, d, restored.recipe, restored.temper)
  const id = d.id,
    p = identity(id).profile,
    [mind, body, luck, apt] = identity(id).stats
  let heading = names[route],
    content = '',
    symbol = route
  if (route === 'roster') {
    const roster = rosterSheet(s, selected, rosterView)
    rosterView = { ...rosterView, page: roster.page }
    heading = roster.heading
    content = roster.content
  } else if (route === 'breakthroughs') {
    symbol = 'pill'
    riseOrder.plan = planBreakthroughs(s, breakthroughGroup(riseOrder.view), riseOrder.refine)
    content = breakthroughSheet(s, riseOrder)
  } else if (route === 'person') {
    symbol = 'roster'
    heading = t.disciple
    const ready = canAdvance(d)
    content = `<div class="profile">${face(id)}<div><h3>${p[0]} <em>${s.master === id ? t.master : realm(d)}</em></h3>
      <small>${p[1]} · ${v.life(ageOf(s, d), lifespan(d))} · ${p[2]}</small><p>${p[3]}</p><b>${v.posts[d.post]} · ${v.paths[d.path]}${s.heir === id ? ' · ' + v.heir : ''}</b></div></div>

      <div class="quick-actions">${button('library', icon('library') + t.learn)}${button('foundry:weapon', icon('arena') + (d.gear?.pending ? u.compare : u.smith))}${button('relations', v.relations)}${button('arts', v.arts)}</div>
      ${rootPanel(d)}
      <div class="attributes">${[
        [t.mind, mind],
        [t.body, body],
        [t.luck, luck],
        [t.bond, d.bond],
        [t.power, strength(d)],
      ]
        .map(([label, n]) => `<span>${label}<b>${n}</b></span>`)
        .join('')}</div>
      <div class="line"><b>${realm(d)}</b><span>${d.rank === maxRank ? t.max : `${t.xp}　${d.xp} / ${need(d)}`}</span></div>
      <div class="bar"><i style="width:${d.rank === maxRank ? 100 : (100 * d.xp) / need(d)}%"></i></div>
      ${ready ? `<div class="actions">${button('advance', t.boost + ' ' + chance(s, d) + '% ' + cost('pill', advanceCost(d)), 'primary', s.pill < advanceCost(d))}${chance(s, d) < 100 ? button('steady', t.plus + ' ' + cost('pill', advanceCost(d) + 1), '', s.pill <= advanceCost(d)) : ''}${button('furnace', t.brew)}</div><p>${t.noLoss}</p>` : ''}
      <div class="line"><b>${t.busy}</b><small>${d.trip ? x.practice(harvest(s, d).xp) : t.skillHint(jobsText[apt])}</small></div>
      ${
        d.trip
          ? tripNotice(s, d)
          : `<div class="jobs">${jobs.map((j) => button('job:' + j, `${jobsText[j]}<small>${amounts(harvest(s, { ...d, job: j })) || t.top}</small>`, j === d.job ? 'on' : '')).join('')}</div>
      <p>${t.busyHint}</p>`
      }
      ${d.post < 3 ? `<div class="line"><small>${v.promoteNeed(realm({ rank: nextPost[d.post] }), v.posts[d.post + 1])}</small>${button('promote', v.promote + cost('jade', 60 * (d.post + 1)), '', s.jade < 60 * (d.post + 1) || d.rank < nextPost[d.post])}</div>` : ''}
      <div class="actions">${button('book', v.book)}${s.master !== id && s.heir !== id ? button('nominate', v.nominate) : ''}${canAscend(s, d) ? button('ascend', v.ascend, 'primary') : ''}${d.rank >= 3 && s.master !== id ? button('inherit', t.transfer, 'primary') : ''}</div>`
  } else if (route === 'build') {
    heading = t.build
    content =
      button('workshop', icon('build') + v.rebuild, 'primary') +
      `<div class="list">` +
      buildings
        .map((k) =>
          button(
            k,
            `${vista(k)}<span class="grow"><b>${names[k]} · ${tier(s.level[k])}</b><small>${places[k][1]}</small></span>${s.level[k] === siteCap[k] ? t.top : cost('jade', price(s, k))}${icon('more')}`,
            'row'
          )
        )
        .join('') +
      '</div>'
  } else if (buildings.includes(route)) {
    const l = s.level[route],
      max = l === siteCap[route],
      amount = Math.floor(s.herb / brewCost(s))
    heading = names[route]
    content = `<div class="place-head">${vista(route)}<div><div class="line"><h3>${tier(l)}</h3>${button('upgrade:' + route, max ? t.fullLevel : t.upgrade + ' ' + cost('jade', price(s, route)), 'primary', max || price(s, route) > s.jade)}</div><p>${places[route][1]}</p></div></div><hr>`
    if (route === 'hall') {
      content +=
        (!max ? `<p>${v.nextCap(capacity({ ...s, level: { hall: l + 1 } }))}</p>` : '') +
        `<h3>${title()} · ${t.lord(s.generation)}</h3><p>${s.master === null ? t.owner : nameOf(s.master)}　·　${t.cap(s.roster.length, capacity(s))}</p><p>${t.transferInfo}</p>
        <div class="actions">${button('roster', t.status, 'primary')}${button('gate', t.recruitNow)}${button('legacy', v.legacy)}${button('time', v.time)}${button('settings', t.named)}</div>`
    }
    if (route === 'library' || route === 'arena') {
      content +=
        members(id) + `<div class="line"><b>${p[0]} · ${realm(d)}</b><span>${t.power} ${strength(d)}</span></div>`
      if (route === 'library') content += bookList(s, d)
      else
        content +=
          gearLinks(d) +
          `<div class="actions">${button('person:' + id, t.duty)}${button('journey', t.stance)}</div>`
    }
    if (route === 'furnace') {
      content += `<div class="formula">${icon('herb')}${brewCost(s)}　→　${icon('pill')}1</div>
       <h3>${t.pricePill(brewCost(s))}</h3><p>${t.wait}</p><div class="actions">${button('brew:1', t.make, 'primary', !amount)}${button('brew:' + amount, t.brewAll + ' × ' + amount, '', !amount)}${button('garden', places.garden[0])}</div>`
    }
    if (route === 'garden') {
      content +=
        `<h3>${t.income}　${amounts({ herb: monthly(s).herb })}</h3><p>${t.busyHint}</p>` +
        s.roster
          .slice(0, 10)
          .map(
            (m) =>
              `<div class="row">${face(m.id)}<span class="grow">${nameOf(m.id)} · ${jobsText[dutyOf(m)]}<small>${m.trip ? x.current(item[m.trip], haul(s, m).total, m.monthlyTrip) : amounts({ herb: harvest(s, { ...m, job: 'farm' }).herb })}</small></span>${button('farm:' + m.id, m.trip ? jobsText.outing : m.job === 'farm' ? t.set : jobsText.farm, '', Boolean(m.trip) || m.job === 'farm')}</div>`
          )
          .join('') +
        button('furnace', t.brew, 'primary') +
        button('roster', v.batch)
    }
    if (route === 'gate') content += gateContent()
  } else if (route === 'foundry') {
    content = foundry(s, d, gearSlot, weaponForm)
  } else if (route === 'outings') {
    symbol = 'journey'
    const panel = journeySheet(s, travel)
    content = panel.content
    travel = { ...travel, page: panel.page }
  } else if (route === 'estateView') {
    symbol = 'build'
    heading = v.estate[activeEstate][0]
    content = (activeEstate === 'forge' && s.estates.forge ? members(id) : '') + estateSheet(s, d, activeEstate)
  } else if (route === 'smithOrder') {
    content = smithSheet(s, d, smithChoice)
  } else if (route === 'manual') {
    content = manualSheet(s, d, manualKey)
  } else if (route === 'manualOrder') {
    if (studyGrade) heading = u.gradePromote
    content = studySheet(s, d, manualKey, studyGrade)
  } else if (route === 'tactics') {
    content = tactics(s, slot, worldMatch ? worldBook(locationId) : undefined)
  } else if (route === 'journey') {
    content = tripLink(s)
    if (s.stage >= 10) content += `<h3>${t.end}</h3><p>${t.last}</p>` + button('history', t.history)
    {
      const formation = formationPower(s, s.party),
        power = formation.total,
        win = power >= target(s),
        locked = s.lastTrial === s.month
      content +=
        s.stage < 10
          ? `<div class="challenge">${opponent(s.stage)}<div><small>${t.stage(s.stage)}</small><h3>${trials[s.stage]}</h3><b>${enemies[s.stage]}　${target(s)}</b></div></div>`
          : ''
      content += `
      <div class="formation">${s.party.map((who, i) => button('slot:' + i, face(who) + `<span>${nameOf(who)}<small>${t.formation[i]}</small></span>`, i === slot ? 'on' : '')).join('')}</div>${tacticsLink(formation)}`
      if (s.stage < 10)
        content += `<div class="line"><b>${t.strength(power, target(s))}</b><em>${locked ? t.old : win ? t.ready : t.winGoal(target(s) - power)}</em></div>
      <div class="bar"><i style="width:${Math.min(100, (100 * power) / target(s))}%"></i></div>
      <p>${!win && !(lesson && !hideTutorial) ? (s.stage === 0 && s.month === 0 ? t.opening : s.stage === 9 ? t.finalHint : t.early) : ''}</p><div class="actions">${button('library', t.learn)}${button('arena', t.smith)}${button('fight', t.battle, 'primary', locked)}</div>`
      content += `
      <p>${t.rules}</p><div class="members">${s.roster
        .slice(0, 8)
        .map((m) =>
          button(
            'swap:' + m.id,
            face(m.id) + nameOf(m.id) + `<small>${strength(m)}</small>`,
            s.party[slot] === m.id ? 'on' : ''
          )
        )
        .join('')}</div>

      <div class="actions">${button('list:party', v.pick)}${button('world', v.atlas)}</div>`
    }
  } else if (route === 'world') {
    heading = v.atlas
    const i = locationId
    const f = s.factions[i],
      formation = formationPower(s, s.party, worldBook(i)),
      power = formation.total,
      locked = s.lastTrip === s.month
    const pieces = s.visits.filter((n) => n > 0).length
    const atHome = i === 6
    const titleNode = atHome ? title() : v.nodes[i]
    const ours = defence(s, partyPower(s, s.party, null))
    content = `<div class="atlas"><div class="landscape">${sites.map(([x, y], k) => `<button style="left:${x}%;top:${y}%" class="pin ${k === i ? 'active' : ''} ${k === s.assault ? 'invader' : ''}" data-act="node:${k}">${k === 6 ? v.home : v.nodes[k]}</button>`).join('')}</div>
    <div class="dispatch">${tripLink(s)}<div class="line"><b>${v.preview} ${power}</b><b>${v.defense} ${ours}</b><b>${item.ore} ${s.ore}</b></div>
    ${s.assault !== null ? button('node:' + s.assault, v.warning(v.nodes[s.assault], invasion(s)), 'warning') : ''}
    <div class="line"><h3>${titleNode}</h3><em>${atHome ? v.war(s.warWins, s.warLosses) : f ? (f.annexed ? v.vassal : v.trust(f.trust) + ' · ' + (f.trust >= 60 ? v.ally : f.trust <= -30 ? v.hostile : v.neutral)) : v.cleared(s.visits[i - 3])}</em></div>`
    if (atHome) {
      const step = s.secret ? s.secret + 2 : s.scroll ? 2 : pieces === 3 ? 1 : 0
      content += `<p>${v.mapHint}</p><hr><b>${v.secretTitle} · ${v.fragment(pieces)}</b><p>${v.secretText[step]}</p>
     <div class="actions">${step === 1 ? button('secret:open', v.open, 'primary') : step === 2 ? button('secret:light', v.light, 'primary') + button('secret:seal', v.seal) : ''}</div>`
    } else {
      content += `<p>${v.descriptions[i]}</p>${!f?.annexed ? `<b>${t.strength(power, opposing[i])}　${power >= opposing[i] ? t.ready : t.winGoal(opposing[i] - power)}</b>` : ''}`
      if (!f?.annexed) content += tacticsLink(formation, true)
      if (f)
        content += f.annexed
          ? `<p>${v.annexed}</p>`
          : `<p>${v.diplomacy}</p><div class="actions">${button('gift', s.lastEnvoy === s.month ? v.envoyUsed : v.gift + cost('jade', 60), 'primary', s.lastEnvoy === s.month || f.trust >= 100 || s.jade < 60)}${button('attack', v.conquer, 'danger', locked)}</div>`
      else
        content += `<p>${v.safe}</p><div class="actions">${button('attack', v.expedition + ' · ' + v.guardians[i - 3], 'primary', locked)}${i === 5 ? button('outings:ore', v.gathers[2]) : button('gather', v.gathers[i - 3], '', locked)}</div>`
    }
    content += `${omenPanel()}${locked ? `<p>${v.used}</p>` : ''}<div class="actions">${button('journey', v.troops)}${button('node:6', v.fragment(pieces), pieces === 3 && !s.secret ? 'primary' : '')}</div></div></div>`
  } else if (route === 'workshop') {
    content =
      forgeLink(d) +
      workshopList(s, hidePlots) +
      petOptions(s) +
      tripLink(s) +
      `<div class="actions">${button('world', v.atlas)}${button('roster', t.status)}</div>`
  } else if (route === 'arts') {
    content = `<div class="line"><h3>${p[0]} · ${v.paths[d.path]}</h3><b>${t.power} ${strength(d)}</b></div><p>${d.path && s.jade < switchFee ? v.pathShort(switchFee - s.jade) : v.pathRule(switchFee)}</p>
    <div class="paths">${v.paths
      .slice(1)
      .map((label, i) =>
        button(
          'path:' + (i + 1),
          (d.path === i + 1 ? icon('check') : '') + label + `<small>${v.pathEffect[i + 1]}</small>`,
          d.path === i + 1 ? 'on' : '',
          !previewPath(s, d, i + 1)
        )
      )
      .join('')}</div><hr>
    ${gearLinks(d)}
    <div class="actions">${button('workshop', v.workshop)}${button('world', v.atlas)}${button('library', t.learn)}</div>`
  } else if (route === 'confirmPath') {
    const { from, to, fee } = pathChoice
    heading = from ? v.switchPath : v.confirmPath
    content = `<div class="path-choice">
      <div class="line">${face(id)}<h3>${v.pathQuestion(nameOf(id), from, v.paths[to])}</h3></div>
      <div class="path-comparison">
        <div><small>${v.pathCurrent}</small><b>${v.paths[from]}</b><p>${v.pathEffect[from]}</p></div>
        ${icon('more')}
        <div><small>${v.pathNew}</small><b>${v.paths[to]}</b><p>${v.pathEffect[to]}</p></div>
      </div>
      <p>${fee ? v.pathSpend(fee, s.jade - fee) : v.pathFree(switchFee)}</p>
      <div class="actions">${button('back', t.cancel)}${button('applyPath', heading, 'primary')}</div>
    </div>`
  } else if (route === 'relations') {
    const peer = d.peer === null ? v.none : nameOf(d.peer)
    content = `<div class="line"><h3>${p[0]} · ${v.teacher}　${d.teacher === null ? v.none : nameOf(d.teacher)}</h3>${button('list:teacher', v.mentor)}</div>
    <p>${v.assistant}</p><div class="members">${s.roster
      .filter((m) => m.teacher === id)
      .map((m) => button('person:' + m.id, nameOf(m.id)))
      .join('')}</div><hr>
    <div class="line"><h3>${d.partner ? v.partner : d.affinity < 0 ? v.rival : v.peer} · ${peer}</h3><em>${v.affinity(d.affinity)}</em></div><p>${v.bondInfo}</p>
    <div class="actions">${d.peer === null ? button('list:friend', v.friend + cost('jade', 25), 'primary', s.jade < 25) : button('tie:tea', v.social.tea + cost('jade', 25), '', s.jade < 25 || d.affinity === 100) + button('tie:duel', v.social.duel, '', d.partner || d.affinity <= -100) + button('tie:mate', v.social.mate, 'primary', d.partner || d.affinity < 60) + button('tie:separate', v.social.separate, 'danger')}</div>`
  } else if (route === 'book' || route === 'ascend') {
    content = `<div class="profile">${face(id)}<div><h3>${p[0]} · ${realm(d)}</h3><p>${v.life(ageOf(s, d), lifespan(d))} · ${date(d.since)}</p></div></div>`
    if (route === 'book')
      content +=
        d.trace.map((line) => `<p>${esc(line)}</p>`).join('') +
        `<p>${d.trip ? x.recallBefore : v.ascendNeed}</p>${button('ascend', v.ascend, 'primary', !canAscend(s, d))}`
    else content += `<p>${v.ascendHint}</p>${button('fly', v.ascendGo, 'primary', !canAscend(s, d))}`
  } else if (route === 'legacy') {
    symbol = 'crest'
    const current = s.roster.find((m) => m.id === s.master)
    content = `<div class="line"><h3>${t.lord(s.generation)} · ${current ? nameOf(current.id) : t.owner}</h3>${button('history', t.history)}</div>
    <p>${current ? v.life(ageOf(s, current), lifespan(current)) : v.founder(s.founderUntil - s.month)}　${v.heir} · ${s.heir === null ? v.none : nameOf(s.heir)}</p><p>${v.succession}${v.ascendNeed}</p>
    <div class="line">${button('roster', t.status)}${button('time', v.time)}<b>${v.immortals(s.ascensions)}</b></div><hr>
    <h3>${v.chronicle}</h3>${s.ancestry.map((a) => `<div class="entry"><small>${date(a.end)}</small><b>${t.lord(a.generation)} · ${a.id === null ? t.owner : nameOf(a.id)} · ${v.reasons[a.reason]}</b></div>`).join('') || v.noRecord}
    <hr><h3>${v.archive}</h3>${s.archive.map((a) => `<details><summary>${date(a.month)} · ${nameOf(a.id)} · ${v.reasons[a.reason]}</summary><p>${t.joinAge(a.age)} · ${realm(a)} · ${v.posts[a.post]}</p>${a.trace.map((line) => `<p>${esc(line)}</p>`).join('')}</details>`).join('') || v.noRecord}`
  } else if (route === 'time') {
    symbol = 'history'
    const blocked = s.assault !== null || s.pending !== null
    content = `<h3>${date(s.month)} · ${t.lord(s.generation)}</h3><p>${v.fastHint}${v.autoHint}</p>${retreatNotice(s)}
    <div class="line"><b>${v.auto}</b>${button('edict', s.edict ? v.on : v.off, s.edict ? 'on' : '')}</div><div class="line">${v.pay} ${monthly(s).jade}　${t.cap(s.roster.length, capacity(s))}</div>
    ${s.assault !== null ? button('warning', v.priority, 'warning') : ''}${s.pending !== null ? button('event', v.resume, 'primary') : ''}
    <div class="actions">${button('retreat:12', v.skip(1), 'primary', blocked)}${button('retreat:60', v.skip(5), '', blocked)}${button('roster', v.batch)}</div>
    ${report ? `<hr><h3>${v.timeLog}</h3><p>${v.stop(report.elapsed, report.promoted)}</p>${tripRecap(report)}${report.lines.map((line) => `<p>${esc(line)}</p>`).join('')}` : ''}`
  } else if (route === 'battle' || route === 'result') {
    symbol = 'journey'

    const outside = result.place !== undefined
    heading = outside ? v.nodes[result.place] : trials[result.stage]
    const foe = outside
      ? result.place >= 3
        ? v.guardians[result.place - 3]
        : v.nodes[result.place]
      : enemies[result.stage]
    const conclusion = outside
      ? result.gather
        ? v.gathered
        : result.won
          ? v.victory
          : v.loss
      : result.won
        ? t.win
        : t.lose
    captions = t.exchange(s.party.map(nameOf), foe, result.won)
    content =
      `<div class="duel">
      ${opponent(result.stage, result.place)}
      <canvas width="960" height="540" aria-hidden="true"></canvas>
      <span class="move-name" aria-hidden="true"></span>
      <div class="allies"><span class="hp"></span><strong>${title()} · ${result.power}</strong></div>
      <div class="foe"><span class="hp"></span><strong>${foe} · ${result.difficulty}</strong></div></div>` +
      (route === 'battle'
        ? `<div class="actions">${button('fast', t.fast)}${button('result', t.skip)}</div>`
        : `<h3>${conclusion}</h3><p>${amounts(result.reward)}</p><p>${outside ? v.used : s.stage === 10 ? t.last : result.won ? t.old : t.early}</p>${outside ? button('back', v.closeMap) : ''}${button('close', t.done, 'primary')}`)

    if (result.gather) {
      content = `<div class="expedition"><span aria-hidden="true" class="frontier" style="${panel(4, 3, 2)}"></span>
      <div><h3>${conclusion}</h3><div class="yield">${amounts(result.reward)}</div><p>${v.used}</p></div></div>
      <div class="actions">${button('back', v.closeMap)}${button('close', t.done, 'primary')}</div>`
    }
    if (route === 'result' && !outside && result.won && result.stage === 0 && !hideTutorial) {
      content = `${s.party.every((id) => id < 3) ? '<div class="welcome-art triumphant" aria-hidden="true"></div>' : ''}<div class="graduation"><h3>${guide.success}</h3><div class="yield">${amounts(result.reward)}</div></div>
        <p>${guide.nextGoal}</p><div class="actions">${button('gate', t.recruitNow)}${button('world', v.atlas)}${button('close', t.done, 'primary')}</div>`
    }
    if (route === 'result' && outside && s.omen)
      content = `<h3>${conclusion}</h3><p>${amounts(result.reward)}</p>${omenPanel()}<div class="actions">${button('back', v.closeMap)}${button('close', t.done)}</div>`
    if (route === 'result') content += outcome(result.formation)
  } else if (route === 'summary' || route === 'event') {
    const ev = s.pending
    heading = ev === null ? t.summary : t.event
    symbol = ev === null ? 'history' : 'event'
    if (recap)
      content = `<div class="line"><b>${t.summaryDate(date(s.month - 1))}</b><small>${t.settled}</small></div>
      <div class="yield">${amounts(recap.yieldAll)}</div>${tripRecap(recap)}
      <div class="training">${recap.training
        .slice(0, 8)
        .map(({ id, xp }) => `<small>${nameOf(id)}　${item.xp} +${xp}</small>`)
        .join('')}</div>
      ${recap.training.length > 8 ? `<small>${v.brief(recap.training.length - 8)}</small>` : ''}
      ${recap.lines.map((line) => `<p>${esc(line)}</p>`).join('')}${recap.promoted ? `<b>${v.autoRise(recap.promoted)}</b>` : ''}
      ${s.assault !== null ? button('warning', v.watch, 'warning') : ''}`
    const ready = s.roster.filter(canAdvance)
    if (ready.length) {
      content += breakthroughTools(s, ready.length)
      content +=
        ready.length > 5
          ? button('readyRoster', v.seeReady(ready.length) + icon('more'), 'actionlink')
          : ready
              .map((m) => button('person:' + m.id, t.brought(nameOf(m.id)) + icon('more'), 'actionlink'))
              .join('')
    }
    if (ev !== null) {
      const tale = tales[ev]
      content +=
        `<div class="tale illustrated"><span aria-hidden="true" style="${panel(ev, 4, 2)}"></span><div><h3>${tale[0]}</h3><p>${tale[1]}</p></div></div>` +
        choices[ev]
          .map((delta, i) =>
            button(
              'choose:' + i,
              `<b>${tale[i + 2]}</b><span>${amounts(delta)}</span>${icon('more')}`,
              'row',
              !affordable(s, delta)
            )
          )
          .join('')
    } else content += `<p>${t.summaryHint}</p>${button('close', t.done, 'primary')}`
  } else if (route === 'stats') {
    symbol = 'bag'
    const pay = monthly(s)
    content = `<div class="matrix"><b>${t.reserve}</b><b>${t.now}</b><b>${t.income}</b>${resources.map((k) => `<span>${icon(k)}${item[k]}</span><b>${s[k]}</b><strong>${pay[k] < 0 ? '' : '+'}${pay[k] ?? 0}</strong>`).join('')}</div><p>${t.resourceIntro}${t.spendIntro}</p><p>${t.renown(renown(s))}</p><b>${x.owned}</b>${stockRow(s)}${tripLink(s)}${button('roster', t.duty, 'primary')}`
  } else if (route === 'history') {
    content =
      `<div class="line"><b>${title()} · ${t.lord(s.generation)}</b>${button('legacy', v.legacy)}${button('stats', t.stats)}</div>` +
      [...s.log, date(0) + '    ' + t.welcome]
        .map(
          (m) =>
            `<div class="entry"><small>${esc(m.split('    ')[0])}</small><b>${esc(m.split('    ').slice(1).join('    '))}</b></div>`
        )
        .join('')
  } else if (route === 'help') {
    const live = lesson && !unreadable
    content = `<div class="welcome-art" aria-hidden="true"></div>
     <div class="manual-head"><div><h3>${s.stage > 0 ? guide.cleared : guide.first}</h3><p>${guide.goal}</p></div></div>
    ${
      live
        ? `<div class="manual-now"><b>${guide.hint[lesson.kind](lesson)}</b>
      <div class="actions">${button('guideOn', hideTutorial ? guide.enable : guide.resume, 'primary')}${hideTutorial ? '' : button('guideOff', guide.skip)}</div></div>`
        : `<p>${unreadable ? t.invalid : guide.after}</p>`
    }
    <ol class="lessons">${guide.steps.map(([label, tip], i) => `<li ${live && lesson.step === i + 1 ? 'aria-current="step"' : ''}><span>${i + 1}</span><div><b>${label}</b><p>${tip}</p></div></li>`).join('')}</ol>
    <h3>${guide.more}</h3>
    ${guide.tips.map(([label, tip]) => `<details><summary>${label}</summary><p>${tip}</p></details>`).join('')}
    ${button('close', t.done, 'primary')}`
  } else if (route === 'settings') {
    content = `<div class="line"><label for="sectName">${t.yourName}</label><input id="sectName" value="${title()}" maxlength="6">${button('rename', t.rename)}</div>
     ${audioSettings()}
     <div class="actions">${button('motion', s.reduced ? t.normal : t.quiet)}${button('help', t.help)}</div>
     <hr><h3>${t.save}</h3><p>${storageError ? t.storage : unreadable ? t.invalid : t.saved}</p><div class="actions">${button('export', t.json, 'primary')}${button('import', t.load)}${button('reset', t.reset, 'danger')}</div>`
  } else if (route === 'inherit') {
    symbol = 'crest'
    content = `<h3>${t.ask(p[0])}</h3><p>${t.transferInfo}</p>${button('appoint', t.pledge, 'primary')}`
  } else if (route === 'reset' || route === 'load') {
    symbol = 'settings'
    content = `<h3>${route === 'load' ? esc(imported.title || t.sect) + ' · ' + date(imported.month) : t.reset}</h3><p>${t.warning}</p><div class="actions">${button('back', t.cancel)}${button('replace:' + route, t.confirm, 'danger')}</div>`
  }

  let instruction = '',
    focus = ''
  if (lesson && !hideTutorial && !unreadable) {
    const current =
      route === 'person' ? 'person:' + id : route === 'summary' && s.pending !== null ? 'event' : route
    const inPlace = current === lesson.route
    const guideHere =
      inPlace ||
      ['journey', 'summary', 'furnace', 'person'].includes(route) ||
      (route === 'result' && result.stage === 0 && !result.won)
    if (guideHere) {
      if (inPlace) focus = lesson.focus
      else if (lesson.route === 'next' && (route === 'result' || route === 'summary')) focus = 'close'
      const tip = (inPlace ? guide.inside[lesson.kind] : guide.detour[lesson.kind]) ?? guide.hint[lesson.kind]
      instruction = `<div class="lesson-note" role="status"><span class="guide-crane" aria-hidden="true"></span><div><b>${guide.step(lesson.step)}</b><span id="stepTip">${tip(lesson)}</span></div>
        ${inPlace || (lesson.route === 'next' && (route === 'result' || route === 'summary')) ? '' : button('guideGo', guide.go[lesson.route] ?? guide.go.person(lesson.name), 'go-guide')}
      </div>`
    }
  }
  const entered = menus.visit(
    {
      route,
      label: route === 'person' ? nameOf(id) : heading,
      selected,
      slot,
      gearSlot,
      weaponForm,
      activeEstate,
      travel,
      recipe: smithChoice?.recipe,
      temper: smithChoice?.kind === 'temper',
      manualKey,
      worldMatch,
      locationId,
      rosterView,
    },
    position
  )
  const back =
    menus.previous?.label ??
    (route === 'person' && directoryMember === id
      ? t.directory
      : route === 'person' || route === 'estateView' || buildings.includes(route)
        ? t.done
        : '')
  const motion = restored ? 'returning' : entered ? 'entering' : ''
  if (notice.parentElement === sheet) document.body.append(notice)
  notice.classList.remove('show')
  sheet.innerHTML = `<div class="inner">
    <div class="head">${horizon}${back ? `<button class="subtle back-link" data-act="back" aria-label="${t.back}" aria-description="${esc(back)}" title="${esc(back)}">${icon('back')}<span>${esc(back)}</span></button>` : icon(symbol)}<h2 id="heading" tabindex="-1">${heading}</h2><button class="subtle" data-act="close" aria-label="${t.close}">${icon('close')}</button></div>
    ${instruction}
    <section class="body ${motion}">${content}</section>
    <footer>${resources.map((k) => `<span class="cost">${icon(k)}${v.shortAmount(s[k])}</span>`).join('')}</footer></div>`
  if (route === 'settings') syncAudio()
  if (!sheet.open) sheet.showModal()
  const duel = sheet.querySelector('.duel')
  if (duel) {
    const finish =
      route === 'battle'
        ? () => {
            if (sheet.open && screen === 'battle') {
              show('result')
            }
          }
        : null
    playback = stageDuel(duel, s.party, result, captions, impact, finish)
  }
  const pageBody = sheet.querySelector('.body')
  pageBody.scrollTop = keepScroll ? position.top : 0
  const activeMember = sheet.querySelector('.members .on')
  // Center the selected thumbnail horizontally without moving the whole dialog.
  if (activeMember) {
    const rail = activeMember.parentElement
    const chosen = activeMember.getBoundingClientRect()
    rail.scrollLeft += chosen.left - rail.getBoundingClientRect().left + (chosen.width - rail.clientWidth) / 2
  }
  if (focus) {
    const aim = sheet.querySelector(`.body [data-act="${focus}"]:not(:disabled)`)
    if (aim) {
      aim.classList.add('guide-target')
      aim.setAttribute('aria-describedby', 'stepTip')
      if (!restored && !keepScroll) {
        const bounds = aim.getBoundingClientRect()
        const frame = pageBody.getBoundingClientRect()
        if (bounds.bottom > frame.bottom - 9) pageBody.scrollTop += bounds.bottom - frame.bottom + 9
        else if (bounds.top < frame.top + 9) pageBody.scrollTop += bounds.top - frame.top - 9
      }
    }
  }
  if (restored) {
    pageBody.scrollTop = restored.top
    const rail = pageBody.querySelector('.members')
    if (rail) rail.scrollLeft = restored.left
    const input = pageBody.querySelector('#query, #sectName')
    if (input && restored.draft !== undefined) input.value = restored.draft
    const source =
      restored.focus && sheet.querySelector(`[data-act="${CSS.escape(restored.focus)}"]:not(:disabled)`)
    ;(source || sheet.querySelector('#heading')).focus({ preventScroll: true })
  } else if (entered) sheet.querySelector('#heading').focus({ preventScroll: true })
}

function feedback(text, route = screen) {
  save(text)
  if (route) show(route, route === screen)
  toast(text)
}

function changeRoster(changes) {
  rosterView = { ...rosterView, page: 0, ...changes }
  show('roster')
}

sheet.addEventListener('submit', (event) => {
  event.preventDefault()
  const query = sheet.querySelector('#query').value.trim()
  if (screen === 'outings') {
    travel = { ...travel, query, page: 0, batch: '' }
    show('outings')
  } else if (screen === 'roster') changeRoster({ query })
})
sheet.addEventListener('input', (event) => {
  if (event.target.id !== 'volume') return
  const value = Number(event.target.value)
  s.muted = value === 0
  if (value) s.volume = value
  sound.activate(s)
  syncAudio()
})
sheet.addEventListener('change', (event) => {
  if (event.target.id === 'volume') {
    save()
    sound.effect('glass')
    return
  }
  const target = event.target
  if (target.id !== 'filter' && target.id !== 'sort') return
  changeRoster({ [target.id]: target.value, query: sheet.querySelector('#query').value.trim() })
})
// Three visible names per page. A wheel notch or one vertical swipe moves
// a single page, and never activates the portrait that happened to be under it.
let lastDirectoryTurn = -Infinity,
  swipeStart
hud.addEventListener(
  'wheel',
  (event) => {
    if (!event.target.closest('#directoryList') || event.ctrlKey || !event.deltaY) return
    if (event.timeStamp - lastDirectoryTurn < 220) return
    lastDirectoryTurn = event.timeStamp
    turnDirectory(Math.sign(event.deltaY))
  },
  { passive: true }
)
hud.addEventListener(
  'touchstart',
  (event) => {
    swipeStart = event.touches.length === 1 && event.target.closest('#directoryList') ? event.touches[0] : null
  },
  { passive: true }
)
hud.addEventListener(
  'touchend',
  (event) => {
    if (!swipeStart) return
    const start = swipeStart,
      end = event.changedTouches[0]
    swipeStart = null
    const distance = start.clientY - end.clientY
    if (Math.abs(distance) < 32 || Math.abs(distance) < Math.abs(start.clientX - end.clientX)) return
    if (event.cancelable) event.preventDefault()
    turnDirectory(Math.sign(distance))
  },
  { passive: false }
)
document.addEventListener(
  'click',
  (event) => {
    if (directoryOpen && !sheet.open && !event.target.closest('.directory')) {
      directoryOpen = false
      renderDirectory()
    }
  },
  true
)
document.addEventListener('keydown', (event) => {
  if (!directoryOpen || sheet.open || event.key !== 'Escape') return
  directoryOpen = false
  renderDirectory()
  hud.querySelector('.directory-toggle').focus({ preventScroll: true })
})
document.addEventListener('click', (event) => {
  const control = event.target.closest('[data-act]')
  if (!control) {
    if (event.isTrusted && !s.muted && !sound.running) sound.activate(s, 'tap')
    return
  }
  if (control.disabled) return
  const [act, arg] = control.dataset.act.split(':')
  const n = Number(arg),
    d = s.roster.find((m) => m.id === selected),
    name = nameOf(selected)
  if (!s.muted && !['sound', 'testSound', 'music', 'replace'].includes(act))
    sound.activate(s, cueFor[act] ?? 'tap')
  switch (act) {
    case 'guideOff':
    case 'guideOn':
    case 'guideGo': {
      if (!lesson) break
      if (act !== 'guideGo') {
        hideTutorial = act === 'guideOff'
        try {
          localStorage.setItem(guideKey, hideTutorial ? '1' : '0')
        } catch {
          // The choice still applies until this tab is reloaded.
        }
        render()
      }
      if (hideTutorial || lesson.route === 'next') {
        if (sheet.open) sheet.close()
        if (hideTutorial) toast(guide.skipped)
        else hud.querySelector('.turn').focus({ preventScroll: true })
      } else if (lesson.route.startsWith('person:')) {
        selected = lesson.id
        show('person')
      } else show(lesson.route)
      break
    }
    case 'directory':
      directoryOpen = !directoryOpen
      renderDirectory()
      break
    case 'directoryPage':
      turnDirectory(n, true)
      break
    case 'duty':
      changeRoster({ duty: arg, query: sheet.querySelector('#query').value.trim() })
      break
    case 'bulk':
      changeRoster({ bulk: !rosterView.bulk, page: rosterView.page })
      break
    case 'assign': {
      const { list } = rosterResults(s, selected, rosterView)
      const available = list.filter((m) => !m.trip)
      for (const m of available) m.job = arg === 'auto' ? identity(m.id).stats[3] : arg
      rosterView = { ...rosterView, bulk: false, page: 0 }
      feedback(v.assign(available.length))
      break
    }
    case 'readyRoster':
      rosterView = { ...rosterOptions(), filter: 'ready' }
      show('roster')
      break
    case 'breakthroughs':
      if (screen === 'roster') {
        const query = sheet.querySelector('#query').value.trim()
        if (query !== rosterView.query) {
          changeRoster({ query })
          if (!breakthroughGroup(rosterView).some(canAdvance)) {
            toast(v.noReady)
            break
          }
        }
      }
      riseOrder = { view: screen === 'roster' ? rosterView : null, refine: true }
      show('breakthroughs')
      break
    case 'refine':
      riseOrder.refine = !riseOrder.refine
      show('breakthroughs', false, sheetPosition(control))
      break
    case 'applyBreakthroughs': {
      const { view, refine, plan } = riseOrder
      const done = performBreakthroughs(s, breakthroughGroup(view), refine, plan)
      if (!done || !done.steps.length) {
        show('breakthroughs')
        toast(v.blocked)
        break
      }
      const line = v.riseDone(done.steps.length, done.pills, done.herbs)
      sound.effect('bell')
      save(line)
      goBack()
      toast(line)
      break
    }
    case 'list':
    case 'roster': {
      const bookmark = act === 'roster' && !sheet.open ? rosterBookmark : null
      rosterView = bookmark?.view ?? rosterOptions(arg)
      show('roster', false, bookmark?.position)
      break
    }
    case 'page':
      changeRoster({ page: rosterView.page + n })
      break
    case 'select':
      if (rosterView.mode !== 'party') {
        const member = s.roster.find((x) => x.id === n)
        if (relate(s, d, member, rosterView.mode === 'teacher' ? 'teacher' : 'tea')) {
          save()
          goBack()
        } else toast(v.blocked)
        break
      }
    // Party selection shares the same swap rule as the three formation slots.
    case 'swap': {
      const prev = s.party.indexOf(n)
      if (prev >= 0) s.party[prev] = s.party[slot]
      s.party[slot] = n
      save()
      if (act === 'select') goBack()
      else show('journey', true)
      break
    }
    case 'tie':
      if (
        relate(
          s,
          d,
          s.roster.find((m) => m.id === d.peer),
          arg
        )
      ) {
        save()
        show('relations', true)
      } else toast(v.blocked)
      break
    case 'path':
      pathChoice = previewPath(s, d, n)
      if (pathChoice) show('confirmPath')
      break
    case 'applyPath': {
      const message = confirmPath(s, d, pathChoice)
      if (message) save(message)
      goBack()
      if (message) toast(message)
      break
    }
    case 'promote':
      if (promote(s, d)) feedback(name + ' · ' + v.promoted(v.posts[d.post]))
      break
    case 'outings':
    case 'prepare': {
      const own = act === 'prepare'
      travel = travelOptions(s, own ? (d.trip ?? affinityOf(d.id).material) : arg, own ? d.id : null)
      show('outings')
      break
    }
    case 'site':
    case 'crew':
    case 'travelPage': {
      if (screen !== 'outings') break
      const query = sheet.querySelector('#query').value.trim()
      const options = { ...travel, query, page: 0, batch: '' }
      if (act === 'site' && materials.includes(arg)) options.material = arg
      if (act === 'crew') {
        options.monthlyOnly = arg === 'monthly'
        options.away = arg === 'away' || options.monthlyOnly
      }
      if (act === 'travelPage' && query === travel.query) options.page = travel.page + n
      travel = options
      show('outings')
      break
    }
    case 'batchDuration':
    case 'cancelDuration':
    case 'confirmDuration': {
      if (screen !== 'outings' || !travel.away) break
      const query = sheet.querySelector('#query').value.trim()
      const sameSearch = query === travel.query
      const monthly = arg === 'monthly'
      if (act === 'confirmDuration' && sameSearch && travel.batch === arg) {
        const changed = changeDuration(s, crewMatches(s, travel), monthly)
        travel = { ...travel, batch: '', monthlyOnly: false }
        feedback(x.durationSet(changed, monthly))
      } else {
        // An edited search must be previewed again before changing the entire result.
        travel = {
          ...travel,
          query,
          page: sameSearch ? travel.page : 0,
          batch: act === 'cancelDuration' ? '' : arg,
        }
        show('outings', true)
      }
      break
    }
    case 'repeatCrew': {
      if (screen !== 'outings') break
      const monthly = arg === 'monthly'
      const count = repeatCrew(s, monthly)
      if (count) {
        travel = { ...travel, away: true, monthlyOnly: false, query: '', page: 0, batch: '' }
        feedback(monthly ? x.keptCrew(count) : x.repeated(count))
      }
      break
    }
    case 'monthly':
    case 'dispatch':
    case 'duration':
    case 'recall': {
      const member = s.roster.find((m) => m.id === n)
      if (!member) break
      const returning = act === 'recall'
      const duration = act === 'duration'
      if (returning) {
        if (!recall(s, member)) break
      } else if (duration) {
        if (!changeDuration(s, [member], !member.monthlyTrip)) break
      } else {
        if (screen !== 'outings' || !dispatch(s, member, travel.material, act === 'monthly' ? true : undefined))
          break
      }
      const message = returning
        ? x.recalled(nameOf(n), jobsText[member.job])
        : duration && !member.monthlyTrip
          ? x.ending(nameOf(n), item[member.trip], jobsText[member.job])
          : x.sent(nameOf(n), x.sites[member.trip], item[member.trip], haul(s, member).total, member.monthlyTrip)
      if (screen === 'outings') travel = { ...travel, batch: '' }
      const position = sheetPosition(control)
      save(message)
      show(screen, false, position)
      toast(message)
      break
    }
    case 'form':
      if (screen === 'foundry' && Object.hasOwn(forms, arg) && !d.gear?.pending) {
        weaponForm = arg
        show('foundry', false, sheetPosition(control))
      }
      break
    case 'foundry':
      if (screen !== 'foundry') weaponForm = formOf(d) ?? affinityOf(d.id).form
      gearSlot = d.gear?.pending ? recipes[d.gear.pending.recipe].slot : arg
      show('foundry')
      break
    case 'recipe':
    case 'temper':
      smithChoice = gearOrder(s, d, act === 'temper' ? equipped(d, gearSlot).recipe : arg, act === 'temper')
      if (smithChoice) show('smithOrder')
      break
    case 'smith': {
      if (screen !== 'smithOrder' || !smith(s, d, smithChoice)) break
      const { slot: part, kind } = smithChoice
      const piece = equipped(d, part)
      const notice = d.gear?.pending
        ? u.compareLog(name)
        : u.smithLog(name, u[kind], u.quality[piece.quality], u.recipes[piece.recipe], d[part])
      if (!d.gear?.pending) trace(s, d, notice)
      save(notice)
      goBack()
      sheet.querySelector('.body').scrollTop = 0
      sheet.querySelector('.studio').classList.add('forged')
      sound.effect('forge')
      toast(notice)
      break
    }
    case 'choosePiece': {
      if (!d.gear?.pending) break
      gearSlot = recipes[d.gear.pending.recipe].slot
      if (!choosePiece(d, arg === 'take')) break
      const piece = equipped(d, gearSlot)
      if (gearSlot === 'weapon') weaponForm = formOf(d)
      const notice = u.smithLog(
        name,
        arg === 'take' ? u.equipped : u.kept,
        u.quality[piece.quality],
        u.recipes[piece.recipe],
        d[gearSlot]
      )
      trace(s, d, notice)
      feedback(notice)
      sheet.querySelector('.body').scrollTop = 0
      break
    }
    case 'manual':
      manualKey = arg
      show('manual')
      break
    case 'study':
      studyGrade = arg === 'grade'
      show('manualOrder')
      break
    case 'acceptStudy': {
      if (screen !== 'manualOrder') break
      if (!(studyGrade ? promoteManual(s, d, manualKey) : learn(s, d, manualKey))) break
      const book = books[manualKey][0]
      const notice = studyGrade
        ? u.learned(name, book, u.grades[gradeOf(d, manualKey)])
        : t.studies(name, book, t.book(d.books[manualKey]))
      if (studyGrade) trace(s, d, notice)
      save(notice)
      goBack()
      sheet.querySelector('.studio').classList.add('forged')
      sound.effect('bell')
      toast(notice)
      break
    }
    case 'tactics':
      worldMatch = arg === 'map'
      selected = s.party[slot]
      show('tactics')
      break
    case 'tacticSlot':
      slot = n
      selected = s.party[slot]
      show('tactics', true)
      break
    case 'lead':
      if (leadWith(d, arg === 'none' ? null : arg))
        feedback(d.mainBook ? u.led(name, books[d.mainBook][0]) : u.initiated(name))
      break
    case 'pet':
      if (trainPet(s)) feedback(v.pet(s.beast))
      break
    case 'togglePlots': {
      hidePlots = !hidePlots
      try {
        localStorage.setItem(plotsKey, hidePlots ? '1' : '0')
      } catch {
        // The current map still respects this preference without storage.
      }
      render()
      show('workshop', false, sheetPosition(control))
      break
    }
    case 'estateView':
      if (estateKeys.includes(arg)) {
        activeEstate = arg
        show('estateView')
      }
      break
    case 'locate': {
      const pin = document.querySelector(`.estate-pin[data-act="estateView:${arg}"]`)
      if (!pin) break
      newEstate = arg
      sheet.close()
      break
    }
    case 'estate':
      if (!s.estates[arg] && (screen !== 'estateView' || activeEstate !== arg)) break
      if (construction(s, arg)) {
        newEstate = arg
        const first = s.estates[arg] === 1
        const label = v.estate[arg][0]
        feedback(first ? x.estateBuilt(label) : t.elevated(label, tier(s.estates[arg])))
        if (first) sound.effect('bell')
      }
      break
    case 'refreshVisitors':
      refreshVisitors(s)
      save()
      show('gate', false, sheetPosition(control))
      toast(t.visitorsChanged)
      break
    case 'intake': {
      const amount = intake(s, n)
      if (amount) feedback(v.enrolled(amount))
      break
    }
    case 'nominate':
      if (d.id !== s.master) {
        s.heir = d.id
        feedback(v.nominated(name))
      }
      break
    case 'fly':
      if (ascend(s, d)) {
        recap = null
        menus.refresh(s.roster)
        sound.effect('bell')
        feedback(v.ascended(name), 'legacy')
      }
      break
    case 'edict':
      s.edict = !s.edict
      save()
      show(screen, false, sheetPosition(control))
      toast(s.edict ? v.autoOn : v.autoOff)
      break
    case 'retreat':
      report = retreat(s, n)
      if (report) {
        recap = null
        menus.refresh(s.roster)
        save(v.stop(report.elapsed, report.promoted))
        show('time')
      }
      break
    case 'node':
    case 'warning':
      locationId = act === 'warning' ? s.assault : n
      show('world')
      break
    case 'gift':
      if (envoy(s, locationId)) feedback(v.nodes[locationId] + ' · ' + v.trust(s.factions[locationId].trust))
      break
    case 'secret':
      if (secret(s, arg)) {
        sound.effect('bell')
        feedback(arg === 'open' ? v.secretTitle : v[arg])
      }
      break
    case 'omen': {
      const line = resolveOmen(s, arg)
      if (line) {
        save(line)
        if (screen === 'result') goBack()
        else show('world', true)
        toast(line)
      }
      break
    }
    case 'attack':
    case 'gather':
      result = expedition(s, locationId, act === 'gather')
      if (result) {
        save(t.chose(v.nodes[locationId], result.gather ? v.gathered : result.won ? v.victory : v.loss))
        show(result.gather || s.reduced || shortMotion.matches ? 'result' : 'battle')
      }
      break
    case 'back':
      goBack()
      break
    case 'close':
      sheet.close()
      break
    case 'sound':
      s.muted = !s.muted && (sheet.open || !['idle', 'failed', 'blocked'].includes(sound.status))
      updateAudio(s.muted ? null : 'bell')
      break
    case 'testSound':
      s.muted = false
      updateAudio('bell')
      break
    case 'music':
      s.music = !s.music
      updateAudio('tap')
      break
    case 'motion':
      s.reduced = !s.reduced
      save()
      show('settings')
      break
    case 'next':
      if (s.pending !== null) {
        show('event')
        break
      }
      report = null
      recap = nextMonth(s)
      save(
        recap.lines.at(-1)
          ? undefined
          : t.settled +
              ' · ' +
              Object.entries(recap.yieldAll)
                .map(([k, v]) => item[k] + (v >= 0 ? ' +' : ' ') + v)
                .join('　')
      )
      show('summary')
      break
    case 'choose': {
      const tale = tales[s.pending]
      if (!resolveEvent(s, n)) break
      const text = t.eventLine(tale[0], tale[n + 2])
      save(text)
      recap = null
      sheet.close()
      toast(text)
      break
    }
    case 'person':
      if (control.closest('#directoryList')) directoryMember = n
      selected = n
      show('person')
      break
    case 'library':
    case 'arena':
      if (sheet.open && (screen === 'journey' || screen === 'tactics')) selected = s.party[slot]
      show(act)
      break
    case 'pick':
      selected = n
      show(screen, true)
      break
    case 'job':
      if (d.trip || !jobs.includes(arg)) break
      d.job = arg
      save()
      show('person', true)
      toast(t.shift(name, jobsText[arg]))
      break
    case 'farm': {
      const farmer = s.roster.find((m) => m.id === n)
      if (!farmer || farmer.trip) break
      farmer.job = 'farm'
      save()
      show('garden', true)
      break
    }
    case 'hire':
      if (recruit(s, n)) {
        selected = n
        feedback(t.joined(nameOf(n)), 'person')
      }
      break
    case 'advance':
    case 'steady': {
      const before = strength(d)
      const ok = advance(s, d, act === 'steady')
      if (ok === null) break
      if (!ok) {
        feedback(t.fail(name))
        break
      }
      sound.effect('bell')
      save(t.rise(name, realm(d)))
      show('person')
      const power = strength(d)
      sheet.querySelector('.profile').outerHTML = `<div class="breakthrough" role="status">
        <div class="mandala"><i></i><i></i><i></i>${face(d.id)}</div>
        <div><b>${t.rise(name, realm(d))}</b><span>${t.power}　${before} → ${power} <strong>+${power - before}</strong></span></div>
      </div>`
      break
    }
    case 'upgrade': {
      if (!upgrade(s, arg)) break
      feedback(t.elevated(names[arg], tier(s.level[arg])))
      sheet.querySelector('.vista').classList.add('finished')
      break
    }

    case 'brew':
      if (brew(s, n)) {
        feedback(t.cooked(n))
        sheet.querySelector('.formula').classList.add('finished')
      }
      break
    case 'appoint':
      if (d.rank >= 3 && s.master !== selected) {
        succeed(s, d)
        feedback(t.beLord(name, s.generation), 'hall')
      }
      break
    case 'slot':
      slot = n
      show('journey', true)
      break
    case 'fight':
      result = trial(s)
      if (!result) break
      save(t.chose(trials[result.stage], result.won ? t.win : t.lose))
      show(s.reduced || shortMotion.matches ? 'result' : 'battle')
      break
    case 'fast':
      playback.speedUp()
      control.disabled = true
      break
    case 'rename': {
      const text = document.querySelector('#sectName').value.trim()
      if (text && text.length <= 6) {
        s.title = text
        feedback(t.nameChanged(text))
      } else toast(t.badname)
      break
    }
    case 'export': {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: 'application/json' }))
      link.download = t.file + '-' + (s.month + 1) + '.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 5000)
      break
    }
    case 'import':
      picker.click()
      break
    case 'replace':
      s = arg === 'load' ? imported : { ...newGame(), muted: s.muted, music: s.music, volume: s.volume }
      sound.activate(s, 'glass')
      unreadable = false
      selected = s.roster[0].id
      recap = null
      locationId = 6
      report = null
      slot = 0
      rosterView = rosterOptions()
      rosterBookmark = undefined
      newEstate = undefined
      directoryOpen = false
      directoryIndex = 0
      save()
      sheet.close()
      break
    default:
      show(act)
  }
})
picker.onchange = async () => {
  const file = picker.files[0]
  if (!file) return
  picker.value = ''
  try {
    if (file.size > 3000000) throw Error()
    imported = readSave(await file.text())
  } catch {
    toast(t.invalid)
    return
  }
  if (sheet.open && screen === 'settings') show('load')
}
sheet.addEventListener('click', (e) => {
  rememberRoster(e.target.closest('[data-act]'))
  if (e.target === sheet) sheet.close()
})
sheet.addEventListener('cancel', (event) => {
  rememberRoster()
  if (!menus.previous) return
  event.preventDefault()
  goBack()
})
sheet.addEventListener('close', () => {
  if (sheet.open) return
  menus.clear()
  riseOrder = null
  pathChoice = null
  if (directoryMember !== null) {
    const source = hud.querySelector(`#directoryList [data-act="person:${directoryMember}"]`)
    ;(source ?? hud.querySelector('.directory-toggle')).focus({ preventScroll: true })
    directoryMember = null
  }
  playback?.stop()
  playback = undefined
  screen = ''
  sound.scene(screen)
  document.body.append(notice)
  if (newEstate) {
    const pin = document.querySelector(`.estate-pin[data-act="estateView:${newEstate}"]`)
    if (pin) focusEstate(pin)
    newEstate = undefined
  }
})
function focusEstate(pin) {
  pan.scrollLeft = pin.offsetLeft - pan.clientWidth / 2
  pin.focus({ preventScroll: true })
  if (!s.reduced && !shortMotion.matches)
    pin.animate(
      [
        { filter: 'drop-shadow(0 0 0 transparent)' },
        { filter: 'drop-shadow(0 0 12px #fff89c) brightness(1.3)' },
        { filter: 'drop-shadow(0 0 0 transparent)' },
      ],
      { duration: 980, iterations: 2 }
    )
}
// A lesson can be several lines tall. Keep the bottom row of sites above it,
// including when a later lesson adds a shortcut or the device changes orientation.
function fitMapToGuide() {
  const card = hud.querySelector('.coach')?.getBoundingClientRect()
  let inset = 0
  if (card && view.clientHeight > 520) {
    const top = pan.offsetTop
    const lowest = Math.max(...Object.values(markers).map(([, y]) => y)) / 100
    const height = (card.top - top - 24) / lowest
    inset = Math.max(0, Math.ceil(view.clientHeight - top - height))
  }
  pan.style.bottom = inset + 'px'
  view.classList.toggle('guide-space', inset > 0)
}

function centerMap() {
  pan.scrollLeft = (pan.scrollWidth - pan.clientWidth) / 2
}
render()
centerMap()
window.addEventListener('resize', () => {
  fitMapToGuide()
  centerMap()
})
animateMountain(
  document.querySelector('#life'),
  () => mountainView,
  (duty) => {
    if (!s.muted) sound.activate(s, 'tap')
    rosterView = rosterOptions('', duty)
    show('roster')
  }
)
