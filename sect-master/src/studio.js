import { ui as t, studio as u, v4 as v, item, tier, books, journeyText as x } from './copy.js'
import { button, face, panel } from './ui.js'
import { icon } from './icons.js'
import { nameOf } from './lineage.js'
import { affinityOf, materials } from './roots.js'
import { tile, relic, effectLine, stockRow, affinityText } from './journeys.js'
import { formationPower, learnCost, renown } from './game.js'
import {
  slots,
  forms,
  weaponBonus,
  recipes,
  equipped,
  itemBonus,
  gearOrder,
  odds,
  qualityPower,
  tierPower,
  traitCounts,
  traitRange,
} from './artifice.js'
import { manuals, cycle, counters, feeds, effect, gradeOf, promotions, skills, resonance } from './manuals.js'

const art = (i) => `<span class="artifact" aria-hidden="true" style="${panel(i, 3, 4)}"></span>`
function recipeArt(id) {
  const { art: index, form, polish } = recipes[id]
  if (index !== undefined) return art(index)
  const position = forms[form].art
  return polish ? relic(position * 2 + polish - 1) : tile(position)
}
const quality = (q) => `<span class="quality q${q}">${u.quality[q]}</span>`
const priceLine = (s, price, stock = false) =>
  Object.entries(price)
    .map(
      ([k, n]) =>
        `<span class="material ${s[k] < n ? 'poor' : ''}">${item[k]} ${stock ? u.cost(n, s[k]) : n}</span>`
    )
    .join('')
const stockList = (s, price) =>
  `<div class="payment"><small>${u.costHead}</small><div>${priceLine(s, price, true)}</div></div>`
const stat = (key, n) => `${u.stats[key]} +${n}${key === 'chance' ? '%' : ''}`
const gift = (id) => (recipes[id].gift ? stat(...recipes[id].gift) : u.standard)
const power = (piece, lv, d) =>
  tierPower[recipes[piece.recipe].slot] * lv + itemBonus(piece, 'power') + weaponBonus(d, 'power', piece)
const layout = (content) => `<div class="studio">${content}</div>`

export function gearLinks(d) {
  const offer = d.gear?.pending
  const links = slots
    .map((slot) => {
      const piece = equipped(d, slot)
      const pending = offer && recipes[offer.recipe].slot === slot
      return button(
        'foundry:' + slot,
        (piece ? recipeArt(piece.recipe) : art(slot === 'weapon' ? 0 : 3)) +
          `<span><b>${piece ? u.recipes[piece.recipe] : u.slots[slot]}</b><small>${pending ? u.compare : piece ? u.quality[piece.quality] + ' · ' + tier(d[slot]) : u.empty}</small></span>`,
        'gear-link' + (pending ? ' on' : '')
      )
    })
    .join('')
  return layout(
    `<div class="line"><b>${u.gearTitle}</b><small>${u.overview}</small></div><div class="pair">${links}</div>`
  )
}

export function forgeLink(d) {
  return button(
    'foundry:weapon',
    art(11) +
      `<span><b>${u.routeToForge(nameOf(d.id))}</b><small>${d.gear?.pending ? u.compare : u.overview}</small></span>` +
      icon('more'),
    'studio forge-link'
  )
}

const pieceCard = (piece, level, label, d) => {
  const { recipe: id, quality: q, traits } = piece
  const { form, slot, gift } = recipes[id]
  return `<div class="piece q${q}"><div class="piece-core">${recipeArt(id)}
    <div><small>${label}</small><strong>${u.recipes[id]}</strong> ${quality(q)}
    <b>${u.levelOf(level, power(piece, level, d))}</b>
    <small>${u.gearInfo(tierPower[slot] * level, qualityPower[q])}</small></div></div>
    ${form ? effectLine(d.id, form) : ''}<div class="affixes">${gift ? `<span class="gift">${u.inherent} · ${stat(...gift)}</span>` : ''}
    ${traits.map(([key, n]) => `<span>${u.traits[key]} · ${stat(key, n)}</span>`).join('') || `<small>${u.old}</small>`}</div></div>`
}

function compare(d, offer) {
  const slot = recipes[offer.recipe].slot
  const old = equipped(d, slot),
    lv = d[slot]
  const frontDiff = weaponBonus(d, 'vanguard', offer) - weaponBonus(d, 'vanguard', old)
  return layout(`<h3>${u.compareTitle(nameOf(d.id))}</h3><p>${u.compareHelp}</p>
    <div class="pair compare">${pieceCard(old, lv, u.worn, d)}${pieceCard(offer, lv, u.newItem, d)}</div>
    <div class="diff">${u.powerDiff} ${delta(power(offer, lv, d) - power(old, lv, d))}${frontDiff ? `<small>${u.activeSpear(delta(frontDiff))}</small>` : ''}</div>
    <div class="pair options">${button('choosePiece:keep', u.keep)}${button('choosePiece:take', u.take, 'primary')}</div><p>${u.jobsInfo}</p>`)
}
const reason = (order) =>
  order.blocked === 'shop'
    ? u.forgeRequired(order.required)
    : order.blocked === 'cost'
      ? u.shortage
      : order.blocked === 'max'
        ? t.top
        : ''

