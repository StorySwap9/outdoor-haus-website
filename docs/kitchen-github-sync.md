# Synchronizing the kitchen release with GitHub

Do not run these commands until the release is approved. Do not force-push, merge into `main`, or deploy the collection to production.

## What is where

- The clean candidate is `5279f21429da873b22e275c6ee347af8acab0171`. Its tree matches `2cdd742`.
- GitHub `feature/outdoor-kitchen-collection-main` and draft PR #3 still point at `e4e9343`.
- `5279f21` contains `e4e9343` plus `38efd67`, `bdae19e`, `aa293ba`, `c0421f1`, and `2cdd742`.
- The Vercel storage work is on `feature/kitchen-vercel-storage`, starting from `5279f21`.
- The growth checkout at `C:\Users\yjund\.cursor\outdoor-haus-website` is a different branch. Leave its uncommitted files where they are. Do not switch that checkout onto this branch.

The release folder’s `origin` currently points at the local bundle, not GitHub. The workspace checkout’s `origin` is GitHub.

## Safe update after approval

Run this from the release checkout, not from the growth checkout.

1. Confirm the growth checkout is still on its own branch and still has its uncommitted work.
2. Point this checkout at GitHub without printing credentials:

   ```bash
   git remote set-url origin https://github.com/StorySwap9/outdoor-haus-website.git
   git fetch origin
   ```

3. Stop if `origin/feature/outdoor-kitchen-collection-main` is no longer `e4e9343`.
4. Confirm the candidate is a descendant, which makes a normal push a fast-forward:

   ```bash
   git merge-base --is-ancestor e4e93430b18015449c39a2d368324a2a3b603eac HEAD
   ```

5. Push the storage branch. This does not update PR #3 by itself:

   ```bash
   git push -u origin feature/kitchen-vercel-storage
   ```

6. To move draft PR #3 forward, fast-forward the existing branch only after the ancestor check succeeds:

   ```bash
   git push origin HEAD:feature/outdoor-kitchen-collection-main
   ```

   Refuse the push if Git rejects it. Do not add `--force`.
7. Confirm the PR is still a draft and that its head is the new commit. Confirm the preview is protected before anyone opens it. Leave the production flag off.

A protected staging project can deploy this branch after the dashboard steps in `docs/kitchen-vercel-storage.md`. That is a separate approval from merging into `main`.
