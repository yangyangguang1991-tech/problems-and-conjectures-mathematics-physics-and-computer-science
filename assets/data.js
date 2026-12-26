import {kinds, groups, references, connect} from './relations.js?directory=3'

// Public discovery and normalization. This module has no persistent catalog.
const owner = 'yangyangguang1991-tech'
const hub = 'problems-and-conjectures-mathematics-physics-and-computer-science'
const topic = 'pc-mpcs-volume'
const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })
const compare = (a, b) => collator.compare(a, b)
const object = value => value && typeof value === 'object' && !Array.isArray(value)
const array = value => value == null ? [] : Array.isArray(value) ? value : [value]
const text = (value, max = 180) => typeof value === 'string'
  ? value.replace(/\s+/g, ' ').trim().slice(0, max) : ''
const integer = (value, min = 0) => Number.isSafeInteger(value) && value >= min ? value : null
export const fold = value => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim()
const labels = values => {
  const out = new Map()
  for (const raw of array(values)) {
    const value = text(raw)
    if (value) out.set(fold(value), value)
  }
  return [...out.values()]
}
const disciplines = ['Mathematics', 'Physics', 'Computer Science']
const mainArea = value => disciplines.find(s => fold(s) === fold(value))
const date = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return ''
  const d = new Date(value)
  return Number.isFinite(d.getTime()) && d.toISOString().startsWith(value) ? value : ''
}
const relative = value => {
  if (typeof value !== 'string' || value.length > 240) return ''
  const parts = value.split('/')
  if (!parts.every(s => /^[\w.-][\w. -]*$/.test(s) && s !== '.' && s !== '..')) return ''
  return parts.map(encodeURIComponent).join('/')
}
function external(value) {
  if (typeof value !== 'string' || value.length > 2048) return ''
  try {
    const u = new URL(value)
    if (u.protocol !== 'https:' || u.username || u.password) return ''
    // A volume's references must not relist an unpublished sibling.
    const host = u.hostname.toLowerCase().replace(/\.$/, '')
    const path = decodeURIComponent(u.pathname).toLowerCase().replace(/^\/+/, '')
    if (host === owner + '.github.io' ||
        (['github.com', 'www.github.com', 'raw.githubusercontent.com'].includes(host) &&
         path.split('/')[0] === owner)) return ''
    return u.href
  } catch { return '' }
}

class TemporaryFailure extends Error {}
async function read(url, timeout = 12000) {
  // Keep a transient failure from dropping a whole volume or its links.
  const deadline = Date.now() + timeout * 2
  for (let attempt = 0; ; attempt++) {
    const remaining = deadline - Date.now()
    if (remaining <= 0) throw new TemporaryFailure('Request timed out')
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), Math.min(timeout, remaining))
    let response
    let delay = 300 * 2 ** attempt
    try {
      response = await fetch(url, {
        cache: 'no-store', credentials: 'omit', redirect: 'error', signal: controller.signal
      })
      if (!response.ok) throw new Error('Unavailable resource')
      return await response.json()
    } catch (error) {
      if (response && !response.ok && ![408, 500, 502, 503, 504].includes(response.status)) throw error
      if (response?.ok && error instanceof SyntaxError) throw error
      const after = response?.headers.get('Retry-After')
      if (after) {
        const ms = /^\d+$/.test(after) ? Number(after) * 1000 : Date.parse(after) - Date.now()
        if (Number.isFinite(ms)) delay = Math.max(delay, ms)
      }
      if (Date.now() + delay >= deadline && after) throw error
      if (attempt >= 4 || Date.now() + delay >= deadline) throw new TemporaryFailure('File unavailable')
    } finally { clearTimeout(timer) }
    await new Promise(resolve => setTimeout(resolve, delay))
  }
}