function formPicker(d, chosen) {
  const preferred = affinityOf(d.id).form
  const controls = Object.keys(forms)
    .map((form) => {
      const label = x.forms[form]
      const bonus = effectLine(d.id, form, true)
      return `<button type="button" data-act="form:${form}" class="weapon-shape" aria-pressed="${form === chosen}">
      ${recipeArt(forms[form].sample)}${form === preferred ? `<i>${x.fav}</i>` : ''}
      <b>${label}</b><small>${bonus}</small></button>`
    })
    .join('')
  return `<div class="form-picker"><div class="line"><b>${x.pickForm}</b><small>${affinityText(d.id)}</small></div>
     <div class="weapon-row" role="group" aria-label="${x.pickForm}">${controls}</div>${effectLine(d.id, chosen)}</div>`
}

export function foundry(s, d, slot, chosen = 'sword') {
  if (d.gear?.pending) return compare(d, d.gear.pending)
  const worn = equipped(d, slot)
  const tabs = slots.map((k) => button('foundry:' + k, u.slots[k], k === slot ? 'on' : '')).join('')
  let intro
  if (worn) {
    const order = gearOrder(s, d, worn.recipe, true)
    intro = pieceCard(worn, d[slot], u.worn, d)
    if (order.blocked !== 'max') {
      intro += `<div class="line temper"><span>${stat('power', tierPower[slot])}<small>${priceLine(s, order.price)}</small></span>
         ${button('temper', u.temperTo(d[slot] + 1) + (order.blocked ? ' · ' + reason(order) : ''), '', !!order.blocked)}</div>`
    }
  } else {
    intro = `<div class="smith-intro">${art(11)}<div><strong>${u.slots[slot]} · ${u.empty}</strong><small>${u.slotHint[slot]}</small></div></div>`
  }
  const cards = Object.keys(recipes)
    .filter((key) => recipes[key].slot === slot && (slot !== 'weapon' || recipes[key].form === chosen))
    .map((key) => {
      const order = gearOrder(s, d, key)
      return button(
        'recipe:' + key,
        recipeArt(key) +
          `<b>${u.recipes[key]}</b><small>${gift(key)}</small>
      <span class="recipe-cost">${priceLine(s, order.price)}</span>
      <span class="deal ${order.blocked ? 'locked' : ''}">${reason(order) || u[order.kind]}</span>`,
        'recipe'
      )
    })
    .join('')
  return layout(`<div class="line"><b>${u.forge(nameOf(d.id), s.estates.forge)}</b>${button('outings', x.toGather, 'find-materials')}</div>
    <div class="pair options">${tabs}</div>${intro}
    ${slot === 'weapon' ? formPicker(d, chosen) : ''}
    <div class="line"><b>${u.blueprints}</b><small>${u.inspect}</small></div><div class="triad recipes">${cards}</div>
    <div class="line"><b>${x.owned}</b><small>${x.gatherHint}</small></div>${stockRow(s)}
    <div class="actions">${button('workshop', s.estates.forge ? u.expand : u.build)}${button('outings:ore', u.mine)}${button('furnace', t.brew)}</div>
    <p>${u.source}</p>`)
}

function matrix(s, id) {
  const rows = odds(s, id)
    .map(
      (n, q) =>
        `<div>${quality(q)}<b>${n}%</b><small>${stat('power', qualityPower[q])}</small><small>${u.traitsCount(traitCounts[q])}</small></div>`
    )
    .join('')
  const lines = Object.keys(u.traits)
    .map(
      (key) =>
        `<small>${u.traits[key]} · ${stat(key, traitRange(key, 0)[0] + '–' + traitRange(key, 4)[1])}</small>`
    )
    .join('')
  return `<b>${u.probability}</b><div class="matrix">${rows}</div><details><summary>${u.range}</summary><div class="pair">${lines}</div><p>${u.higher}${u.jobsInfo}</p></details>`
}

