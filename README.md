# MuseScore to PDF

A static GitHub Pages site that installs a bookmarklet. Run the bookmarklet on
a musescore.com score page and it loads every page of the score in the site's
own viewer, then shows a print view you can print or save as a PDF. Works in
desktop browsers, iOS Safari and Android Chrome.

There is no backend. musescore.com sits behind a Cloudflare bot challenge and
sends no CORS headers, so a page on another origin (or a proxy) cannot fetch a
score. The bookmarklet runs inside the score page in your own browser session
instead.

Only use it for scores you are allowed to print or download.

## Files

- `index.html` - landing page: install instructions and a "paste URL, open score" form.
- `bookmarklet.js` - the code that runs on the score page. `index.html` fetches
  it and builds the `javascript:` link from it, so there is no build step.

## Deploy

Push to GitHub, then Settings > Pages > Deploy from a branch > `main` / root.

## Local preview

    python3 -m http.server 8000

`index.html` must be served over HTTP; it fetches `bookmarklet.js`.

## If it stops working

The bookmarklet depends on two things in the MuseScore viewer: page images
whose URL matches `score_<n>.svg` or `score_<n>.png`, and one sibling element
per page (inside `#jmuse-scroller-component` when present). If the viewer
changes, update `PAGE_RE` and the page lookup at the top of `bookmarklet.js`.