// Read public JSON only. A bounded number of metadata files can be recovered
// from the same repository if the raw file host is temporarily unavailable.
function metadataReader(repo, branch, budget) {
  const base = owner + '/' + repo.name + '/'
  const root = 'https://raw.githubusercontent.com/' + base + 'refs/heads/' + branch + '/'
  return async path => {
    try { return await read(root + path) }
    catch (error) {
      if (!(error instanceof TemporaryFailure) || budget.left <= 0) throw error
      budget.left--
      const url = 'https://api.github.com/repos/' + base + 'contents/' + path +
        '?ref=' + encodeURIComponent(repo.default_branch || 'main')
      const file = await read(url)
      if (file?.type !== 'file' || file.encoding !== 'base64' || typeof file.content !== 'string') throw error
      const bytes = Uint8Array.from(atob(file.content), c => c.charCodeAt(0))
      return JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes))
    }
  }
}
async function repositories() {
  const found = new Map()
  for (let page = 1; ; page++) {
    const url = new URL('https://api.github.com/users/' + owner + '/repos')
    url.search = new URLSearchParams({
      type: 'owner', sort: 'full_name', direction: 'asc', per_page: 100, page
    })
    const rows = await read(url, 18000)
    if (!Array.isArray(rows)) throw new Error('Invalid repository list')
    for (const repo of rows) {
      if (repo?.owner?.login?.toLowerCase() !== owner || repo.private !== false ||
          repo.fork !== false || !relative(repo.name) || repo.name.includes('/') ||
          repo.name.toLowerCase() === hub || !repo.id) continue
      if (!Array.isArray(repo.topics)) throw new Error('Missing topic data')
      if (repo.topics.includes(topic)) found.set(repo.id, repo)
    }
    if (rows.length < 100) return [...found.values()]
  }
}

function publication(repo, meta, branch) {
  const url = 'https://github.com/' + owner + '/' + repo.name
  const version = text(meta.version, 60)
  const edition = /^v?\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(version) ? 'v' + version.replace(/^v/, '') : ''
  const title = text(meta.title, 300) || repo.name
  const area = text(meta.subject)
  const fields = labels(meta.disciplines ?? meta.discipline)
  if (!fields.length && mainArea(area)) fields.push(mainArea(area))
  const subjects = labels([...(mainArea(area) ? [] : [area]), ...array(meta.subjects)])
  const identifier = text(meta.identifier, 80)
  const series = text(meta.series) || title
  const number = integer(meta.volume, 1)
  const label = fold(text(meta.volume_type))
  const volumeType = ['general', 'comprehensive', 'anthology', 'mixed'].includes(label) ? 'General'
    : ['thematic', 'specialized', 'specialist', 'topic'].includes(label) ? 'Thematic' : 'Unspecified'
  const description = text(meta.description, 620) || text(repo.description, 620)
  const base = url + '/blob/' + branch + '/'
  const links = new Map()
  for (const [title, path] of [['Guide', meta.guide], ['Catalog', meta.catalog],
    ['Related entries', meta.related], ['Article index', meta.article_index]]) {
    if (relative(path)) links.set(base + relative(path), title)
  }
  links.set(url, 'Repository')
  links.set(url + (edition ? '/releases/latest' : '/releases'), edition ? 'Latest release' : 'Releases')
  if (edition) {
    for (const asset of array(meta.downloads)) {
      if (typeof asset?.file === 'string' && /^[a-z0-9][\w.-]{0,199}$/i.test(asset.file)) {
        links.set(url + '/releases/download/' + edition + '/' + asset.file, text(asset.label, 50) || asset.file)
      }
    }
  }
  return {
    name: repo.name, url, base, branch, identifier, title, series, number, edition,
    language: text(meta.language, 50), description, links, declared: integer(meta.entries),
    disciplines: fields, subjects, volumeType, ...groups(() => []), warnings: [],
    updated: date(meta.updated) || date(text(repo.pushed_at).slice(0, 10)),
    terms: fold([repo.name, identifier, title, series, number, edition, volumeType, description, ...fields, ...subjects].join(' '))
  }
}

