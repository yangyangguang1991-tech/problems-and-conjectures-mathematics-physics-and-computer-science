// Resolve typed links only against the current successful discovery.
// Nothing in this module writes records, builds a static index or follows an ID as a URL.
export const kinds = ['entries', 'objects', 'families', 'articles']
const keys = ['entry_ids', 'object_ids', 'family_ids', 'article_ids']
export const groups = make => Object.fromEntries(kinds.map(kind => [kind, make(kind)]))

export function references(row, kind, clean) {
  const refs = []
  for (const [i, field] of keys.entries()) {
    if (row[field] === undefined) continue
    for (const id of [row[field]].flat()) refs.push({kind: kinds[i], id})
  }
  if (kind === 'articles' && row.contributions !== undefined) {
    for (const c of [row.contributions].flat()) {
      const notes = [clean(c?.result), clean(c?.location), clean(c?.note, 800)]
      refs.push({kind: 'entries', id: c?.entry_id, note: notes.filter(Boolean).join(' · ')})
    }
  }
  return refs
}

export function connect(volumes, fold, compare) {
  const index = new Map()
  const missing = new Set()
  // A repeated key is ambiguous even if the records have different types.
  for (const v of volumes) {
    for (const kind of kinds) {
      for (const item of v[kind]) {
        const key = fold(item.id)
        index.set(key, index.has(key) ? null : item)
      }
    }
  }
  for (const v of volumes) {
    let conflict = false
    for (const kind of kinds) {
      const kept = v[kind].filter(item => index.get(fold(item.id)))
      if (kept.length !== v[kind].length) conflict = true
      v[kind] = kept.sort((a,b) => compare(a.id, b.id))
      for (const item of kept) {
        if (item.updated > v.updated) v.updated = item.updated
        item.related = groups(() => new Map())
      }
    }
    if (conflict) v.warnings.push('Duplicate identifiers were excluded from search.')
  }
  for (const v of volumes) {
    for (const kind of kinds) {
      for (const item of v[kind]) {
        for (const r of item.refsTo) {
          const target = typeof r.id === 'string' && index.get(fold(r.id))
          if (!target || target === item || target.kind !== r.kind) {
            missing.add(v)
            continue
          }
          const notes = item.related[r.kind].get(target) || new Set()
          if (r.note) notes.add(r.note)
          item.related[r.kind].set(target, notes)
          target.related[kind].set(item, notes)
        }
        delete item.refsTo
      }
    }
    if (missing.has(v)) v.warnings.push('Some record links could not be resolved and are hidden.')
  }
  for (const v of volumes) {
    for (const a of v.articles) {
      a.coverage = a.related.entries.size >= 2 ? 'joint' : a.related.entries.size ? 'single' : 'unlinked'
    }
  }
}
