# Board game shelf

Static React and Vite site showing the owned games in a BoardGameGeek (BGG) export. It deploys to GitHub Pages on every push to `main`.

- `collection.xml`: the BGG export and only data source. Never edit it by hand.
- `scripts/convert.js`: runs before `dev` and `build`. Writes `src/games.json` (gitignored) and downloads missing covers to `public/covers/` (committed).
- `src/style.css`: colours and box sizes are variables at the top.
- `.github/workflows/deploy.yml`: build and deploy.
- Checks: `npm run build`, then `npm test` (needs Microsoft Edge).

## Setting up a copy for a new user

Follow this when the user asks to make their own version. Steps marked **User** need their browser or login: give them the exact link and action, then wait. Skip steps already done.

### 1. Gather

Ask for their GitHub username and BGG username. Check that `git --version` works and `node -v` is 24 or later.

### 2. Fork and clone

1. **User:** fork https://github.com/inqueblot/bgg-collection/fork.
2. Clone the fork and run `npm ci`.
3. Confirm `git remote get-url origin` points to the user's fork, not `inqueblot/bgg-collection`.

### 3. Protect their email

Commits in a public repo expose the author's email. Before the first commit, offer the GitHub no-reply address. Get `id` from `https://api.github.com/users/GITHUB_USERNAME`, then run:

```bash
git config --local user.email "ID+GITHUB_USERNAME@users.noreply.github.com"
```

### 4. Replace the collection

1. **User:** log in to BGG, open the link below, refresh if BGG says the request was accepted, and save the page over `collection.xml` in the project folder.

   ```
   https://boardgamegeek.com/xmlapi2/collection?username=BGG_USERNAME&stats=1
   ```

   Do not fetch this yourself: BGG rejects requests without a login or token.
2. Tell the user that everything in the file becomes public, including games they don't own, ratings and comments.
3. Confirm the file changed (`git diff --stat collection.xml`), starts with XML and contains `own="1"`. If it doesn't, ask them to save it again. Do not continue with the previous owner's data.
4. Delete `public/covers/`, which holds the previous owner's covers.
5. Run `npm run build`. Check the reported number of games with the user, and report any `No cover for` lines. Those games show a titled box instead.
6. Replace the live site link in `README.md` with theirs.
7. Run `npm test`. Some tests may depend on the size of the collection, so read a failure before changing code.

### 5. Turn on Pages

**User**, in the fork on GitHub, before the first push:

1. **Actions** tab: enable workflows.
2. **Settings → Pages → Source**: select **GitHub Actions**.

### 6. Publish

1. Show `git status` and ask before committing and pushing.
2. Commit, then `git push -u origin main`.
3. Check the run at `https://api.github.com/repos/GITHUB_USERNAME/bgg-collection/actions/runs`.
4. Confirm that `https://GITHUB_USERNAME.github.io/bgg-collection/`, its script and one cover return 200. Only then say the site is live.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `Authentication failed` on push | **User:** run `git credential-manager github login --browser`. GitHub doesn't accept account passwords. |
| 403 on push | The saved login is the wrong account, or a fine-grained token without write access to **Contents** and **Workflows** for this repo. |
| `does not support this repository's hash algorithm` | Compare `git rev-parse --show-object-format` with the remote. If the GitHub repo is SHA-256 and empty, the user can recreate it as SHA-1. |
| No workflow run after a push | Check that workflows are enabled and that the branch is `main`. |
| Deploy step fails | Check that the Pages source is **GitHub Actions**, then re-run the workflow. |

Never ask the user to paste a token or password into the chat.
