# Publish a volume and connect its records

The [live directory](https://yangyangguang1991-tech.github.io/problems-and-conjectures-mathematics-physics-and-computer-science/) discovers each public volume independently. Publish all volume-specific material in the volume repository. Keep this index free of volume names, series registers, sample records, release URLs, generated lists, and per-volume commit messages.

## Start a series

Choose the scope of a volume independently of its subject and source.

- A **general** volume can combine problems from different collections and research areas. Use the source fields to preserve each question's provenance.
- A **thematic** volume covers one subject, problem collection, or focused program of research. It may still link to material in other series.

A series can grow to several volumes. If a theme later merits an independent series, keep previously published records in their original homes and link to them by ID. Publish new work in the new series. Both kinds of volume use the same metadata format and GitHub topic.

Choose a short, unique series code and a stable English series title. Use exactly the same title for each volume. Sequence numbers start at one for each series. A cross-disciplinary series can carry more than one discipline.

| Record | Convention |
| --- | --- |
| Repository | Lowercase ASCII series title with hyphens and a two-digit volume suffix. Continue naturally beyond 99. |
| Full title | Series name followed by the volume designation in Roman numerals |
| Volume identifier | `<SERIES>-<VV>` |
| Entry identifier | `PC-<SERIES>-<VV>-<NNN>` |
| Research object identifier | `PC-<SERIES>-<VV>-O<NNN>` |
| Problem family identifier | `PC-<SERIES>-<VV>-F<NNN>` |
| Article identifier | `PC-<SERIES>-<VV>-A<NNN>` |
| Release | Give each volume its own version sequence starting at `v1.0.0`. |

Number the four record types separately, starting at one and padding to at least three digits. Keep each identifier stable when a proof, status, source attribution, or title changes. Retain original source numbers separately. Assign a distinct identifier to a substantial new conjecture or independent generalization. Record an existing question once and assign multiple subjects for cross-disciplinary discovery.

## List a volume

1. Publish the volume in its own public, non-fork repository under [the publishing account](https://github.com/yangyangguang1991-tech). Use UTF-8 and English metadata.
2. On the default branch, place `volume.json` at the root and choose **one** metadata source below. Check that each entry links to its own material.
3. Add the [GitHub topic](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/classifying-your-repository-with-topics) `pc-mpcs-volume` to that repository when it is ready. The topic belongs on the volume only.
4. Select **Refresh** in the directory. Check the volume type, counts in all five views, identifiers, links in both directions, article contributions, and any warnings.

### Volume metadata

The following template uses placeholders. Replace the text in angle brackets. Use a JSON number for the volume. Omit fields that do not apply.

```json
{
  "series": "<series title>",
  "title": "<full title with volume designation>",
  "volume": 1,
  "volume_type": "general",
  "identifier": "<SERIES>-<VV>",
  "disciplines": ["<discipline>"],
  "subjects": ["<research area>"],
  "description": "<scope of this volume>",
  "language": "English",
  "entry_index": "auto"
}
```

Set `volume_type` to `general` or `thematic`. Volumes without a recognized value are browsable under **Type unspecified**.

| Optional field | Use |
| --- | --- |
| `updated` | Calendar date in YYYY-MM-DD form. The public push date supplies a fallback. |
| `entries` | Nonnegative count for comparison, or the inline list described below. Omit counts if they would require manual updates. |
| `version` | Edition with an optional leading v and three numeric components. Supply it when a release exists. |
| `guide`, `catalog` | Paths to the reader's guide and catalog, relative to the volume root. |
| `related`, `article_index` | Paths from the volume root to a cross-reference list and an index of papers, respectively. |
| `downloads` | List of objects containing `file` and `label`. The asset must exist on the corresponding release tag with a leading v. Use simple ASCII file names with letters, digits, dots, underscores, and hyphens. |
| `licenses` | Optional rights information. Maintain the applicable license texts within each volume. |

Use Mathematics, Physics, and Computer Science as the discipline labels. Subjects can be more specific. Earlier records using a single `subject` field remain readable. A recognized discipline in that field becomes a discipline filter. Other legacy labels become subjects. The release shortcut follows [GitHub's latest release designation](https://docs.github.com/en/repositories/releasing-projects-on-github/linking-to-releases), while asset links use the specified version.

### Choose one metadata source

| Type | Array in a catalog | Automatic folder location |
| --- | --- | --- |
| Individual problem or conjecture | `entries` | `entries/<folder>/ENTRY.json` |
| Research object | `objects` | `objects/<folder>/OBJECT.json` |
| Problem family | `families` | `families/<folder>/FAMILY.json` |
| Research article | `articles` | `articles/<folder>/ARTICLE.json` |

1. **Automatic folder discovery.** Set `"entry_index": "auto"`. Use one metadata file per folder as shown above. Use ASCII letters, digits, hyphens, dots, or underscores for the folder name. Paths inside records are relative to their own folder. Paths beginning with any of the four directory names followed by a slash start at the volume root. Adding a folder requires no catalog rebuild.
2. **Compact catalog.** Omit `entry_index` to use `catalog.json` at the volume root. Supply a JSON object containing any of the four arrays. Older catalogs consisting of a bare array of entries also work. Set `entry_index` to a relative JSON path for a different file. If `catalog` names a JSON file and `entry_index` is absent, the directory uses that path. Update the catalog in the same volume commit as the records. Paths in records are relative to the volume root.
3. **Inline arrays.** For a small volume, include any of the four arrays directly in `volume.json`, omit `entry_index`, and use root-relative file paths.

Use only one method. Automatic folder discovery takes precedence, then inline arrays, then a compact catalog. The directory reads the current default branch. A repository without usable metadata remains accessible under **Volumes**.

## Record a problem

Every record needs a collection-wide text identifier (up to 180 characters) and a nonempty title. The directory recognizes `global_id`, `identifier`, or `id`, in that order. Use a full collection-wide identifier even if its folder name is short. This template uses folder-relative paths.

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
| `path`, `article`, `pdf`, `tex`, `proof`, `code`, `references_path` | Optional links to files in this volume. Supply only existing files. Use forward slashes, ASCII letters, digits, dots, spaces, hyphens, or underscores. Absolute paths, parent directory segments, and full URLs are excluded. |
| `extension` | For an additional paper, supply an object with any of the file paths `article`, `proof`, `text`, `program` and `expected`. Extra files can use descriptive keys in lowercase letters with underscores. Include the filename extension. The same path conventions apply. |
| `updated`, `history` | Give a calendar date and an optional list of milestones with date, status, note, and external HTTPS evidence URL. The latest dated event supplies the update date when the field is omitted. History is displayed newest first. |

Provide complete labels, including their capitalization, consistently across a series. Search ignores case and accents. Filters combine by intersection on the same entry. Multiple subjects or sources do not multiply the entry count. Each volume has a separate row in the volume view, even when it currently has no indexable entries.

## Describe objects, families, and articles

An **object** is a specific subject of inquiry such as a sequence, constant, graph, physical model, or algorithm. Give its definition and normalization in the linked document. A **family** groups questions by a common formulation, parameter, or generalization. State the membership criterion and explain which hypotheses vary. A source collection can contain many families, and the same object can appear in several families.

An **article** is a citable piece of research. Use `authors` for a list of author names, `doi` for an assigned DOI, and `pdf`, `tex`, or `path` for files in its home volume. For all record types, use `type`, `summary`, `subjects`, `sources`, `keywords`, and `history` as appropriate. The existing `article` field on a problem still denotes a file path. Use `article_ids` for connections to independent article records.

### Connect records across volumes

Each record has a single home volume. Use lists of full identifiers to describe direct connections. Each of the four fields can occur on any record.

| Target | Link field |
| --- | --- |
| Problems and conjectures | `entry_ids` |
| Research objects | `object_ids` |
| Problem families | `family_ids` |
| Articles | `article_ids` |

Declare each link once, at either end. The directory builds the reverse link at read time and merges repeated links. To connect an article directly to a family or object, list that identifier explicitly. A shared relationship with an entry does not imply that a paper covers its entire family. Self-links, unresolved references, and references of the wrong type are hidden. Duplicate identifiers are ambiguous across all four record types, including differences in capitalization or accents.

The following compact template illustrates two questions sharing an object, a family, and a paper. Replace every placeholder consistently. The article can also use identifiers from another public volume. A folder-based volume stores each inner record in its own file.

```json
{
  "entries": [
    {
      "id": "<first-entry-id>",
      "title": "<first question>",
      "object_ids": ["<object-id>"],
      "family_ids": ["<family-id>"]
    },
    {
      "id": "<second-entry-id>",
      "title": "<second question>",
      "object_ids": ["<object-id>"],
      "family_ids": ["<family-id>"]
    }
  ],
  "objects": [
    {
      "id": "<object-id>",
      "title": "<name of the object>",
      "type": "<kind of object>",
      "family_ids": ["<family-id>"]
    }
  ],
  "families": [
    {"id": "<family-id>", "title": "<common question or theme>"}
  ],
  "articles": [
    {
      "id": "<article-id>",
      "title": "<article title>",
      "authors": ["<author name>"],
      "object_ids": ["<object-id>"],
      "family_ids": ["<family-id>"],
      "contributions": [
        {
          "entry_id": "<first-entry-id>",
          "result": "Partial result",
          "location": "<theorem number>",
          "note": "<precise hypotheses and remaining cases>"
        },
        {
          "entry_id": "<second-entry-id>",
          "result": "Counterexample",
          "location": "<section number>",
          "note": "<claim contradicted>"
        }
      ]
    }
  ]
}
```

### Interpret a joint study

A contribution creates the link to its entry. The directory shows the result, location, and note on both sides. Record a separate contribution for each result. An article qualifies for **Joint studies** when it has links to at least two distinct, currently indexed problems. Author count plays no role. Several contributions to one problem count as one link. A missing volume can change a paper's visible coverage. The status and verification of each question come only from its own entry.

The volume type, series, and volume filters refer to the home of the displayed record. Problem status, verification, source, and origin must match a single entry. On another view they must match the same directly linked entry. Object, family, and article filters select the record itself or a direct connection to it. Coverage and an article selection must match the same article. Counts reflect the selection. Opening a connection shows the target in context even if its home is outside the selection. **Back to results** restores the preceding view.

## Document a problem or conjecture

Give each entry a stable identifier and state the problem with its assumptions, quantifiers, and parameter ranges. Cite the earliest formulation you can document and link to the sources that establish subsequent progress. Distinguish an original proposal from a reformulation of an existing question.

Record the status as of the cited edition. Use terms such as **open**, **partially resolved**, **proved**, or **disproved** for conjectures, and **solved** when a question has a complete answer. Identify the remaining cases of a partial result. State what a counterexample contradicts. Where a proposed solution awaits verification, disclose that qualification and link to the argument.

For computational evidence, give the search domain, the method, and reproducible files. Explain why a finite search covers the full claim whenever it is used as a proof. Keep status updates and supporting materials in the volume repository.

## Update or withdraw records

- Update the question, its current status, and supporting evidence in the volume. Append an event to its history when its interpretation or status changes. The current status is read directly from the entry. The site does not infer it from a date.
- To remove one record, delete its metadata from the selected metadata source. To unlist an entire volume while keeping it public, remove the topic. Restore the topic to relist it.
- Making a repository private or deleting it removes its listing after GitHub updates the public directory and the reader refreshes. The page offers a manual refresh and also refreshes on return from the browser history cache or after returning to a tab whose last check was over five minutes ago.
- Use identifiers for internal links. Keep sibling titles and URLs out of free text and cite external sources directly. Unavailable targets and the corresponding contribution notes disappear from the directory on refresh. The referencing records in other volumes remain under their publishers’ control. The directory suppresses links to other repositories under the same account in external source and history fields. Remove any independent cross-references in the publishing volumes if needed.

## Operation and limits

GitHub Pages serves the root of `main`. The browser reads the [public repository list](https://docs.github.com/en/rest/repos/repos#list-repositories-for-a-user) in batches and requests metadata from the default branches. Folder discovery uses the [Git tree API](https://docs.github.com/en/rest/git/trees#get-a-tree) and one file request per record. A compact catalog avoids per-record requests and is preferable for large volumes or frequent refreshes. Public API [rate limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) and cache delays can affect availability.

If discovery fails, the page clears prior results and offers a retry. A partial repository list is discarded. Missing records, unreadable catalogs, truncated trees, and count discrepancies produce notices. Conflicting record identifiers are excluded until the volume owners resolve them. Each total counts only successfully indexed records of that type.

The site uses public read requests and keeps the directory in browser memory. Shareable view fragments describe generic views only. The site never writes search terms, record identifiers, or volume names into those fragments. It has no catalog database, storage keys, write token, synchronization workflow, or generated inventory in Git. This design keeps volume records out of the index repository's history. The index also ignores common volume metadata, folder layouts, manuscripts, and archives to reduce the risk of accidental commits. Always keep working copies of volumes outside this repository. Separate repositories, citations, caches, and third-party copies have their own retention policies.

To preview this site, run `python -m http.server 8000 --bind 127.0.0.1` from the root and open the [local preview](http://127.0.0.1:8000/). The preview reads public data.
