# Board game shelf

A static site that shows the games you own on [BoardGameGeek](https://boardgamegeek.com) (BGG) as boxes on a shelf. Built with React and Vite.

**Example:** https://inqueblot.github.io/bgg-collection/

## Make your own

You need a GitHub account, a BGG account with games marked as owned, [Git](https://git-scm.com) and [Node.js 24](https://nodejs.org).

To have [Claude Code](https://claude.com/claude-code) guide you, start it in an empty folder and paste:

```
Read https://raw.githubusercontent.com/inqueblot/bgg-collection/main/CLAUDE.md and follow "Setting up a copy for a new user" to make my own version.
```

To do it yourself, follow these steps.

### 1. Fork and clone the repo

1. [Fork this repo](https://github.com/inqueblot/bgg-collection/fork).
2. Clone your fork, replacing `YOU` with your GitHub username:

   ```bash
   git clone https://github.com/YOU/bgg-collection.git
   cd bgg-collection
   npm install
   ```

### 2. Add your collection

1. Log in to [BGG](https://boardgamegeek.com) in your browser.
2. Open this link, replacing `BGG_USERNAME` with your BGG username:

   ```
   https://boardgamegeek.com/xmlapi2/collection?username=BGG_USERNAME&stats=1
   ```

3. If BGG says the request was accepted, wait a few seconds and refresh.
4. Save the page as `collection.xml` in the project folder, replacing the existing file. In a public repo, anyone can read everything in this file, including your ratings and comments.
5. Delete the `public/covers/` folder. It holds the previous collection's covers.
6. Run `npm run dev` to download your covers and start the site.
7. Open the address shown in the terminal and check your shelf.

### 3. Turn on GitHub Pages

In your fork on GitHub:

1. Open the **Actions** tab and enable workflows.
2. Open **Settings → Pages** and set **Source** to **GitHub Actions**.

### 4. Publish

1. Commit and push:

   ```bash
   git add -A
   git commit -m "Add my collection"
   git push
   ```

2. Wait for the deploy to finish in the **Actions** tab.
3. Open `https://YOU.github.io/bgg-collection/`.

## Update your collection

1. Save a new `collection.xml` from the BGG link above.
2. Run `npm run build` to download covers for new games.
3. Commit and push.

## Change the look

Edit the variables at the top of `src/style.css` to change the wall colour, shelf colours and box sizes.
