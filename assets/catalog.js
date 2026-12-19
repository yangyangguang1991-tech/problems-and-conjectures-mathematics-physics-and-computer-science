// The catalog exists only for the lifetime of this page.
const owner = 'yangyangguang1991-tech'
const hub = 'problems-and-conjectures-mathematics-physics-and-computer-science'
const topic = 'pc-mpcs-volume'
const byId = id => document.getElementById(id)
const library = byId('library')
const search = byId('query')
const subjects = byId('subject')
const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })
let volumes = []
let loading = false

async function readJson(url, timeout) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    const response = await fetch(url, {
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      signal: controller.signal
    })
    if (!response.ok) throw new Error('Unavailable resource')
    return await response.json()
  } finally {
    clearTimeout(timer)
  }
}

async function repositories() {
  const found = new Map()
  for (let page = 1; ; page++) {
    const url = new URL('https://api.github.com/users/' + owner + '/repos')
    url.search = new URLSearchParams({
      type: 'owner', sort: 'full_name', direction: 'asc', per_page: 100, page
    })
    const rows = await readJson(url, 15000)
    if (!Array.isArray(rows)) throw new Error('Invalid repository list')
    for (const repo of rows) {
      if (repo.owner?.login?.toLowerCase() !== owner || repo.private !== false ||
          repo.fork !== false || repo.name === hub || !/^[\w.-]+$/.test(repo.name)) continue
      if (!Array.isArray(repo.topics)) throw new Error('Missing topic data')
      if (repo.topics.includes(topic)) found.set(repo.id, repo)
    }
    if (rows.length < 100) return [...found.values()]
  }
}

function line(value, max = 160) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : ''
}

function number(value, minimum = 0) {
  return Number.isSafeInteger(value) && value >= minimum ? value : null
}

// Only repository-relative file names are accepted. Metadata cannot supply a URL.
function relative(value) {
  if (typeof value !== 'string' || value.length > 240) return ''
  const parts = value.split('/')
  if (!parts.every(part => /^[\w.-][\w. -]*$/.test(part) && part !== '.' && part !== '..')) return ''
  return parts.map(encodeURIComponent).join('/')
}

function assets(values) {
  if (!Array.isArray(values)) return []
  const files = new Map()
  for (const entry of values) {
    const name = entry?.file
    if (typeof name !== 'string' || !/^[a-z0-9][a-z0-9._-]{0,199}$/i.test(name)) continue
    files.set(name, line(entry.label, 50) || name)
  }
  return [...files]
}

async function describe(repo) {
  const base = owner + '/' + repo.name
  const branch = String(repo.default_branch || 'main').split('/').map(encodeURIComponent).join('/')
  const path = base + '/refs/heads/' + branch + '/'
  let meta = {}
  try {
    const json = await readJson('https://raw.githubusercontent.com/' + path + 'volume.json', 7500)
    if (json && typeof json === 'object' && !Array.isArray(json)) meta = json
  } catch {
    // A missing or invalid manifest must not hide this repository or its peers.
  }
  const version = line(meta.version, 60)
  const title = line(meta.title) || repo.name
  const series = line(meta.series) || title
  const subject = line(meta.subject, 90)
  const identifier = line(meta.identifier, 60)
  const summary = line(meta.description, 420) || line(repo.description, 420)
  const volume = number(meta.volume, 1)
  return {
    url: 'https://github.com/' + base,
    title, series, subject, identifier, volume, summary,
    entries: number(meta.entries),
    language: line(meta.language, 50),
    edition: /^v?\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(version) ? 'v' + version.replace(/^v/, '') : '',
    guide: relative(meta.guide),
    catalog: relative(meta.catalog),
    downloads: assets(meta.downloads),
    branch,
    terms: [title, series, subject, identifier, summary, repo.name, volume].join(' ').toLowerCase()
  }
}

