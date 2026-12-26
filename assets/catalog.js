import {discover, fold} from './data.js?directory=4'
import {kinds, groups} from './relations.js?directory=3'

const noun = {entries:'entry', objects:'research object', families:'problem family', articles:'article', volumes:'volume'}
const headings = {entries:'Entries', objects:'Research objects', families:'Problem families', articles:'Articles', volumes:'Volumes'}

const byId = id => document.getElementById(id)
const search = byId('query')
const sort = byId('sort')
const fields = {
  series: 'All series', discipline: 'All disciplines', subject: 'All subjects', volume: 'All volumes',
  status: 'All statuses', verification: 'All levels', source: 'All sources', origin: 'All origins',
  objects: 'All research objects', families: 'All problem families', articles: 'All articles'
}
const facets = Object.keys(fields)
const keys = [...facets, 'volumeType', 'coverage']
const relationFilters = ['objects', 'families', 'articles']
const tabs = document.querySelectorAll('[data-view]')
const size = 20
const collator = new Intl.Collator('en', {numeric: true, sensitivity: 'base'})
const join = values => values.filter(Boolean).join(' · ')
const count = (n, noun) => n.toLocaleString('en') + ' ' +
  (n === 1 ? noun : (noun.endsWith('y') ? noun.slice(0, -1) + 'ies' : noun + 's'))
