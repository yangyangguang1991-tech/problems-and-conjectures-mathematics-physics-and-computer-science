import {discover, fold} from './data.js'

const byId = id => document.getElementById(id)
const search = byId('query')
const sort = byId('sort')
const fields = {
  series: 'All series', discipline: 'All disciplines', subject: 'All subjects', volume: 'All volumes',
  status: 'All statuses', verification: 'All levels', source: 'All sources', origin: 'All origins'
}
const keys = Object.keys(fields)
const tabs = document.querySelectorAll('[data-view]')
const size = 20
const collator = new Intl.Collator('en', {numeric: true, sensitivity: 'base'})
const join = values => values.filter(Boolean).join(' · ')
const count = (n, noun) => n.toLocaleString('en') + ' ' +
  (n === 1 ? noun : (noun === 'entry' ? 'entries' : noun + 's'))
let volumes = []
let view = 'entries'
let page = 0
let busy = false
let lastCheck = 0
let timer
let result = []

function el(tag, value, cls) {
  const node = document.createElement(tag)
  if (value) node.textContent = value
  if (cls) node.className = cls
  return node
}
function link(label, href) {
  const a = el('a', label)
  a.href = href
  return a
}
function button(label, onClick) {
  const b = el('button', label, 'action')
  b.type = 'button'
  b.addEventListener('click', onClick)
  return b
}
function actions(links) {
  const bar = el('div', '', 'links')
  for (const [href, label] of links) bar.append(link(label, href))
  return bar
}
function metadata(parent, parts) {
  if (join(parts)) parent.append(el('p', join(parts), 'meta'))
}
function detailsFor(item) {
  const box = el('details')
  box.append(el('summary', 'Research history (' + item.history.length + ')'))
  const list = el('ol', '', 'history')
  for (const event of item.history) {
    const step = el('li')
    step.append(el('strong', join([event.date, event.status])))
    if (event.note) step.append(el('p', event.note))
    if (event.url) step.append(link('Source', event.url))
    list.append(step)
  }
  box.append(list)
  return box
}
function entryRow(item) {
  const v = item.volume
  const row = el('article')
  const side = el('div')
  const copy = el('div')
  side.append(el('p', item.id, 'category'))
  metadata(side, [item.type, item.origin])
  metadata(side, [join(item.disciplines), join(item.subjects)])
  if (item.updated) metadata(side, ['Updated ' + item.updated])
  const h = el('h3')
  const first = item.links.keys().next().value
  h.append(first ? link(item.title, first) : item.title)
  copy.append(h)
  if (item.summary) copy.append(el('p', item.summary, 'summary'))
  const facts = el('dl', '', 'facts')
  function fact(label, data) {
    const value = el('dd')
    value.append(data)
    facts.append(el('dt', label), value)
  }
  fact('Problem status', item.status || 'Not supplied')
  fact('Verification', join(item.verification) || 'Not supplied')
  if (item.refs.length) {
    const refs = el('span')
    item.refs.forEach((r, i) => {
      if (i) refs.append(' · ')
      const label = [r.name, r.id].filter(Boolean).join(' ')
      refs.append(r.url ? link(label, r.url) : label)
    })
    fact('Original source', refs)
  }
  fact('Volume', link(join([v.title, v.edition]), v.url))
  copy.append(facts)
  if (item.history.length) copy.append(detailsFor(item))
  const bar = actions(item.links)
  bar.append(button('View this volume', () => choose(v, 'volumes')))
  copy.append(bar)
  row.append(side, copy)
  return row
}
function volumeRow(v, matches) {
  const row = el('article')
  const side = el('div')
  const copy = el('div')
  side.append(el('p', join([v.series, v.number ? 'Volume ' + v.number : '']), 'category'))
  metadata(side, [v.identifier, v.edition, v.language])
  metadata(side, [...v.disciplines, ...v.subjects])
  metadata(side, [v.updated && 'Updated ' + v.updated])
  if (matches) {
    const label = matches === v.entries.length ? count(matches, 'entry') : matches + ' of ' + count(v.entries.length, 'entry')
    side.append(button('Browse ' + label, () => choose(v, 'entries')))
  } else if (v.entries.length) {
    metadata(side, [count(v.entries.length, 'entry') + ' in this volume'])
  } else if (v.declared !== null) {
    metadata(side, [count(v.declared, 'entry') + ' reported by the volume'])
  }
  const h = el('h3')
  h.append(link(v.title, v.url))
  copy.append(h)
  if (v.description && v.description !== v.title) copy.append(el('p', v.description, 'summary'))
  for (const note of v.warnings) copy.append(el('p', note, 'meta'))
  copy.append(actions(v.links))
  row.append(side, copy)
  return row
}
function notice(title, message, retry = false) {
  byId('message').textContent = title
  byId('detail').textContent = message
  byId('retry').hidden = !retry
  byId('notice').hidden = false
}
function setFilters(visible) {
  byId('filters').hidden = !visible
  byId('toggle').setAttribute('aria-expanded', String(visible))
}
function fillFields() {
  const options = Object.fromEntries(keys.map(key => [key, new Map()]))
  function add(key, values) {
    for (const label of values) if (label) options[key].set(fold(label), label)
  }
  function categories(data) {
    add('discipline', data.disciplines)
    add('subject', data.subjects)
  }
  for (const v of volumes) {
    add('series', [v.series])
    options.volume.set(v.name, join([v.identifier, v.title]))
    categories(v)
    for (const item of v.entries) {
      categories(item)
      add('status', [item.status])
      add('origin', [item.origin])
      add('verification', item.verification)
      add('source', item.refs.map(r => r.name))
    }
  }
  for (const key of keys) {
    const field = byId(key)
    const choices = [...options[key]]
    if (key !== 'volume') choices.sort((a,b) => collator.compare(a[1], b[1]))
    const group = document.createDocumentFragment()
    group.append(new Option(fields[key], ''))
    for (const [value, label] of choices) group.append(new Option(label, value))
    field.replaceChildren(group)
    field.disabled = !choices.length
  }
}

