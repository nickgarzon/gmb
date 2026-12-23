# Table Ready

A blackjack trainer that works offline. It has 19 levels, from table signals to Hi-Lo card counting, and a free play table with simulated players.

## Use it

- **iPhone and iPad:** open the web address in Safari, tap Share, then Add to Home Screen. Open the app from the Home Screen one time while you are online. After that it works without a connection.
- **Windows:** open the web address in Edge or Chrome and select the install icon in the address bar. You can also download the `docs` folder and open `index.html`.

Progress stays on each device. Settings has a backup that moves it to another device.

## Publish it

The app is the `docs` folder. In GitHub, open Settings, Pages. Select "Deploy from a branch", then your branch and `/docs`.

Change `VERSION` in `docs/sw.js` with each release. Devices then download the new files.

## Where the numbers come from

| Item | Source |
| --- | --- |
| Strategy charts and expected values | `tools/gen-strategy.mjs` calculates them from the exact deck composition for each rule set |
| Index numbers | Published Hi-Lo indices, checked with `tools/check-indices.mjs` |
| Value of counting | `tools/sim-counting.mjs` |

These numbers were compared with [Wizard of Odds](https://wizardofodds.com/games/blackjack/):

| Item | Result |
| --- | --- |
| Six strategy charts (1, 2, and 4 to 8 decks; dealer hits or stands on soft 17) | Every cell agrees, with and without double after split and surrender |
| Two-card expected values (6 decks H17 and S17, 2 decks H17) | Largest difference 0.0001 of a bet |
| House edge of the ten tables in the app | Largest difference 0.015 percentage points |
| Illustrious 18 and Fab 4, dealer stands on soft 17 | All 22 numbers agree |

The index numbers for a dealer who hits soft 17 are not in that table. They come from `tools/check-indices.mjs`. The true count is rounded down in this app, but the site rounds it to the nearest number.

## Tests

```bash
node --test tests/*.test.mjs
```

The fonts are Besley and Hanken Grotesk, under the SIL Open Font License. See `docs/fonts`.
