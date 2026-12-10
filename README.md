# genieos.si

The public website for Genie OS, an Android distribution run by an AI agent.

Plain static site: HTML, CSS and a few ES modules. No build step, no framework, no third-party requests.

| File | What it does |
| --- | --- |
| `index.html` | Home page content and meta tags |
| `devices/index.html` | Devices page: supported devices with their download links (GitHub releases of genie-rom/android_devices), and how to maintain a new one. Header and footer are copies of the home page's, so change both |
| `styles.css` | Palette, layout, responsive and reduced-motion rules |
| `site.js` | Sticky header, mobile menu, and the full-width feature slider |
| `slides.js` | Canvas art for the feature slides (curiosity loop, voice and gestures, replies, prompt-injection guard) |
| `orb.js` | The hero phone's listening screen: a canvas port of the OS's `GenieOrbView` |
| `404.html` | Not-found page (GitHub Pages serves it automatically) |
| `docs/index.html` | `genieos.si/docs` redirects to the [knowledge base](https://github.com/genie-rom/knowledge-base) |
| `assets/` | Logo, favicons, touch icons, OG image, boot animation |
| `robots.txt`, `sitemap.xml`, `site.webmanifest` | SEO and install metadata |
| `CNAME`, `.nojekyll` | GitHub Pages custom domain, and serve files as they are (no Jekyll) |
| `src/` | Source of the social preview image (`og-image.svg`) and the script that renders it |

## Run it locally

ES modules do not load from `file://`, so serve the folder:

```sh
python3 -m http.server 8765
```

Then open http://localhost:8765.

## Notes

- Fonts are the system UI and monospace stacks, so nothing is downloaded before first paint.
- The hero phone shows Genie listening, as on the device. `orb.js` follows `GenieOrbView` in the
  LISTENING phase with a simulated mic level, centred with no "Listening…" panel. It always animates (by choice, also for reduced motion) and pauses off screen.
- The "Why Genie OS?" slider shows one feature per screen. Swipe, the arrows, the dots or the arrow keys
  move it. Each slide's art is a canvas scene from `slides.js`, in the same glow style as the orb; only the
  slide on screen animates. It moves on by itself every 8 seconds (`INTERVAL` in `site.js`) and loops
  (from the last slide it fades back to the first instead of scrolling backwards),
  with a progress fill in the active dot. It waits while it is off screen, the tab is hidden or a control
  has keyboard focus, and the round button next to the dots pauses it.
  To add a slide, copy an `li.slide`, update its `aria-label` ("3 of 3: ..."), and add a matching dot
  (with its empty `<i></i>`).
- The Contribute section has no form: its buttons open a chat on X or the Discord server.
- A Content-Security-Policy meta tag allows only same-origin resources. Keep it that way, or update it
  if you add a third-party service.
- `assets/og-image.png` (1200×630) is rendered from `src/og-image.svg` with WebKit. Regenerate it if the
  headline changes:

  ```bash
  printf '<!doctype html><html><head><style>html,body{margin:0;overflow:hidden}svg{display:block}</style></head><body>%s</body></html>' "$(cat src/og-image.svg)" > /tmp/og.html
  swift src/render.swift /tmp/og.html assets/og-image.png 1200 630
  ```

- SEO: each page has a title, description, canonical URL, Open Graph and Twitter tags, and JSON-LD
  (`WebSite`, `Organization` and `SoftwareApplication` on the home page, `BreadcrumbList` on Devices).
  Add new pages to `sitemap.xml`.

## Deploy

Hosted on GitHub Pages from the public `genie-rom/www` repo, branch `main`, folder `/`. Every push to
`main` deploys. The custom domain `genieos.si` is set in `CNAME`, with HTTPS enforced. `.nojekyll` makes Pages
serve the files exactly as they are. GitHub Pages can't set response headers, so the security policy lives in
each page's Content-Security-Policy meta tag.

## License

Apache License 2.0, see [LICENSE](LICENSE).