let volumes = []
let view = 'entries'
let page = 0
let busy = false
let lastCheck = 0
let timer
let result = []
let focus = null
let trail = []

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
function connections(item) {
  const panel = el('div', '', 'relations')
  for (const kind of kinds) {
    const adjacent = item.related[kind]
    if (!adjacent.size) continue
    const details = el('details')
    const title = kind === 'entries' && item.kind === 'entries' ? 'Related entries' : headings[kind]
    details.append(el('summary', title + ' (' + adjacent.size + ')'))
    function populate() {
      if (!details.open || details.children.length > 1) return
      const list = el('ul')
      for (const [other, notes] of [...adjacent].sort(([a],[b]) => collator.compare(a.id,b.id))) {
        const li = el('li')
        const target = button(join([other.id, other.title]), () => follow(other, target))
        li.append(target)
        for (const note of notes) li.append(el('p', note))
        list.append(li)
      }
      details.append(list)
    }
    details.addEventListener('toggle', populate)
    panel.append(details)
  }
  return panel
}
function recordRow(item) {
  const v = item.volume
  const row = el('article')
  const side = el('div')
  const copy = el('div')
  side.append(el('p', item.id, 'category'))
  metadata(side, [item.type, item.origin, item.coverage === 'joint' && 'Joint study'])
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
  if (item.kind === 'entries') {
    fact('Problem status', item.status || 'Not supplied')
    fact('Verification', join(item.verification) || 'Not supplied')
  }
  if (item.authors.length) fact('Authors', item.authors.join(', '))
  if (item.kind === 'articles') fact('Coverage', count(item.related.entries.size, 'entry'))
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
  const panel = connections(item)
  if (panel.childElementCount) copy.append(panel)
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
  metadata(side, [v.volumeType !== 'Unspecified' && v.volumeType + ' volume', v.identifier, v.edition, v.language])
  metadata(side, [...v.disciplines, ...v.subjects])
  metadata(side, [v.updated && 'Updated ' + v.updated])
  for (const kind of kinds) {
    const n = matches[kind]
    const total = v[kind].length
    if (n) {
      const label = (n < total ? n + ' of ' : '') + count(total, noun[kind])
      side.append(button('Browse ' + label, () => choose(v, kind)))
    } else if (total) {
      metadata(side, [count(total, noun[kind]) + ' in this volume'])
    } else if (kind === 'entries' && v.declared !== null) {
      metadata(side, [count(v.declared, 'entry') + ' reported by the volume'])
    }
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
  const options = Object.fromEntries(facets.map(key => [key, new Map()]))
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
    for (const kind of kinds) for (const item of v[kind]) {
      categories(item)
      if (kind !== 'entries') {
        options[kind].set(fold(item.id), join([item.id, item.title]))
        continue
      }
      add('status', [item.status])
      add('origin', [item.origin])
      add('verification', item.verification)
      add('source', item.refs.map(r => r.name))
    }
  }
  for (const key of facets) {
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
function results(f, words) {
  const accepts = (data, vol) =>
    selected(data.disciplines, f.discipline) && selected(data.subjects, f.subject) &&
    words.every(word => data.terms.includes(word) || vol.terms.includes(word))
  const entryRequired = f.status || f.origin || f.verification || f.source
  const matchesEntry = e => (!f.status || fold(e.status) === f.status) &&
    (!f.origin || fold(e.origin) === f.origin) && selected(e.verification, f.verification) &&
    (!f.source || e.refs.some(r => fold(r.name) === f.source))
  const constraints = relationFilters.filter(k => f[k] || (k === 'articles' && f.coverage))
  function matches(item) {
    // Each set of entry criteria must hold on the same linked problem.
    if (entryRequired && !(item.kind === 'entries' ? matchesEntry(item) :
      [...item.related.entries.keys()].some(matchesEntry))) return false
    for (const kind of constraints) {
      const test = node => (!f[kind] || f[kind] === fold(node.id)) &&
        (kind !== 'articles' || !f.coverage || f.coverage === node.coverage)
      if (!(kind === item.kind ? test(item) : [...item.related[kind].keys()].some(test))) return false
    }
    return true
  }
  const rows = []
  const totals = {...groups(() => 0), volumes: 0}
  const series = new Set()
  for (const v of volumes) {
    if ((f.volume && v.name !== f.volume) || (f.series && fold(v.series) !== f.series) ||
        (f.volumeType && v.volumeType !== f.volumeType)) continue
    const found = groups(() => 0)
    for (const kind of kinds) {
      for (const item of v[kind]) {
        if (!accepts(item, v) || !matches(item)) continue
        found[kind]++
        totals[kind]++
        if (view === kind) rows.push(item)
      }
    }
    if (Object.values(found).some(Boolean) ||
        (!entryRequired && !constraints.length && accepts(v, v))) {
      if (view === 'volumes') rows.push({book: v, matches: found})
      totals.volumes++
      series.add(fold(v.series))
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
  return {rows, totals, series: series.size}
}
function displayPage(move = false) {
  const pages = Math.ceil(result.length / size)
  page = Math.max(0, Math.min(page, pages - 1))
  const start = size * page
  byId('library').replaceChildren(...result.slice(start, start + size).map(item =>
    item.book ? volumeRow(item.book, item.matches) : recordRow(item)))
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
  clearTimeout(timer)
  const f = {}
  for (const key of keys) {
    f[key] = byId(key).value
    byId(key).classList.toggle('active', Boolean(f[key]))
  }
  const n = keys.filter(key => key !== 'volumeType' && f[key]).length
  byId('toggle').querySelector('span').textContent = n ? 'Filters (' + n + ')' : 'Filters'
  byId('reset').hidden = !(n || search.value || f.volumeType || focus)
  const words = fold(search.value).split(/\s+/).filter(Boolean)
  const output = results(f, words)
  const totals = output.totals
  result = focus ? [focus] : output.rows
  const primary = view === 'volumes' ? 'entries' : view
  byId('counts').textContent = focus ? 'Selected ' + noun[view] : join([
    count(totals[primary], noun[primary]), count(totals.volumes, 'volume'),
    output.series.toLocaleString('en') + ' series'])
  for (const tab of tabs) {
    tab.setAttribute('aria-pressed', String(view === tab.dataset.view))
    tab.querySelector('span').textContent = totals[tab.dataset.view].toLocaleString('en')
  }
  byId('back').hidden = !trail.length
  byId('scope').hidden = view !== 'articles' || Boolean(focus)
  byId('joint').setAttribute('aria-pressed', String(f.coverage === 'joint'))
  byId('notice').hidden = true
  if (!volumes.length) {
    notice('No public volumes are listed yet.', {
      entries: 'Each problem will include its source, status and supporting evidence.',
      objects: 'Explore the questions and articles that study a particular mathematical or scientific object.',
      families: 'Compare related problems, variants and generalizations across volumes.',
      articles: 'Browse papers and see the contribution each one makes to each problem.',
      volumes: 'General collections and independent thematic series will appear here.'
    }[view])
  } else if (!result.length && totals.volumes && view === 'entries') {
    notice('No indexed entries in this selection', 'Switch to Volumes to open the corresponding repositories.')
  } else if (!result.length) {
    notice('No matching ' + headings[view].toLowerCase(), 'Change a filter or clear the search to see more results.')
  }
  page = 0
  displayPage()
}
function leaveFocus() {
  focus = null
  trail = []
}
function clearFilters() {
  search.value = ''
  for (const key of keys) byId(key).value = ''
}
function follow(item, source) {
  const expanded = [...document.querySelectorAll('#library details')].map(d => d.open)
  const number = [...document.querySelectorAll('#library article')].indexOf(source.closest('article'))
  trail.push({view, page, focus, expanded, number, label: source.textContent, scroll: window.scrollY,
    sort: sort.value, query: search.value, values: keys.map(k => byId(k).value)})
  if (trail.length > 50) trail.shift()
  clearFilters()
  view = item.kind
  focus = item
  render()
  byId('back').focus({preventScroll: true})
  byId('results-head').scrollIntoView({block: 'start'})
}
function previous() {
  const state = trail.pop()
  if (!state) return
  view = state.view
  focus = state.focus
  sort.value = state.sort
  search.value = state.query
  keys.forEach((k,i) => { byId(k).value = state.values[i] })
  render()
  page = state.page
  displayPage()
  document.querySelectorAll('#library details').forEach((d,i) => {
    if (state.expanded[i]) {
      d.open = true
      d.dispatchEvent(new Event('toggle'))
    }
  })
  const row = byId('library').children[state.number]
  const source = [...row.querySelectorAll('.relations button')].find(b => b.textContent === state.label)
  if (source) source.focus({preventScroll: true})
  window.scrollTo(0, state.scroll)
}
// Only generic views may appear in a fragment. No search, ID or path is serialized.
function route() {
  const key = location.hash.match(/^#browse\/(entries|objects|families|articles|joint|volumes|general|thematic)$/)?.[1]
  if (!key) return false
  clearFilters()
  leaveFocus()
  if (key === 'joint') {
    view = 'articles'
    byId('coverage').value = 'joint'
  } else if (key === 'general' || key === 'thematic') {
    view = 'volumes'
    byId('volumeType').value = key === 'general' ? 'General' : 'Thematic'
  } else view = key
  return true
}
function viewLink() {
  let key = view
  if (view === 'articles' && byId('coverage').value === 'joint') key = 'joint'
  if (view === 'volumes' && ['General','Thematic'].includes(byId('volumeType').value)) {
    key = byId('volumeType').value.toLowerCase()
  }
  const hash = '#browse/' + key
  if (location.hash !== hash) history.replaceState(null, '', hash)
}
function change() {
  leaveFocus()
  if (location.hash.startsWith('#browse/')) viewLink()
  render()
}
function reset() {
  clearFilters()
  change()
}
function choose(v, next) {
  leaveFocus()
  view = next
  byId('volume').value = v.name
  viewLink()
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
  more.append(el('summary', 'Check metadata for ' + count(affected.length, 'volume') + '. Some records or links may be missing.'))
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
  page = 0
  leaveFocus()
  clearFilters()
  for (const tab of tabs) tab.querySelector('span').textContent = ''
  byId('back').hidden = true
  byId('scope').hidden = true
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
    if (!volumes.length) setFilters(false)
    if (!route() && volumes.length && !volumes.some(v => v[view]?.length) && view !== 'volumes') {
      view = kinds.find(kind => volumes.some(v => v[kind].length)) || 'volumes'
    }
  } catch {
    clearDirectory()
    notice('The directory is temporarily unavailable.', 'Please retry or use GitHub search to browse public repositories.', true)
  } finally {
    lastCheck = Date.now()
    byId('refresh').disabled = false
    busy = false
  }
  if (!byId('workspace').hidden) {
    render()
    if (location.hash.startsWith('#browse/')) byId('browse').scrollIntoView({block: 'start'})
  }
}

for (const key of keys) byId(key).addEventListener('change', change)
for (const tab of tabs) tab.addEventListener('click', () => { view = tab.dataset.view; leaveFocus(); viewLink(); render() })
byId('back').addEventListener('click', previous)
byId('joint').addEventListener('click', () => {
  const field = byId('coverage')
  field.value = field.value === 'joint' ? '' : 'joint'
  change()
})
byId('reset').addEventListener('click', reset)
byId('toggle').addEventListener('click', () => setFilters(byId('filters').hidden))
byId('prev').addEventListener('click', () => { page--; displayPage(true) })
byId('next').addEventListener('click', () => { page++; displayPage(true) })
byId('refresh').addEventListener('click', load)
byId('retry').addEventListener('click', load)
sort.addEventListener('change', render)
search.addEventListener('input', () => {
  clearTimeout(timer)
  timer = setTimeout(change, 100)
})
window.addEventListener('hashchange', () => {
  if (!busy && !byId('workspace').hidden && route()) {
    render()
    byId('browse').scrollIntoView({block: 'start'})
  }
})
window.addEventListener('pageshow', e => { if (e.persisted) load() })
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && Date.now() - lastCheck > 300000) load()
})
setFilters(!window.matchMedia('(max-width: 680px)').matches)
load()
