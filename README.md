# FreshMart (Vanilla JS Demo)

Single-page “grocery store” demo built with **plain HTML/CSS/JS** (no frameworks, no build step).

## Files

- `index.html`: app markup (Home / Products / Cart sections)
- `style.css`: all styling (responsive + reduced-motion)
- `script.js`: SPA navigation + product rendering + cart logic (persists to `localStorage`)

## Run

Because this project uses only static files, you can run it in either of these ways:

### Option A: Open directly

Open `index.html` in your browser.

### Option B (recommended): Serve locally

Serving avoids any browser quirks around local file access and matches real-world hosting.

With Python installed:

```bash
python -m http.server 5173
```

Then open:

- `http://127.0.0.1:5173/`

## What it does

- **SPA navigation**: switches between sections without reloading
- **Product browsing**: searchable product grid (inline SVG thumbnails)
- **Cart**: add/remove/update quantity/clear
- **Totals**: calculates subtotal/total
- **Persistence**: cart saved in `localStorage` under `freshmart_cart_v1`

## Notes

- If you ever see the page blank with errors in the browser console, it usually means a JavaScript runtime error occurred during initial load.

