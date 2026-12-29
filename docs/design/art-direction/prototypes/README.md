# Art direction prototypes

Open `index.html` in a browser. No server or build is needed. The pages are in Vietnamese and use real Watlas content.

| Folder | Content |
| --- | --- |
| `a-editorial`, `b-technical`, `c-cartography` | One direction each: `home`, `explore`, `workspace`, `board` and `NOTES.md` |
| `d-combined` | A, B and C in one: `home`, `explore`, `workspace` and `NOTES.md`. Made from the files of A |
| `logo` | Five logo directions |
| `system` | The three palettes and the three type systems next to each other |
| `shared` | Data from the catalog, fonts, the small run model and the capture script |

- Prototypes only. They are not part of the site, the build or the release, and nothing in production imports them.
- Add `?theme=dark` or `?theme=light` to a page to set the theme. `workspace.html#<workflow id>` opens another workflow; only
  `debug-reproduction` has its full text.
- Progress is not saved. Pages that were not built are not linked or lead back to a page that was.
- `node shared/build.mjs` writes `data.js` and `fonts.css` again from `generated/catalog.json`.
- `node shared/capture.mjs <folder> [a|b|c|d]`, run from the repository root by its full path, takes screenshots with local Chrome and
  reports overflow, low contrast, small targets and script errors.
- Fonts are unchanged files from Fontsource under the SIL Open Font License 1.1; the license texts lie beside them in `shared/fonts`.
