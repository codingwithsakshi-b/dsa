# DSA Prep Studio

DSA Prep Studio is a responsive, local-first preparation platform. It imports your Excel workbook explicitly, keeps the archived source separate from editable progress, and calculates preparation statistics from the imported records.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. To verify the project:

```bash
npm test
npm run lint
npm run build
```

## Import your workbook

1. Open **Settings** and choose your `.xlsx` or `.xls` workbook.
2. Review the detected worksheets, mapped record counts, formulas, and validation notes.
3. Select **Confirm and import** to save it in this browser.

The app does not synchronize with Excel automatically. Workbook changes must be imported explicitly. Identical files are detected by SHA-256, and re-imports preserve user progress for matching records. The original workbook bytes remain archived in IndexedDB and can be downloaded again from Settings.

## Study data and backups

Topic, video, assignment, revision, practice, mock-test, and planner changes are saved in IndexedDB. **Export updated workbook** creates an `.xlsx` with the imported records and current progress; **Download backup** creates a restorable JSON backup containing both progress and the archived source workbook. Restoring a backup replaces the current local workspace after confirmation.

All data stays in this browser unless you explicitly download or restore a file. Clearing local data removes the imported workbook and progress.

## Architecture

- `src/components` — shared layout, import preview, error boundary, and UI primitives
- `src/contexts`, `src/providers`, `src/hooks` — workspace and theme state
- `src/data`, `src/types` — empty workspace, status options, and domain models
- `src/layouts`, `src/pages` — app shell and routed modules
- `src/services` — workbook parsing/export, backups, import reconciliation, and IndexedDB
- `src/utils`, `src/index.css` — shared progress calculations, formatting, downloads, and styles

Workbook columns are mapped by normalized header names rather than positions. Unrecognized or incomplete records produce visible import notes, and the original source bytes are retained. The workbook currently supplies no C++ implementation column or revision dates; the app does not fabricate either.