export function smithSheet(s, d, order) {
  const { kind, recipe: id, slot, level, blocked } = order
  const upgrade = kind === 'temper'
  const lv = level || 1
  const piece = equipped(d, slot)
  const info = upgrade
    ? `${u.levelOf(lv, power(piece, lv, d))} → ${u.levelOf(lv + 1, power(piece, lv + 1, d))}`
    : `${u.tierEffect(lv, tierPower[slot] * lv)}<br>${u.recipeEffect(recipes[id].gift ? gift(id) : u.noGift)}`
  const short = Object.entries(order.price)
    .filter(([k, n]) => materials.includes(k) && s[k] < n)
    .map(([k, n]) => button('outings:' + k, x.lack(item[k], n - s[k]), 'shortage'))
    .join('')
  return layout(`<div class="smith-intro big">${recipeArt(id)}<div><small>${nameOf(d.id)} · ${u.slots[slot]}</small><h3>${u[kind]} · ${u.recipes[id]}</h3><b>${info}</b></div></div>
    ${recipes[id].form ? effectLine(d.id, recipes[id].form) : ''}
    <p>${u[kind + 'Hint']}</p>${upgrade ? '' : matrix(s, id)}${stockList(s, order.price)}
    ${short ? `<div class="shortcuts">${short}</div>` : ''}
    <div class="actions">${button('back', t.cancel)}${button('smith', reason(order) || u.confirmAction(u[kind]), 'primary', !!blocked)}</div>`)
}

const element = (key) => u.elements[manuals[key].element]
const seal = (key) => `<span class="seal ${manuals[key].element}">${element(key)}</span>`
const levelLabel = (d, key) => (d.books[key] ? u.bookLevel(u.grades[gradeOf(d, key)], d.books[key]) : t.book(0))
const effects = (key, level, grade) =>
  Object.keys(manuals[key].rates)
    .map((k) => stat(k, effect(key, k, level, grade)))
    .join(' · ')
const leading = (d, key) => (d.mainBook === key ? `<span class="main-seal">${u.lead}</span>` : '')

export function bookList(s, d) {
  const collection = skills
    .map((key) => {
      const grade = gradeOf(d, key)
      const n = d.books[key]
      const ready = promotions[grade] && n >= promotions[grade].level
      return button(
        'manual:' + key,
        art(manuals[key].art) +
          `<span class="book-title"><span>${seal(key)}<b>${books[key][0]}</b>${leading(d, key)}</span>
     <small>${n ? '' : u.perLevel + ' '}${effects(key, n || 1, grade)}</small></span>
     <span class="book-rank">${levelLabel(d, key)}${ready ? `<small>${u.promotionReady}</small>` : ''}</span>` +
          icon('more'),
        'book-line' + (d.mainBook === key ? ' on' : '')
      )
    })
    .join('')
  return layout(
    `<small>${t.bookLvl(s.level.library)} · ${u.bookHint}</small><div class="collection">${collection}</div>`
  )
}

const bookHeader = (d, key) => `<div class="smith-intro big">${art(manuals[key].art)}
  <div><small>${nameOf(d.id)} · ${levelLabel(d, key)}</small><h3>${seal(key)} ${books[key][0]} ${leading(d, key)}</h3>
  <b>${u.relation(element(key), element(feeds(key)), element(counters(key)), element(cycle.find((m) => counters(m) === key)))}</b></div></div>`

function studyOffer(s, d, key, raising) {
  const level = d.books[key],
    grade = gradeOf(d, key)
  const upgrade = promotions[grade]
  if (raising ? !upgrade : level >= 5) return null
  const price = raising ? { jade: upgrade.jade, fame: upgrade.fame } : { jade: learnCost(d, key) }
  const label = raising ? u.gradeNext(u.grades[grade + 1]) : u.nextLevel(level + 1)
  const next = raising ? effects(key, level, grade + 1) : effects(key, level + 1, grade)
  const limit = raising
    ? level < upgrade.level
      ? u.gradeReq(upgrade.level)
      : ''
    : level >= s.level.library
      ? t.bookCap
      : ''
  const blocked = limit || (Object.entries(price).some(([k, n]) => s[k] < n) ? u.shortage : '')
  return { label, price, next, limit, blocked }
}

export function manualSheet(s, d, key) {
  const n = d.books[key]
  const upgrade = (raising) => {
    const offer = studyOffer(s, d, key, raising)
    if (!offer) return ''
    const { label, price, next, limit, blocked } = offer
    return `<div class="study-upgrade"><div><b>${label}</b><small>${limit || next}</small>
       <div>${priceLine(s, price)}</div></div>${button(raising ? 'study:grade' : 'study:level', raising ? u.gradePromote : t.learn, raising ? '' : 'primary', !!blocked)}</div>`
  }
  const active = d.mainBook === key
  const action = active ? button('lead:none', u.release) : button('lead:' + key, u.activate, 'on')
  return layout(`${bookHeader(d, key)}<div class="book-bonus"><small>${u.powers}</small><b>${n ? effects(key, n, gradeOf(d, key)) : t.book(0)}</b></div>
    ${upgrade(false)}${upgrade(true)}
    <p>${u.gradeTip}</p>
    ${n ? `<div class="line"><small>${u.free}</small>${action}</div>` : `<small>${u.needsTraining}</small>`}`)
}

