<p align="center"><img src="assets/lantern.png" width="72" alt=""></p>
<h1 align="center">Lanternlog</h1>
<p align="center">A small offline journal for testing old games.</p>
<p align="center"><a href="#try-it">Try it</a> · <a href="docs/example.md">Example report</a> · <a href="docs/format.md">Data format</a> · <a href="docs/roadmap.md">Roadmap</a></p>

I used to play *upjers Wonderland* on an old phone. Years later I found a copy of the installer and wondered how far I'd get if I opened the game again. Would it reach the menu? Would a phone with an old save behave differently?

I wanted a way to write down the answers without losing track of which phone, which build and which attempt they came from. That's what Lanternlog does.

![A fictional Moonpost test. The game launched and reached the menu, starting play was blocked, and resuming was left untested.](docs/journal.webp)

## Try it

1. Download the repository with **Code → Download ZIP** and extract it.
2. Open **index.html** in a recent desktop browser. Keep the extracted folders together.
3. Choose **Compare** on the first *Moonpost* example. Both tests reached the menu. Only one got into the game.
4. Choose **New record** to start your own journal. No game files are required.

The two examples are fictional. They stay out of your backups.

## What to record

Use one entry per attempt. Note the build, device, installation history and network state. Record what you could actually do at each step. A connection prompt might be worth transcribing word for word. The cause can stay open.

| Observation | When to use it |
| --- | --- |
| Works | You completed this step. |
| Blocked | You tried this step and couldn't finish it. |
| Untested | You didn't try, or couldn't reach this step. |
| Not applicable | This game doesn't have this step. |

**Only have the installer?** You can save a SHA-256 fingerprint and file size with all steps untested. Lanternlog reads the selected file locally, up to 128 MiB. It doesn't install or run the file, check its origin, or automatically read its version.

**Have an old device with a save?** Keep it intact. Use a separate device for fresh-install tests. A single observation can be useful without repeating it on the only surviving copy.

## Compare and share

Save two records with the same game title. **Compare** shows both sets of conditions and highlights steps where one attempt worked and the other was blocked. A missing test is reported separately. Two runs may differ for several reasons at once.

Use **Markdown report** for a readable account of one run or a comparison. Check device details, notes and file fingerprints before posting it. Use **Back up all records** for a portable JSON copy. **Import JSON** adds new entries and skips exact matches.

## Where the records live

The journal runs in your browser without a backend, analytics or remote assets. Records normally use local browser storage, which is unencrypted and can be cleared. Moving the HTML file, switching browsers or opening a private window can make a journal appear empty. Export a backup before moving or deleting anything. If storage is unavailable, the app warns you and keeps changes in memory for the current tab.

This first version supports 250 personal entries. It's a manual observation tool. It can't restore a discontinued game, connect to its servers or determine whether a service is still running. No third-party game files are included.

## Development

There are no runtime dependencies. With Node.js 22 or newer, run the tests and optionally make a single self-contained HTML file.

```sh
node --test
node scripts/pack.js
```

Open `dist/Lanternlog.html` to try the portable build. See [Contributing](CONTRIBUTING.md) for browser tests and the folder layout. The [six-month plan](docs/roadmap.md) starts with testing the journal on more devices.

## Credits and license

An independent project by [GPRO007](https://github.com/GPRO007). I used AI assistance for the first implementation, tests, documentation and original illustrations. The game that inspired this project belongs to its respective owners. Lanternlog is unaffiliated with upjers.

[MIT license](LICENSE)
