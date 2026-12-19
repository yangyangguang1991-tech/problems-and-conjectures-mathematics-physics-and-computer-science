# Publish a series, volume, or entry

The [live directory](https://yangyangguang1991-tech.github.io/problems-and-conjectures-mathematics-physics-and-computer-science/) discovers each public volume independently. Publish all volume-specific material in the volume repository. Keep this index free of volume names, series registers, sample records, release URLs, generated lists, and per-volume commit messages.

## Start a series

Choose a short, unique series code and a stable English series title. Use exactly the same title for each volume. Sequence numbers start at one for each series. A cross-disciplinary series can carry more than one discipline.

| Record | Convention |
| --- | --- |
| Repository | Lowercase ASCII series title with hyphens and a two-digit volume suffix. Continue naturally beyond 99. |
| Full title | Series name followed by the volume designation in Roman numerals |
| Volume identifier | `<SERIES>-<VV>` |
| Entry identifier | `PC-<SERIES>-<VV>-<NNN>` |
| Release | Give each volume its own version sequence starting at `v1.0.0`. |

Keep the entry identifier stable when a proof, status, source attribution, or title changes. Retain original source numbers separately. Assign a distinct identifier to a substantial new conjecture or independent generalization. Record an existing question once and assign multiple subjects for cross-disciplinary discovery.

## List a volume

1. Publish the volume in its own public, non-fork repository under [the publishing account](https://github.com/yangyangguang1991-tech). Use UTF-8 and English metadata.
2. On the default branch, place `volume.json` at the root and choose **one** entry source below. Check that each entry links to its own material.
3. Add the [GitHub topic](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/classifying-your-repository-with-topics) `pc-mpcs-volume` to that repository when it is ready. The topic belongs on the volume only.
4. Select **Refresh** in the directory. Check the volume, its entry count, an entry identifier, publication links, and any warnings.

### Volume metadata

The following template uses placeholders. Replace the text in angle brackets. Use a JSON number for the volume. Omit fields that do not apply.

```json
{
  "series": "<series title>",
  "title": "<full title with volume designation>",
  "volume": 1,
  "identifier": "<SERIES>-<VV>",
  "disciplines": ["<discipline>"],
  "subjects": ["<research area>"],
  "description": "<scope of this volume>",
  "language": "English",
  "entry_index": "auto"
}
```

| Optional field | Use |
| --- | --- |
| `updated` | Calendar date in YYYY-MM-DD form. The public push date supplies a fallback. |
| `entries` | Nonnegative count for comparison, or the inline list described below. Omit counts if they would require manual updates. |
| `version` | Edition with an optional leading v and three numeric components. Supply it when a release exists. |
| `guide`, `catalog` | Paths to the reader's guide and catalog, relative to the volume root. |
| `downloads` | List of objects containing `file` and `label`. The asset must exist on the corresponding release tag with a leading v. Use simple ASCII file names with letters, digits, dots, underscores, and hyphens. |
| `licenses` | Optional rights information. Maintain the applicable license texts within each volume. |

Use Mathematics, Physics, and Computer Science as the discipline labels. Subjects can be more specific. Earlier records using a single `subject` field remain readable. A recognized discipline in that field becomes a discipline filter. Other legacy labels become subjects. The release shortcut follows [GitHub's latest release designation](https://docs.github.com/en/repositories/releasing-projects-on-github/linking-to-releases), while asset links use the specified version.

### Choose one entry source

- **Automatic folder discovery.** Set `"entry_index": "auto"`. Put one `ENTRY.json` under each `entries/<folder>/`. Use a folder name made of letters, digits, hyphens, dots, or underscores. Add, edit, or remove the entry folder in the volume. No index file needs rebuilding. Paths in each record are relative to that folder. A path starting with `entries/` is relative to the volume root.
- **Compact catalog.** For larger collections, put a JSON array of entry objects in `catalog.json` at the volume root and omit `entry_index`. An object with an `entries` array is also accepted. Set `entry_index` to a relative JSON path for a different file. If `catalog` names a JSON file and `entry_index` is absent, that path is used. Update the compact catalog in the same volume commit as the entries. File paths in records are relative to the volume root.
- **Inline list.** For small volumes, put an array of entry objects in the `entries` field of `volume.json` and omit `entry_index`. Use paths relative to the volume root.

Folder discovery takes precedence over an inline list. An inline list takes precedence over a compact catalog. Use one method consistently to avoid stale copies. Entry data comes from the current default branch. A repository without usable metadata remains accessible in **Volumes**.

## Record a problem

Every entry needs a unique text identifier and a nonempty title. The directory recognizes `global_id`, `identifier`, or `id`, in that order. Use a full collection-wide identifier even if its folder name is short. This template uses folder-relative paths.

```json
{
  "id": "PC-<SERIES>-<VV>-<NNN>",
  "title": "<problem title>",
  "type": "Conjecture",
  "origin": "Literature",
  "subjects": ["<research area>"],
  "status": "Open",
  "verification": ["Unverified"],
  "summary": "<precise question and scope>",
  "sources": [
    {"name": "<source name>", "identifier": "<original reference number>", "url": "<HTTPS source URL>"}
  ],
  "path": "README.md",
  "history": [
    {"date": "<YYYY-MM-DD>", "status": "Open", "note": "<what was established>", "url": "<HTTPS evidence URL>"}
  ]
}
```

### Entry fields and filters

| Field | Interpretation |
| --- | --- |
| `type`, `origin` | Distinguish the form of the question from its origin. Suggested origins include Literature, Folklore, Author-proposed, Reformulation, and Extension. |
| `disciplines`, `subjects` | Lists of labels. Omitted entry classifications inherit the volume defaults. Supply the full list for an override. |
| `status` | Current state of the question. Suggested values include Open, Partially Resolved, Solved, Proved, Disproved, Independent, Withdrawn, and Superseded. Specify the axiom system for an independence claim. |
| `verification` | Evidence labels such as Unverified, Numerical Evidence, Exact Computational Evidence, Proof Proposed, Independently Checked, Peer Reviewed, and Formally Verified. Use multiple values only when justified. |
| `sources` | Original sources with stable names and their own identifiers. Give an HTTPS link where available. Names populate the source filter. Both names and identifiers are searchable. |
| `summary`, `keywords` | Plain English summary and optional search terms. Use readable text in the directory. Keep typeset mathematics in the article. |
| `path`, `article`, `pdf`, `proof`, `code`, `references_path` | Optional links to files in this volume. Supply only existing files. Use forward slashes, ASCII letters, digits, dots, spaces, hyphens, or underscores. Absolute paths, parent directory segments, and full URLs are excluded. |
| `updated`, `history` | Give a calendar date and an optional list of milestones with date, status, note, and external HTTPS evidence URL. The latest dated event supplies the update date when the field is omitted. History is displayed newest first. |

Provide complete labels, including their capitalization, consistently across a series. Search ignores case and accents. Filters combine by intersection on the same entry. Multiple subjects or sources do not multiply the entry count. Each volume has a separate row in the volume view, even when it currently has no indexable entries.

## Document a problem or conjecture

Give each entry a stable identifier and state the problem with its assumptions, quantifiers, and parameter ranges. Cite the earliest formulation you can document and link to the sources that establish subsequent progress. Distinguish an original proposal from a reformulation of an existing question.

Record the status as of the cited edition. Use terms such as **open**, **partially resolved**, **proved**, or **disproved** for conjectures, and **solved** when a question has a complete answer. Identify the remaining cases of a partial result. State what a counterexample contradicts. Where a proposed solution awaits verification, disclose that qualification and link to the argument.

For computational evidence, give the search domain, the method, and reproducible files. Explain why a finite search covers the full claim whenever it is used as a proof. Keep status updates and supporting materials in the volume repository.

## Update or withdraw records

- Update the question, its current status, and supporting evidence in the volume. Append an event to its history when its interpretation or status changes. The current status is read directly from the entry. The site does not infer it from a date.
- To remove one record, delete its metadata from the selected entry source. To unlist an entire volume while keeping it public, remove the topic. Restore the topic to relist it.
- Making a repository private or deleting it removes its listing after GitHub updates the public directory and the reader refreshes. The page offers a manual refresh and also refreshes on return from the browser history cache or after returning to a tab whose last check was over five minutes ago.
- Cite source material directly. Avoid embedding sibling repository URLs in free text. The directory suppresses links to other repositories under the same account in external source and history fields. Remove any independent cross-references in the publishing volumes if needed.

## Operation and limits

GitHub Pages serves the root of `main`. The browser reads the [public repository list](https://docs.github.com/en/rest/repos/repos#list-repositories-for-a-user) in batches and requests metadata from the default branches. Folder discovery uses the [Git tree API](https://docs.github.com/en/rest/git/trees#get-a-tree) and one file request per entry. A compact catalog avoids per-entry requests and is preferable for large volumes or frequent refreshes. Public API [rate limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) and cache delays can affect availability.

If discovery fails, the page clears prior results and offers a retry. A partial repository list is discarded. Missing records, unreadable catalogs, truncated trees, and count discrepancies produce notices. Conflicting entry identifiers are excluded until the volume owners resolve them. A directory total counts only successfully indexed entries.

The site uses public read requests and keeps the directory in browser memory. It has no catalog database, storage keys, write token, synchronization workflow, or generated inventory in Git. This design keeps volume records out of the index repository's history. Separate repositories, citations, caches, and third-party copies have their own retention policies.

To preview this site, run `python -m http.server 8000 --bind 127.0.0.1` from the root and open the [local preview](http://127.0.0.1:8000/). The preview reads public data.
