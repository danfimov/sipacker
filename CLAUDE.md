> **Maintenance note:** This file should be kept up to date. If you add, remove, or significantly refactor files/directories, update the relevant sections here before finishing your task.

## Project Overview

**SIPacker** is an online editor for SIGame (Своя Игра / "Own Game") question packs. It allows users to create, edit, import, and export `.siq` pack files for the SIGame engine by Vladimir Khil.

- **Stack:** React 18, Redux Toolkit, MUI v7, Formik, Dexie, JSZip, react-router-dom v6, @dnd-kit
- **Build tool:** Vite 7 + vite-plugin-pwa
- **Package manager:** Bun (`bun.lock`, version pinned in `packageManager`)
- **Styling:** SCSS Modules + MUI Emotion
- **Language:** Russian UI, TypeScript in `strict` mode

## Data Model

Pack state (stored in Redux + persisted to IndexedDB via `localPacks.ts`):

```
pack {
  uuid, name, version (always 5), restriction, date, publisher, contactUri, difficulty,
  logo (fileURI), language, tags[], authors[], sources[], comment, showmanComments, global (raw XML),
  rounds: [
    {
      name, type (undefined | 'final'), info,
      themes: [
        {
          name, info,
          questions: [
            {
              price (-1: empty cell),
              type ('simple'|'stake'|'stakeAll'|'secret'|'secretPublicPrice'|'secretNoQuestion'|'noRisk'|'forAll'|custom),
              scenario: [ { type ('text'|'image'|'audio'|'video'|'html'|'marker'), placement, duration, waitForFinish, data: { text|file } } ],
              correctAnswers[], incorrectAnswers[],
              answerType ('select'|'number'|'point'|'client'), answerOptions[], answerDeviation, answerDuration, completionMode,
              // secret types: realtheme, questionPriceType, realprice, realpriceFrom, realpriceTo, realpriceStep, transferToSelf
              info: { authors[], sources[], comments, showmanComments },
              // script, extraParams: raw XML the editor does not understand, exported unchanged
            }
          ]
        }
      ]
    }
  ]
}
```

Scenario events after the `marker` are the `answer` parameter of the format. Packs saved before the switch to version 5 are converted by `localStorage/upgradePack.ts` in the Dexie `version(3)` upgrade.

Files are stored separately in IndexedDB (`files` table), keyed by `fileURI` (a UUID), with fields: `type`, `hash`, `packUUID`, `addedAt`, `filename`, `blob`.

---

## Key Utilities (`src/utils.ts`)

| Export | Purpose |
|---|---|
| `questionTypes` | Map of type key → Russian display name |
| `initValues(schema, obj)` | Initialize Formik values from Yup schema |
| `hasQuestionInEachTheme(pack)` | Validation helper |
| `hasThemeInEachRound(pack)` | Validation helper |
| `has5ThemesInEachRound(pack)` | Checklist helper |
| `sortQuestions(questions)` | Sort by price, empty cells keep their positions |
| `isSecret(type)` | Whether the question type has its own theme and price |
| `hasAtLeast25Questions(pack)` | Checklist helper |
| `hasScenarioInEachQuestion(pack)` | Validation helper |
| `filesize(size)` | Format bytes with Russian unit symbols (uses filesize v10) |
| `formatDate(dateTime)` | Format timestamp in Russian locale |
| `extensionsMimeTypes` | Extension → MIME type map |
| `generateWaveform(w, h, url)` | Render audio waveform to Blob via canvas |
| `blockedByCors(url)` | Check if URL is blocked by CORS |

---

## Redux Store (`src/store/`)

The store uses **Redux Toolkit** (`configureStore`). Components use typed hooks from `store/hooks.ts`: `useAppSelector`, `useAppDispatch` and `usePack()` (the open pack; only inside `/pack/:packUUID` routes) — `connect()` is no longer used anywhere.

| Slice file | Actions exported |
|---|---|
| `packSlice.ts` | `loadPack(pack)` |
| `dashboardSlice.ts` | `setUploading(uploadingArray)` |
| `fileRenderingSlice.ts` | `fileRenderingStarted({ fileURI, callback })`, `fileRenderingStopped({ fileURI })`, `fileUnlinked({ fileURI })`, `setFileUnlinkCallback({ fileURI, callback })` |
| `menuSlice.ts` | `setPosition([x, y] \| null)` |

> **Note:** `fileRenderingSlice` uses `createAction` + `createReducer` (not `createSlice`) because the state stores function callbacks, which Immer cannot proxy. `serializableCheck` is disabled in `configureStore` for the same reason.

### Store shape

```
store {
  pack:           null | pack object | 'notFound'
  dashboard:      null | { uploading: [{ id, name }] }
  fileRendering:  { [fileURI]: callbackFn | undefined }
  menu:           null | { position: [x, y] | null }
}
```

---

## Pack Generation & Parsing