async function collect(repos) {
  const items = []
  // Keep requests for independent manifests bounded, even for large collections.
  let cursor = 0
  async function worker() {
    while (cursor < repos.length) items.push(await describe(repos[cursor++]))
  }
  await Promise.all(Array.from({ length: Math.min(6, repos.length) }, worker))
  return items.sort((a, b) =>
    collator.compare(a.subject, b.subject) || collator.compare(a.series, b.series) ||
    (a.volume ?? Infinity) - (b.volume ?? Infinity) || collator.compare(a.title, b.title) ||
    collator.compare(a.url, b.url))
}

function node(name, text, className) {
  const el = document.createElement(name)
  if (className) el.className = className
  if (text) el.textContent = text
  return el
}

function link(text, href) {
  const el = node('a', text)
  el.href = href
  return el
}

function quantity(n, unit) {
  return n.toLocaleString('en') + ' ' + (n === 1 ? unit : unit === 'entry' ? 'entries' : unit + 's')
}

function article(item) {
  const row = node('article')
  const info = node('div')
  info.append(node('p', item.subject || item.series, 'category'))
  const fields = [item.identifier, item.edition, item.language]
  if (item.entries !== null) fields.push(quantity(item.entries, 'entry'))
  info.append(node('p', fields.filter(Boolean).join(' · '), 'meta'))
  const copy = node('div')
  const heading = node('h3')
  heading.append(link(item.title, item.url))
  copy.append(heading)
  if (item.summary && item.summary !== item.title) copy.append(node('p', item.summary, 'summary'))
  const links = node('div', '', 'links')
  const fileBase = item.url + '/blob/' + item.branch + '/'
  if (item.guide) links.append(link('Guide', fileBase + item.guide))
  if (item.catalog) links.append(link('Catalog', fileBase + item.catalog))
  links.append(link('Repository', item.url))
  if (item.edition) links.append(link('Latest release', item.url + '/releases/latest'))
  else links.append(link('Releases', item.url + '/releases'))
  if (item.edition) {
    for (const [file, label] of item.downloads) {
      links.append(link(label, item.url + '/releases/download/' + item.edition + '/' + file))
    }
  }
  copy.append(links)
  row.append(info, copy)
  return row
}

function notice(title, message, retry = false) {
  byId('status').textContent = title
  byId('detail').textContent = message
  byId('retry').hidden = !retry
  byId('notice').hidden = false
}

function render() {
  const words = search.value.toLowerCase().trim().split(/\s+/)
  const subset = volumes.filter(item =>
    (!subjects.value || item.subject === subjects.value) &&
    words.every(word => item.terms.includes(word)))
  let label = quantity(subset.length, 'volume')
  if (subset.length && subset.every(item => item.entries !== null)) {
    const total = subset.reduce((sum, item) => sum + item.entries, 0)
    if (Number.isSafeInteger(total)) label += ' · ' + quantity(total, 'entry')
  }
  byId('counts').textContent = label
  library.replaceChildren(...subset.map(article))
  if (!subset.length) notice('No matching volumes', 'Try a different search or subject.')
  else byId('notice').hidden = true
}

async function load() {
  if (loading) return
  loading = true
  volumes = []
  library.replaceChildren()
  search.value = ''
  subjects.replaceChildren(new Option('All subjects', ''))
  byId('tools').hidden = true
  byId('counts').textContent = ''
  notice('Loading volumes…', 'Checking the public directory on GitHub.')
  try {
    const repos = await repositories()
    if (!repos.length) {
      notice('No public volumes are listed yet.', 'New collections of problems and conjectures will appear here as they are published.')
      return
    }
    volumes = await collect(repos)
    const labels = [...new Set(volumes.map(item => item.subject).filter(Boolean))].sort(collator.compare)
    for (const label of labels) subjects.add(new Option(label, label))
    subjects.hidden = labels.length === 0
    byId('tools').hidden = false
    render()
  } catch {
    library.replaceChildren()
    byId('tools').hidden = true
    notice('The directory is temporarily unavailable.', 'Try again later or browse the repositories on GitHub.', true)
  } finally {
    loading = false
  }
}

search.addEventListener('input', render)
subjects.addEventListener('change', render)
byId('retry').addEventListener('click', load)
window.addEventListener('pageshow', event => { if (event.persisted) load() })
load()