export function studySheet(s, d, key, raising) {
  const { label, next, price, blocked } = studyOffer(s, d, key, raising)
  const loss = raising ? renown(s) - renown({ ...s, fame: s.fame - price.fame }) : 0
  return layout(`${bookHeader(d, key)}
    <div class="study-compare"><div><small>${u.before}</small>${d.books[key] ? effects(key, d.books[key], gradeOf(d, key)) : t.book(0)}</div>
    <div><small>${label}</small><b>${next}</b></div></div>
    ${stockList(s, price)}${loss > 0 ? `<p class="poor">${u.repLoss(loss)}</p>` : ''}
    <div class="actions">${button('back', t.cancel)}${button('acceptStudy', u.confirmAction(raising ? u.gradePromote : t.learn), 'primary', !!blocked)}</div>`)
}

const signed = (n) => (n > 0 ? '+' + n : String(n))
const delta = (n) => `<b class="${n < 0 ? 'poor' : n > 0 ? 'gain' : ''}">${signed(n)}</b>`
const against = (enemy) => (enemy ? u.enemyBrief(element(enemy)) : u.noEnemy)
export function tacticsLink(formation, world = false) {
  return button(
    'tactics:' + (world ? 'map' : 'trial'),
    `<span>${u.routes.tactics}</span><span>${formation.enemy ? seal(formation.enemy) : ''} ${against(formation.enemy)}</span>${delta(formation.bonus)}` +
      icon('more'),
    'studio tactics-link'
  )
}

export function outcome(formation) {
  if (!formation?.books.some(Boolean)) return ''
  return `<div class="line summary-bonus"><small>${against(formation.enemy)} · ${u.result} ${signed(formation.bonus)}</small><b>${t.power} ${formation.total}</b></div>`
}
const turn = (from, to, n) =>
  `<span>${from ? seal(from) : '–'} → ${to ? seal(to) : '–'} ${n > 0 ? u.supports : n < 0 ? u.conflicts : u.neutral} ${delta(n)}</span>`
const rule = (relation, step) => {
  let book = cycle[0]
  const line = [seal(book)]
  for (let i = 0; i < cycle.length; i++) {
    book = step(book)
    line.push(relation, seal(book))
  }
  return `<div class="cycle">${line.join(' ')}</div>`
}

export function tactics(s, slot, opponent) {
  const group = s.party.map((id) => s.roster.find((d) => d.id === id))
  const d = group[slot]
  const { base, total, bonus, duels, links, enemy } = formationPower(s, s.party, opponent)
  const team = group
    .map((m, i) => {
      const key = m.mainBook
      return button(
        'tacticSlot:' + i,
        `<small>${u.slotNames[i]}</small>${face(m.id)}
      <b>${nameOf(m.id)}</b><span>${key ? seal(key) + books[key][0] : u.none}</span>${enemy ? `<small>${u.versus} ${delta(duels[i])}</small>` : ''}`,
        slot === i ? 'on' : ''
      )
    })
    .join('')
  const lines = links.map((n, i) => turn(group[i].mainBook, group[i + 1].mainBook, n)).join('')
  const learned = skills.filter((k) => d.books[k])
  const choices = [...learned, null]
    .map((key) => {
      const projected = resonance(
        group.map((m) => (m === d ? { ...d, mainBook: key } : m)),
        enemy
      )
      const active = key === d.mainBook
      return button(
        'lead:' + (key || 'none'),
        `<span>${key ? seal(key) + books[key][0] : u.none}${active ? icon('check') : ''}</span>
      <small>${u.previewPower(base + projected.bonus)} ${active ? '' : delta(projected.bonus - bonus)}</small>`,
        active ? 'on' : ''
      )
    })
    .join('')
  return layout(`<div class="scoreboard"><div><small>${enemy ? u.enemy(books[enemy][0], element(enemy)) : u.noEnemy}</small>
    <b>${u.initial} ${base}　${u.result} ${delta(bonus)}</b></div>
    <div><small>${u.total}</small><strong>${total}</strong></div></div>
    <div class="triad team">${team}</div>
    <div class="pair flows">${lines}</div>
    <div class="line"><b>${u.chooseLead(nameOf(d.id))}</b>${button('library', t.learn, 'primary')}</div>
    ${learned.length ? `<small>${u.changeManual}</small><div class="pair main-choices">${choices}</div>` : `<small>${u.noManual}</small>`}
    <hr>${rule(u.flow, feeds)}${rule(u.beat, counters)}<p>${u.teamRule}</p>`)
}
