# BGG Shelf

My [BoardGameGeek](https://boardgamegeek.com) collection as a sortable, searchable table. It is a static site built with React, Vite and MUI X Data Grid.

`npm run sync` downloads the collection from BGG into `public/collection.json`. The site only reads that file, so visitors need no token and the token never reaches the browser.

## Setup

1. `npm install`
2. Create an API token at [boardgamegeek.com/applications](https://boardgamegeek.com/applications).
3. Copy `.env.example` to `.env.local` (gitignored) and fill in `BGG_USERNAME` and `BGG_TOKEN`.
4. `npm run sync`
5. `npm run dev`

To see the UI without a token, run `npm run dev` and add `?demo=1` to the URL.

## Updating the site

```bash
npm run sync
npm run build
```

Then upload `dist/` to any static host. Asset paths are relative, so a subfolder works too.

Everything in `collection.json` is public once deployed, including your ratings and comments.