function reference(s) {
  if (typeof s === 'string') s = { name: s }
  const name = text(s?.name) || text(s?.title)
  const id = text(s?.identifier ?? s?.id, 120)
  const url = external(s?.url)
  return { name: name || (url ? new URL(url).hostname : ''), id, url }
}
const extensionFiles = {
  article: 'Extension PDF', proof: 'Extension TeX', text: 'Extension text',
  program: 'Extension code', expected: 'Expected output'
}
function fileFields(extension) {
  if (!object(extension)) return []
  return Object.keys(extension).filter(key => Object.hasOwn(extensionFiles, key) ||
    (key !== 'title' && /^[a-z][a-z_]{0,39}$/.test(key) &&
     /\.[a-z][a-z0-9]{0,11}$/i.test(relative(extension[key]))))
}
function record(row, vol, kind) {
  if (!object(row)) return null
  const id = text(row.global_id, 181) || text(row.identifier, 181) || text(row.id, 181)
  const title = text(row.title, 380) || text(row.name, 380)
  if (!id || id.length > 180 || !fold(id) || !title) return null
  const fields = labels(row.disciplines ?? row.discipline)
  const subjects = labels([...array(row.subject), ...array(row.subjects), ...array(row.topics), row.field])
  if (!fields.length) fields.push(...vol.disciplines)
  if (!subjects.length) subjects.push(...vol.subjects)
  const raw = row.sources ?? row.original_source ?? row.source
  const refs = array(raw).map(s => reference(typeof s === 'string' && !Array.isArray(raw)
    ? {name: s, identifier: row.source_id, url: row.source_url} : s)).filter(s => s.name)
  const history = array(row.history).filter(object).map(item => ({
    date: date(item.date), status: text(item.status, 90), note: text(item.note ?? item.summary, 900),
    url: external(item.url)
  })).filter(item => item.note || item.status).sort((a, b) => compare(b.date, a.date))
  const updated = date(row.updated) || history[0]?.date || ''
  const status = text(row.status, 90)
  const verification = labels(row.verification ?? row.verification_status)
  const origin = text(row.origin, 90)
  const type = text(row.type, 90)
  const summary = text(row.summary ?? row.description ?? row.abstract, 1250)
  const authors = labels(row.authors ?? row.author)
  const links = new Map()
  const primary = {entries: 'Entry', objects: 'Object', families: 'Family', articles: 'Paper'}
  for (const [label, value] of [[primary[kind], row.path], ['Article', row.article], ['PDF', row.pdf],
    ['TeX', row.tex], ['Proof', row.proof], ['Code', row.code], ['References', row.references_path]]) {
    const path = relative(value)
    if (path) links.set(vol.base + path, label)
  }
  if (kind === 'entries') {
    for (const field of fileFields(row.extension)) {
      const label = Object.hasOwn(extensionFiles, field) ? extensionFiles[field]
        : field[0].toUpperCase() + field.slice(1).replaceAll('_', ' ')
      const path = relative(row.extension[field])
      if (path && !links.has(vol.base + path)) links.set(vol.base + path, label)
    }
  }
  const doi = text(row.doi, 256).replace(/^https:\/\/doi\.org\//i, '')
  if (/^10\.\d{4,9}\/\S+$/.test(doi)) links.set('https://doi.org/' + doi, 'DOI')
  const terms = fold([id, title, type, doi, ...authors, origin, status, summary, updated, ...fields, ...subjects,
    ...verification, ...refs.flatMap(s => [s.name, s.id]), ...labels(row.keywords)].join(' '))
  return {id, kind, refsTo: references(row, kind, text), authors, title, type, summary, status, verification, origin, disciplines: fields, subjects,
    refs, history, updated, links, terms, volume: vol}
}

// Folder discovery is opt-in. Read only the metadata files on the default branch.
async function scan(readFile, repo, vol) {
  const ref = encodeURIComponent(repo.default_branch || 'main')
  const tree = await read('https://api.github.com/repos/' + owner + '/' + repo.name +
    '/git/trees/' + ref + '?recursive=1', 18000)
  if (!Array.isArray(tree?.tree) || tree.truncated !== false) throw new Error('Incomplete tree')
  const filenames = {entries:'ENTRY', objects:'OBJECT', families:'FAMILY', articles:'ARTICLE'}
  const records = tree.tree.filter(f => {
    if (f?.type !== 'blob' || !relative(f.path)) return false
    const [kind, folder, file, extra] = f.path.split('/')
    return kinds.includes(kind) && folder && file === filenames[kind] + '.json' && !extra
  })
  const rows = new Array(records.length)
  let next = 0
  async function take() {
    while (next < records.length) {
      const index = next++
      const file = records[index].path
      try {
        const data = await readFile(relative(file))
        if (!object(data)) continue
        const folder = file.slice(0, file.lastIndexOf('/') + 1)
        function resolvePaths(record, keys) {
          for (const key of keys) {
            const path = record[key]
            if (relative(path) && !kinds.includes(path.split('/')[0])) record[key] = folder + path
          }
        }
        resolvePaths(data, ['path','article','pdf','tex','proof','code','references_path'])
        if (object(data.extension)) resolvePaths(data.extension, fileFields(data.extension))
        if (!data.path && !data.article && !data.pdf) data.path = file
        rows[index] = {kind: file.split('/')[0], data}
      } catch {
        // An individual metadata error leaves the other records available.
      }
    }
  }
  await Promise.all(Array.from({length: Math.min(3, records.length)}, take))
  if (rows.includes(undefined)) vol.warnings.push('Some record files could not be read.')
  const all = groups(() => [])
  for (const row of rows) if (row) all[row.kind].push(row.data)
  return all
}

async function describe(repo, budget) {
  const branch = relative(repo.default_branch) || 'main'
  const readFile = metadataReader(repo, branch, budget)
  let meta = {}
  let issue = ''
  try {
    const result = await readFile('volume.json')
    if (!object(result)) throw new Error()
    meta = result
  } catch { issue = 'Volume metadata could not be read.' }
  const vol = publication(repo, meta, branch)
  if (issue) vol.warnings.push(issue)
  // One discovery mode for the whole volume. Never download manuscripts.
  const path = meta.entry_index ?? (/\.json$/i.test(text(meta.catalog)) ? meta.catalog : '')
  let index = meta
  if (path === 'auto') {
    try { index = await scan(readFile, repo, vol) }
    catch {
      vol.warnings.push('Folder listing unavailable or incomplete. Open the volume repository.')
      return vol
    }
  } else if (!kinds.some(k => Array.isArray(meta[k]))) {
    try {
      const file = relative(path || 'catalog.json')
      if (!file) throw new Error()
      const json = await readFile(file)
      index = Array.isArray(json) ? {entries: json} : json
      if (!object(index) || !kinds.some(k => Array.isArray(index[k]))) throw new Error()
    } catch {
      vol.warnings.push('Record index unavailable. Browse the repository for this volume.')
      return vol
    }
  }
  for (const kind of kinds) {
    const rows = index[kind]
    if (!Array.isArray(rows)) {
      if (rows != null && !(kind === 'entries' && rows === vol.declared))
        vol.warnings.push('Invalid list of ' + kind + '.')
      continue
    }
    for (const row of rows) {
      const item = record(row, vol, kind)
      if (item) vol[kind].push(item)
    }
    if (vol[kind].length !== rows.length) vol.warnings.push('Some ' + kind + ' lack valid identifiers or titles.')
  }
  if (vol.declared !== null && vol.declared !== vol.entries.length) {
    vol.warnings.push('The declared count differs from the entry index.')
  }
  return vol
}

export async function discover() {
  const repos = await repositories()
  const volumes = []
  const budget = {left: 12}
  let cursor = 0
  async function worker() {
    while (cursor < repos.length) {
      const repo = repos[cursor++]
      try { volumes.push(await describe(repo, budget)) }
      catch {
        const fallback = publication(repo, {}, relative(repo.default_branch) || 'main')
        fallback.warnings.push('The volume record could not be processed.')
        volumes.push(fallback)
      }
    }
  }
  await Promise.all(Array.from({length: Math.min(6, repos.length)}, worker))
  volumes.sort((a, b) => compare(a.series, b.series) ||
    (a.number ?? Infinity) - (b.number ?? Infinity) || compare(a.title, b.title) || compare(a.name, b.name))
  connect(volumes, fold, compare)
  return volumes
}
