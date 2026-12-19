# Publishing and maintaining the problem index

## List a volume

1. Publish the work in its own public, non-fork repository under [the publishing account](https://github.com/yangyangguang1991-tech). Keep manuscripts, supporting files, citation records, and releases there.
2. Add a UTF-8 file named `volume.json` to the root of that repository's default branch to provide bibliographic details. The fields are documented below.
3. In the volume repository's **About** settings, add the [GitHub topic](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/classifying-your-repository-with-topics) `pc-mpcs-volume` when it is ready for readers.
4. Reload the [research index](https://yangyangguang1991-tech.github.io/problems-and-conjectures-mathematics-physics-and-computer-science/). Check the title, links, entry count, and release assets. A missing or unreadable metadata file leaves the repository listed by its GitHub name.

## Document a problem or conjecture

Give each entry a stable identifier and state the problem with its assumptions, quantifiers, and parameter ranges. Cite the earliest formulation you can document and link to the sources that establish subsequent progress. Distinguish an original proposal from a reformulation of an existing question.

Record the status as of the cited edition. Use terms such as **open**, **partially resolved**, **proved**, or **disproved** for conjectures, and **solved** when a question has a complete answer. Identify the remaining cases of a partial result. State what a counterexample contradicts. Where a proposed solution awaits verification, disclose that qualification and link to the argument.

For computational evidence, give the search domain, the method, and reproducible files. Explain why a finite search covers the full claim whenever it is used as a proof. Keep status updates and supporting materials in the volume repository.

## Describe a volume

Use a single JSON object with plain English text. All fields are optional. Keep the metadata in the volume repository so that the directory can change independently of this site's Git history.

| Field | Meaning |
| --- | --- |
| `title` | Full bibliographic title with the volume designation |
| `series` | Series name shared across its volumes |
| `volume` | Positive integer used for numerical ordering within the series |
| `subject` | Primary field used for filtering, such as Mathematics, Physics, or Computer Science |
| `identifier` | Short identifier used in citations and searches |
| `description` | Brief account of the questions covered. The GitHub description is the fallback. |
| `entries` | Nonnegative integer giving the number of problem and conjecture entries |
| `language` | Language of the manuscripts |
| `version` | Published edition in major.minor.patch format, with an optional leading `v`. Supply this field once a public release exists. |
| `guide`, `catalog` | File paths relative to the default branch root. Use letters, digits, dots, spaces, underscores, hyphens and forward slashes. |
| `downloads` | Array of objects with `file` and `label` strings. Each file must match an uploaded asset of the specified edition. |
| `licenses` | Optional rights metadata with `manuscripts` and `software` keys. The volume's own license files supply the terms. |

For direct downloads, publish the matching tag with a leading `v`. Use simple asset names beginning with a letter or digit and containing only ASCII letters, digits, dots, underscores, and hyphens. Update the edition and file names together when publishing a new release. The **Latest release** link follows GitHub's [latest release designation](https://docs.github.com/en/repositories/releasing-projects-on-github/linking-to-releases). Direct asset links use the edition in the metadata.

The directory sorts by subject, series, volume number, and title. Search checks titles, identifiers, repository names, and descriptive text. An entry total is displayed only when all volumes in the current selection report a count.

## Change a listing

- **Update** the metadata in the volume repository and reload the directory.
- **Unlist** a volume by removing its topic. This leaves the repository public and reachable by its direct URL.
- **Relist** a volume by restoring the topic to the public repository.

A deleted or private repository drops out of the directory after GitHub updates its public listings and the page reloads successfully. GitHub search and content caches may update at different times. An external copy or citation is outside the scope of this index.

## Maintain the site

GitHub Pages serves the root of `main`. The page requests the [public repository list](https://docs.github.com/en/rest/repos/repos#list-repositories-for-a-user) in batches, then reads metadata from the eligible repositories. It uses no access token and stores no directory snapshot. If the listing request fails, the page offers a retry and the GitHub search link.

Keep repository names for individual volumes, release links, generated inventories, downloaded data, and per-volume commit messages out of this repository. Changes to the directory require no index commit, scheduled job, or submodule.

To preview this site locally, run `python -m http.server 8000 --bind 127.0.0.1` from its root and open [the local preview](http://127.0.0.1:8000/). The preview reads the same public directory as the published site.