function selected(values, key) {
  return !key || values.some(x => fold(x) === key)
}
function results(filters, words) {
  const f = filters
  const accepts = (data, vol) =>
    selected(data.disciplines, f.discipline) && selected(data.subjects, f.subject) &&
    words.every(word => data.terms.includes(word) || vol.terms.includes(word))
  const entryRequired = f.status || f.origin || f.verification || f.source
  const rows = []
  let entries = 0
  let books = 0
  const series = new Set()
  for (const v of volumes) {
    if ((f.volume && v.name !== f.volume) || (f.series && fold(v.series) !== f.series)) continue
    let found = 0
    for (const item of v.entries) {
      if (!accepts(item, v) || (f.status && fold(item.status) !== f.status) ||
          (f.origin && fold(item.origin) !== f.origin) ||
          !selected(item.verification, f.verification) ||
          (f.source && !item.refs.some(r => fold(r.name) === f.source))) continue
      found++
      if (view === 'entries') rows.push(item)
    }
    if (found || (!entryRequired && accepts(v, v))) {
      if (view === 'volumes') rows.push({book: v, matches: found})
      books++
      series.add(fold(v.series))
      entries += found
    }
  }
  const key = sort.value
  const order = x => x.book || x
  if (key !== 'series') rows.sort((a, b) => {
    const x = order(a), y = order(b)
    if (key === 'updated') return collator.compare(y.updated, x.updated)
    if (key === 'id') return collator.compare(x.id || x.identifier || x.name, y.id || y.identifier || y.name)
    return collator.compare(x.title, y.title)
  })
  return {rows, entries, books, series: series.size}
}
function displayPage(move = false) {
  const pages = Math.ceil(result.length / size)
  page = Math.max(0, Math.min(page, pages - 1))
  const start = size * page
  byId('library').replaceChildren(...result.slice(start, start + size).map(item =>
    item.book ? volumeRow(item.book, item.matches) : entryRow(item)))
  byId('pager').hidden = pages < 2
  byId('position').textContent = pages ? 'Page ' + (page + 1) + ' of ' + pages : ''
  byId('next').disabled = page >= pages - 1
  byId('prev').disabled = page === 0
  if (move) {
    const area = byId('results-head')
    area.tabIndex = -1
    area.focus({preventScroll: true})
    area.scrollIntoView({block: 'start'})
  }
}
function render() {
  if (busy) return
  const f = {}
  for (const key of keys) {
    f[key] = byId(key).value
    byId(key).classList.toggle('active', Boolean(f[key]))
  }
  const n = Object.values(f).filter(Boolean).length
  byId('toggle').querySelector('span').textContent = n ? 'Filters (' + n + ')' : 'Filters'
  byId('reset').hidden = !(n || search.value)
  const words = fold(search.value).split(/\s+/).filter(Boolean)
  const output = results(f, words)
  result = output.rows
  byId('counts').textContent = join([count(output.entries, 'entry'), count(output.books, 'volume'),
    output.series.toLocaleString('en') + ' series'])
  for (const tab of tabs) tab.setAttribute('aria-pressed', String(view === tab.dataset.view))
  byId('notice').hidden = true
  if (!volumes.length) {
    notice('No public volumes are listed yet.', 'As volumes are published, their entries and research histories will appear here.')
  } else if (!result.length && output.books && view === 'entries') {
    notice('No indexed entries in this selection', 'Switch to Volumes to open the corresponding repositories.')
  } else if (!result.length) {
    notice('No matching ' + view, 'Change a filter or clear the search to see more results.')
  }
  page = 0
  displayPage()
}
function reset() {
  search.value = ''
  for (const key of keys) byId(key).value = ''
  render()
}
function choose(v, next) {
  view = next
  byId('volume').value = v.name
  render()
  byId('browse').scrollIntoView({block: 'start'})
  const control = byId('filters').hidden ? byId('toggle') : byId('volume')
  control.focus({preventScroll: true})
}
function warnings() {
  const box = byId('warnings')
  const affected = volumes.filter(v => v.warnings.length)
  if (!affected.length) return
  const more = el('details')
  more.append(el('summary', 'Check metadata for ' + count(affected.length, 'volume') + '. Entry totals may be incomplete.'))
  const list = el('ul')
  for (const v of affected) {
    const line = el('li')
    line.append(link(v.title, v.url), ' — ' + v.warnings.join(' '))
    list.append(line)
  }
  more.append(list)
  box.replaceChildren(more)
  box.hidden = false
}

