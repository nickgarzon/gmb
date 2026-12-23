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

## Tests

```bash
node --test tests/*.test.mjs
```

The fonts are Besley and Hanken Grotesk, under the SIL Open Font License. See `docs/fonts`.