The editor exports only version 5 of the format ([spec](https://github.com/VladimirKhil/SI/wiki/SIQ-file-format-version-5), [XSD](https://github.com/VladimirKhil/SI/blob/master/assets/siq_5.xsd)) and imports versions 3–5.

- **`localStorage/packGenerator/index.ts`** — `generate(pack)` serializes a pack into a `.siq` ZIP (JSZip) and resolves all file references. `check(pack)` returns an array of human-readable error strings.
- **`localStorage/packGenerator/parser.ts`** — `parse(blob)` reads a `.siq` ZIP and saves the pack. `parseQuestionV4` handles the old structure (`scenario`/`atom`), `parseQuestionV5` the new one (`params`/`item`).
- **`localStorage/packGenerator/xml.ts`** — XML helpers and `toXml()`; `js2xml` from `xml-js` is not used because it corrupts quotes and ampersands.
- **`localStorage/packGenerator/fileResolver.ts`** — Maps `fileURI` references to files inside the ZIP (`Images/`, `Audio/`, `Video/`, `Html/`).

---

## Routing

```
/                        → Dashboard
/create                  → NewPack
/pack/:packUUID          → Pack (Rounds view)
/pack/:packUUID/settings → Pack Settings
/pack/:packUUID/rounds/:roundIndex         → RoundThemes
/pack/:packUUID/rounds/:roundIndex/themes/:themeIndex/questions/:questionPrice → Question
*                        → NotFound404
```

Uses React Router v6 with `BrowserRouter`. Base path configured via `vite.config.ts` using `VITE_BASE_PATH` environment variable.
Nested routes in Pack use relative paths with `<Routes>` and `<Route>` components.

---

## Styling Conventions

- Component-scoped styles use **CSS Modules** (`styles.module.scss`)
- Global variables and mixins live in `src/consts.scss`; consumed via `@use '...consts' as *` (not `@import`)
- Files needing `color.scale()` add `@use 'sass:color'` at the top
- MUI components use **Emotion**; the app-wide dark theme is defined in `src/App.tsx` (`darkTheme`), primary color `#4248fb`
- `classnames` library is used for conditional class joining

---

## Important Notes

### Build & Tooling
- **No Node.js polyfills:** `sax` (via `xml-js`) falls back when `stream` is missing; Vite's "externalized" message about it is harmless. Don't use `json2xml` from `xml-js` (needs `Buffer`)
- **No Node.js needed:** `bunfig.toml` sets `run.bun = true`, so tools with a Node shebang (Vite, tsc, knip) run on Bun
- **Overrides:** `overrides` in `package.json` pin patched transitive versions of `esbuild`, `glob`
- **TypeScript:** `tsconfig.json` (src, `strict`) and `tsconfig.node.json` (`vite.config.ts`); `bun run typecheck`. Vite only strips types, so the CI runs typecheck separately
- **Domain types:** `src/types.ts` (`Pack`, `Round`, `Theme`, `Question`, `ScenarioEvent`, `StoredFile`); import with `import type { ... } from 'types'`. Typings for untyped packages: `src/untyped-modules.d.ts`
- **Import Aliases:** `components/`, `routes/`, `localStorage/`, `store/`, `assets/`, `utils`, `consts` — defined both in `vite.config.ts` and `tsconfig.json`; keep them in sync
- **PWA:** Managed by `vite-plugin-pwa` with Workbox (`sw.js` is generated and registered at build time)

### Code Quality
- **oxfmt:** `.oxfmtrc.json` — single quotes, no semicolons, 100-char line width, LF line endings
- **oxlint:** `.oxlintrc.json` — `correctness` category + `react` and `jsx-a11y` plugins + selected rules
- **knip:** `knip.json`, `bun run knip` — unused files, exports, dependencies. Lazy routes are listed as entries
- **Husky + lint-staged:** Pre-commit hook runs oxfmt + oxlint `--fix` on staged `src/**/*.{ts,tsx,scss,css}` files
- **Scripts:** `bun run format` (format all src), `bun run lint` (lint + autofix all src)

### React & Routing
- **React 18:** Uses `createRoot` API from `react-dom/client`
- **React Router v6:** Uses `BrowserRouter`, `useNavigate`, `useParams` (no history package)
- **MUI v7:** Material-UI (`@mui/material` only)

### Drag & Drop
- **@dnd-kit:** Modern DnD library with React 18 support
- Y-axis only dragging in `ItemsList` component
- Backward-compatible API with old `provided` object pattern

### Custom Hooks
- **useBeforeUnload:** Native `beforeunload` event wrapper for unsaved changes warning
- **useBottomScrollListener:** Scroll detection with debouncing for infinite scroll

### Storage
- **IndexedDB:** Default 250 MB limit (browser-dependent, Safari: 30 MB hard limit)
- **Dexie v4:** IndexedDB wrapper with modern API
- **File Storage:** Files stored by UUID with hash-based deduplication

### Pack Format
- `.siq` files are ZIP archives containing:
  - `content.xml` - Pack structure and questions
  - `Images/`, `Audio/`, `Video/`, `Html/` - Media files
  - `Texts/` - Shared authors and sources (version 4 only)
