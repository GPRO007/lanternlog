# Contributing to Lanternlog

One useful contribution is to open the two examples in a browser you use and tell me where the comparison gets confusing. A short report is enough.

For a bug, include the browser and OS version, what you clicked, what you expected and what happened. Try to reproduce it with the fictional examples first. Leave out personal backups, game installers, saves, account details and device identifiers.

## Working on the code

| Path | Purpose |
| --- | --- |
| `index.html`, `src/style.css` | Page structure, forms and layout |
| `src/journal.js` | Validation, merging, comparison, fingerprinting and Markdown |
| `src/app.js` | Rendering, local storage and file selection |
| `examples/moonpost.js` | Two fictional observations used by the app and tests |
| `scripts/pack.js` | Portable build with embedded assets and content security hashes |
| `tests/` | Node checks and optional end-to-end browser tests |

Open `index.html` directly for development. Keep the app useful with the network turned off. Use plain text when displaying imported data. If a change affects the data format, include an old backup in a regression test and explain how it will be handled.

Run these from the project root with Node.js 22 or newer.

```sh
node --test
node scripts/pack.js
```

For the optional browser checks, use a Python environment with Playwright and its Chromium browser installed. A system Chromium path can also be supplied via `CHROMIUM_PATH`.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
```

The test opens the source and portable editions with networking disabled. It creates temporary data, checks the comparison, downloads a backup and imports it again at phone and desktop widths.

## Before opening a pull request

Describe the problem and how you checked the fix. For a UI change, a screenshot using fictional records helps. Mention anything you couldn't test. Keep generated builds in `dist/` and personal records outside the repository.