function clearDirectory() {
  clearTimeout(timer)
  volumes = []
  result = []
  search.value = ''
  fillFields()
  for (const id of ['warnings', 'library', 'counts', 'position']) byId(id).replaceChildren()
  for (const id of ['workspace', 'results-head', 'warnings', 'pager']) byId(id).hidden = true
}
async function load() {
  if (busy) return
  busy = true
  clearDirectory()
  byId('refresh').disabled = true
  notice('Checking the public directory…', 'Reading the current list of volumes from GitHub.')
  try {
    volumes = await discover()
    fillFields()
    warnings()
    byId('workspace').hidden = false
    byId('results-head').hidden = false
    if (volumes.length && volumes.every(v => !v.entries.length)) view = 'volumes'
  } catch {
    clearDirectory()
    notice('The directory is temporarily unavailable.', 'Please retry or use GitHub search to browse public repositories.', true)
  } finally {
    lastCheck = Date.now()
    byId('refresh').disabled = false
    busy = false
  }
  if (!byId('workspace').hidden) render()
}

for (const key of keys) byId(key).addEventListener('change', render)
for (const tab of tabs) tab.addEventListener('click', () => { view = tab.dataset.view; render() })
byId('reset').addEventListener('click', reset)
byId('toggle').addEventListener('click', () => setFilters(byId('filters').hidden))
byId('prev').addEventListener('click', () => { page--; displayPage(true) })
byId('next').addEventListener('click', () => { page++; displayPage(true) })
byId('refresh').addEventListener('click', load)
byId('retry').addEventListener('click', load)
sort.addEventListener('change', render)
search.addEventListener('input', () => {
  clearTimeout(timer)
  timer = setTimeout(render, 100)
})
window.addEventListener('pageshow', e => { if (e.persisted) load() })
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && Date.now() - lastCheck > 300000) load()
})
setFilters(!window.matchMedia('(max-width: 680px)').matches)
load()
