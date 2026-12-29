# My board games

The games I own, from [BoardGameGeek](https://boardgamegeek.com), as boxes on a shelf. Click a box for its details. On a phone the boxes stand on end and show their titles.

It is a static site built with React and Vite, in plain CSS.

```bash
npm install
npm run dev
```

## Updating the collection

1. Log in to BGG in your browser and open `https://boardgamegeek.com/xmlapi2/collection?username=YOU&stats=1` with your username. If BGG says the request was accepted, wait a few seconds and refresh.
2. Save the page in this folder as `collection.xml`.
3. Run `npm run build` to fetch covers for new games, then commit `collection.xml` and `public/covers/` and push. GitHub Actions publishes the site to GitHub Pages.

`collection.xml` is the source of truth. `npm run dev` and `npm run build` first run `scripts/convert.js`, which picks out the owned games and downloads any new covers into `public/covers/`. Delete that folder to fetch every cover again.

Ratings and comments on owned games are public once the site is deployed.

## Changing the look

The wall and shelf colours and the box sizes are variables at the top of `src/style.css`. Spine and box-side colours are taken from each cover.

## Tests

`npm test` checks the shelf at phone, tablet and desktop sizes, using Playwright and the installed Microsoft Edge. Screenshots land in `test-results/`.
