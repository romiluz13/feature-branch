<h1 align="center">Feature Branch</h1>

<p align="center"><b>Your 2026 on GitHub was a movie. Here is the poster.</b></p>

<p align="center">
  <a href="https://romiluz13.github.io/feature-branch/"><img src="https://raw.githubusercontent.com/romiluz13/feature-branch/main/docs/wall.jpg" alt="Five movie posters: One Repo Town, Day 158 Still Green, The 4:57 Commit, October Was Load-Bearing, and The Long Way to Monday" width="100%"></a>
</p>

<p align="center">
  <a href="https://github.com/romiluz13/feature-branch/actions/workflows/test.yml"><img src="https://github.com/romiluz13/feature-branch/actions/workflows/test.yml/badge.svg" alt="tests"></a>
  <a href="https://www.npmjs.com/package/feature-branch"><img src="https://img.shields.io/npm/v/feature-branch" alt="npm version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-blue" alt="MIT licence"></a>
</p>

<p align="center"><b><a href="https://romiluz13.github.io/feature-branch/">Make yours in the browser</a></b>, or:</p>

```sh
npx feature-branch your-username
```

## The story

It is Tuesday, 28 July. It is 4:57 in the morning, and it is raining. Ines Nightjar pushes one more commit to a repository called `lamplighter`.

It could have waited.

Your year has a scene like that too. A contribution graph will show it to you as a green square. Feature Branch reads the same year and asks a better question: **what kind of film was it?** Up all night, and it is a noir. One repository that swallowed everything is a western. An October that nearly drowned you is a disaster movie.

Then it paints the poster, and the poster is made of your year.

<img src="https://raw.githubusercontent.com/romiluz13/feature-branch/main/docs/how-to-read-it.jpg" alt="The 4:57 Commit with notes. The title is the latest-night commit. Every tower is one week. Every lit window is one commit: 612 commits, 612 windows. The credits are counted." width="100%">

Ines is invented, and so is everyone else on this page. Your numbers will be your own.

## Seven films

| | You get it when | Look closer |
|---|---|---|
| **Noir** | A fifth of your commits came between midnight and five | Every lit window is one commit |
| **Western** | One repository took most of the year | The mesas are the year, week by week |
| **Disaster** | One month held over a third of it | The wave peaks when you did |
| **Space** | Two weeks or more without missing a day | Each ray is one week |
| **Road movie** | Weekends did the work | The road has a lane for each weekday |
| **Heist** | Ten or more repositories | Each key on the board is a repository |
| **Art house** | Thirty commits or fewer | Each bird is one day with a commit |

A quiet year gets a poster as good as a loud one. See all seven [in the gallery](https://romiluz13.github.io/feature-branch/#showing), or read [the exact rules](docs/how-it-counts.md).

## Install

**Nothing to install.** Use [the page](https://romiluz13.github.io/feature-branch/): type a username, save the PNG.

**From the terminal**, with [Node.js](https://nodejs.org) 20 or newer:

```sh
npx feature-branch your-username
```

This saves `your-username-2026.png`, 1600 by 2400 pixels, in the folder you are in. To keep the command around, run `npm install -g feature-branch`.

**Just looking?** This one needs no account and no network once it is installed:

```console
$ npx feature-branch --sample ines--nightjar
The 4:57 Commit
Tuesday, 28 July. lamplighter. It could have waited.
Saved ines--nightjar-2026.png
```

| Add | To get |
|---|---|
| `--take 1` | Another title for the same year |
| `--out poster.svg` | A vector file, for printing large |
| `--web` | The page, running on your own computer |
| `--help` | Everything else |

A busy account can take a few minutes, because GitHub limits searches. Set `GITHUB_TOKEN` to [speed it up](docs/how-it-counts.md#speed).

## Why you can believe it

- **Counted twice.** The tests count the raw commits a second, separate way for 31 invented accounts and check every line on their posters that has a number in it.
- **No guessing.** If GitHub's list of commits is [clearly incomplete](docs/how-it-counts.md#commits), you get an error, not a poster with wrong numbers.
- **No server.** Your browser or terminal talks to GitHub directly. There is no sign-in, no tracking and nothing of ours in between.
- **Public only.** It reads what anyone can already see. Private work stays off the poster.

```mermaid
flowchart LR
  A[GitHub public API] --> B[Count]
  B --> C[Pick the genre,<br>title and credits]
  B --> D[Draw the scene<br>from the year]
  C --> E[Poster]
  D --> E
```

There is no build step: the command and [the page](site) run the same modules in [`site/lib`](site/lib).

## Have an image model paint it

The art is drawn by code, so it is free and the same every time. If you would rather have it painted, bring your own Google Gemini key:

```sh
GEMINI_API_KEY=... npx feature-branch your-username --art gemini
```

One poster is one paid image, about 5 US cents at [Google's listed price](https://ai.google.dev/gemini-api/docs/pricing). Google gets a description of the scene, which never includes your name, username, repositories or messages. The key goes only to Google and is never saved.

> **Experimental.** This is tested against a stand-in for Google's API. Our one real request reached Google and was refused because the key was over its quota, so nobody here has seen a painted poster yet. If you make one, [show us](https://github.com/romiluz13/feature-branch/issues).

## Take part

This is a first release, and it covers 2026 only. If a number on your poster looks wrong, that is the bug we most want to hear about: [open an issue](https://github.com/romiluz13/feature-branch/issues).

```sh
git clone https://github.com/romiluz13/feature-branch.git
cd feature-branch
npm install
npm test        # offline, no keys
npm run web     # the page, at http://localhost:2026
```

A new genre needs a rule in [`script.js`](site/lib/script.js) and a scene in [`scenes.js`](site/lib/scenes.js).

## Licence

[MIT](LICENSE), by [Rom Iluz](https://github.com/romiluz13). The fonts in `site/fonts` are under the SIL Open Font License and [opentype.js](https://github.com/opentypejs/opentype.js) is MIT; each licence sits beside its files.

Feature Branch is independent and not affiliated with GitHub or Google.
