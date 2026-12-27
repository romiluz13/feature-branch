# How it counts

Everything on a poster comes from GitHub's public API. This page says exactly what is counted, and where the limits are.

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

If none is true, a looser version of noir, road movie, heist or western is used. A year that is cut off, or limited to the account's own repositories, is never made into a disaster film, because its busiest month may not be the real one.

## Commits

- They are the public ones GitHub's [commit search](https://docs.github.com/en/rest/search/search#search-commits) finds for the account. The searches ask for public work only, so a token that can see your private repositories adds nothing from them.
- The same commit in several mirrors counts once. Merge commits are left out.
- Hours and weekdays use the time zone written in each commit. If most commits carry none, the poster says nothing about hours.
- If GitHub says its list is incomplete, it is asked again, up to three more times, at a fresh address each time (GitHub replays an incomplete answer to the same address). If the list is still incomplete, or is clearly shorter than GitHub announces (more than one, and more than 2%), you get an error instead of a poster.

## More than 1,000 results

GitHub search returns at most 1,000 results, and copies in other people's mirrors use them up. Above that:

- If the account's own repositories have at least 100 results, the poster keeps to those when most recent work is there, or when copies leave fewer than 100 commits to count and they hold more. It says so, and leaves out pull requests.
- Otherwise, or if that is still over 1,000, it covers the most recent commits and prints the date it starts from. Pull request totals then say "in 2026", because they cover the whole year.

## Pull requests and the catchphrase

- Pull requests merged in 2026 can include ones opened earlier. An incomplete count is left off.
- The catchphrase comes from a fixed list of classic messages ("wip", "fix", "oops"). No other message text is kept.

## Speed

Without a token GitHub allows about ten searches a minute. In our runs an account with about 600 results took 45 seconds, and accounts with 1,000 or more took two to four minutes. Set `GITHUB_TOKEN` to go faster; a token with no permissions is enough, and it is sent only to GitHub.
