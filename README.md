# Feature Branch

**Your 2026 on GitHub as a movie poster.**

| | | | |
|---|---|---|---|
| ![The 4:57 Commit](site/posters/ines--nightjar.jpg) | ![One Repo Town](site/posters/walt--ferrous.jpg) | ![October Was Load-Bearing](site/posters/june--tidewater.jpg) | ![Day 158, Still Green](site/posters/juno--perigee.jpg) |
| ![The Long Way to Monday](site/posters/dot--saturday.jpg) | ![The 19 Repo Job](site/posters/basil--threadgold.jpg) | ![23 Commits, Unhurried](site/posters/wren--little.jpg) | |

Type a username. One fact about the year picks the genre: late nights make a noir, one dominant repository makes a western, a huge October makes a disaster film. The year is also the scenery. In the noir above, every lit window is one commit. The credits at the bottom are counted, not made up.

All seven people above are invented.

## Try it

You need Node 20 or newer.

```sh
npm install
node bin/feature-branch.js --sample ines--nightjar   # offline, no key
node bin/feature-branch.js your-username             # public GitHub activity
node bin/feature-branch.js --web                     # the same thing as a page, at localhost:2026
```

`--take 1` gives another title for the same year. `--out poster.svg` writes a vector file. `--help` lists the rest.

An account with more than a few hundred commits takes a minute or two, because GitHub allows about ten searches a minute without a token. Set `GITHUB_TOKEN` (no permissions needed) to go faster.

## Which film you get

The first line that is true wins.

| Genre | When |
|---|---|
| Art house | 30 public commits or fewer |
| Noir | At least 20% of commits between midnight and five |
| Western | One repository has at least 60% of commits |
| Disaster | One month has at least 35% of commits |
| Space | At least 14 days in a row with a commit |
| Road movie | At least 35% of commits on weekends |
| Heist | Ten or more repositories |

If none is true, a looser version of noir, road movie, heist or western is used.

## What the numbers mean

- Commits are the public ones GitHub's [commit search](https://docs.github.com/en/rest/search/search#search-commits) finds for the account. The same commit in several mirrors counts once. Merge commits are left out.
- Hours and weekdays use the time zone written in each commit. If most commits carry none, the poster says nothing about hours.
- GitHub search returns at most 1,000 results. Above that, often because of copies in other people's mirrors, the poster keeps to the account's own repositories if most recent work is there, says so, and leaves out pull requests. Otherwise, or if that is still over 1,000, it covers the most recent commits and prints the date it starts from. Pull request totals then say "in 2026", because they cover the whole year.
- If GitHub says its commit list is incomplete, or sends clearly fewer commits than it announces (more than one, and more than 2%), you get an error instead of a poster. An incomplete pull request count is left off.
- Pull requests merged in 2026 can include ones opened earlier.
- The catchphrase comes from our fixed list of common messages ("wip", "fix", "oops"). No other message text is kept.

## Have an image model paint it

The house painter is code: free, offline, the same every time. If you prefer generated art, bring your own Google Gemini key:

```sh
GEMINI_API_KEY=... node bin/feature-branch.js your-username --art gemini
```

This makes one paid request to `gemini-nano-banana-3`, about 5 US cents at [Google's listed price](https://ai.google.dev/gemini-api/docs/pricing). **It has been tested against a stand-in for Google's API, not yet with a real key.**

- Google gets a scene description built from sentences in [`site/lib/prompt.js`](site/lib/prompt.js). Names, usernames, repositories and messages are never in it, so nothing written in an account can steer the model.
- The model paints only the picture. Titles, credits and numbers are set by code on top.
- The key goes only to Google, in a request header. It is not saved, logged or put in the poster. On the page it stays in the tab, and there is no server of ours to send it to.

## How it is built

`site/` is a static page with no build step, and the command uses the same modules:

`collect.js` (GitHub) → `facts.js` (counting) → `script.js` (genre, title, credits) → `scenes.js` or `paint.js` (art) → `poster.js` (lettering)

`npm test` runs everything offline. One test counts the raw commits a second, separate way and fails if any number on any sample poster disagrees.

## Licence

Code: [MIT](LICENSE). Fonts in `site/fonts` are under the SIL Open Font License, with each licence beside its font. [opentype.js](https://github.com/opentypejs/opentype.js) is MIT.

Feature Branch is independent and not affiliated with GitHub or Google.
