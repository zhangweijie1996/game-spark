import { v4 as v, ui as t, journeyText as x, tier, item } from './copy.js'
import { estateKeys, estateFee } from './lineage.js'
import { button, panel } from './ui.js'
import { icon } from './icons.js'
import { forgeLink } from './studio.js'
import { tripLink } from './journeys.js'

// The positions mark the feet of the buildings, on the same plane as the old signs.
// Keep the practice court and the four walking paths clear.
const foundations = {
  forge: [66, 36],
  ward: [59, 71],
  cave: [91, 64],
  beast: [34.8, 57.5],
  shrine: [37.5, 34],
  array: [44, 76],
}
export const estateArt = (k) =>
  `<span class="estate-art" aria-hidden="true" style="${panel(estateKeys.indexOf(k), 3, 2)}"></span>`

export function mapEstates(s, latest, hidePlots = false) {
  return estateKeys
    .filter((k) => !hidePlots || s.estates[k] > 0)
    .map((k) => {
      const [left, top] = foundations[k]
      const name = v.estate[k][0]
      const level = s.estates[k]
      const state = !level ? ' planned' : latest === k ? ' new-estate' : ''
      return `<button type="button" class="estate-pin${state}" data-act="estateView:${k}"
       style="left:${left}%;top:${top}%" aria-label="${name} ${level ? tier(level) : x.planned}">
       ${estateArt(k)}<span class="estate-plaque">${name}<small>${level || '+'}</small></span></button>`
    })
    .join('')
}
export function estateAction(s, k) {
  const level = s.estates[k],
    fee = estateFee(s, k)
  const price = `<span class="cost${s.jade < fee ? ' poor' : ''}">${icon('jade')}${fee}</span>`
  return button(
    (level ? 'estate:' : 'estateView:') + k,
    level === 5 ? t.top : (level ? t.upgrade : x.newEstate) + price,
    level ? '' : 'primary',
    level === 5 || (level > 0 && s.jade < fee)
  )
}

export function workshopList(s, hidePlots = false) {
  const built = estateKeys.filter((k) => s.estates[k]).length
  return (
    `<div class="line"><b>${x.newSite(built)}</b>${built < estateKeys.length ? button('togglePlots', hidePlots ? x.showPlots : x.hidePlots, 'plot-toggle') : ''}</div>
  <small>${x.locateHint}</small>` +
    estateKeys
      .map((k) => {
        const [name, tip] = v.estate[k],
          level = s.estates[k]
        const art = `<button class="estate-mini" data-act="estateView:${k}" aria-label="${x.openEstate(name)}">${estateArt(k)}</button>`
        return `<div class="row estate-row${level ? '' : ' blueprint'}">${art}
      <span class="grow"><b>${name} · ${level ? tier(level) : v.notBuilt}</b>
      <small>${tip}</small>${level ? button('locate:' + k, x.locate, 'location-link') : ''}</span>
      ${estateAction(s, k)}</div>`
      })
      .join('')
  )
}

export function petOptions(s) {
  return `<div class="line pet-options"><b>${v.pet(s.beast)}</b><small>${item.ore} ${s.ore}</small>${button('pet', v.trainPet, 'primary', s.estates.beast <= s.beast || s.ore < 2 || s.herb < 60)}</div><p>${v.petTip}</p>`
}

export function estateSheet(s, d, k) {
  const level = s.estates[k]
  const other = k === 'beast' ? s.beast : s.generation - 1
  if (!level) {
    const fee = estateFee(s, k)
    const short = fee > s.jade
    return `<div class="estate-hero">${estateArt(k)}
      <div><small>${x.afterBuild}</small><h3>${x.effects[k](1, other)}</h3><p>${v.estate[k][1]}</p></div></div>
      <div class="line plot-fee"><b>${x.price(fee)}</b><small>${short ? x.short(fee - s.jade) : x.rest(s.jade - fee)}</small></div>
      <div class="actions">${button('back', t.cancel)}${button('estate:' + k, x.confirmBuild, 'primary', short)}</div>`
  }
  const effect = x.effects[k](level, other)
  const header = `<div class="estate-hero">${estateArt(k)}
    <div><small>${tier(level)} · ${x.benefit}</small><h3>${effect}</h3><p>${v.estate[k][1]}</p></div></div>`
  let tools
  switch (k) {
    case 'forge':
      tools = forgeLink(d) + tripLink(s)
      break
    case 'beast':
      tools = petOptions(s) + button('outings:ore', x.quarry(x.sites.ore, item.ore))
      break
    case 'ward':
      tools = button('world', v.atlas, 'primary')
      break
    case 'shrine':
      tools = button('legacy', v.chronicle, 'primary')
      break
    case 'cave':
      tools = button('roster', t.status, 'primary') + button('time', v.time)
      break
    case 'array':
      tools = button('tactics', v.troops, 'primary') + button('journey', t.journey)
      break
  }
  return (
    header +
    `<div class="line">${button('locate:' + k, x.locate)}${estateAction(s, k)}</div><hr><div class="estate-use">${tools}</div>`
  )
}
