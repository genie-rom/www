# genieos.si

The public website for Genie OS, an Android distribution run by an AI agent.

Plain static site: HTML, CSS and a few ES modules. No build step, no framework, no third-party requests.

| File | What it does |
| --- | --- |
| `index.html` | Home page content and meta tags |
| `devices/index.html` | Devices page: supported phones and how to maintain a new one. Header and footer are copies of the home page's, so change both |
| `styles.css` | Palette, layout, responsive and reduced-motion rules |
| `site.js` | Sticky header, mobile menu, and the full-width feature slider |
| `slides.js` | Canvas art for the feature slides (curiosity loop, voice and gestures, replies, prompt-injection guard) |
| `orb.js` | The hero phone's listening screen: a canvas port of the OS's `GenieOrbView` |
| `404.html` | Not-found page (Netlify serves it automatically) |
| `assets/` | Logo, favicons, touch icons, OG image, boot animation |
| `robots.txt`, `sitemap.xml`, `site.webmanifest` | SEO and install metadata |
| `netlify.toml` | Netlify publish settings, security headers, www to apex redirect, `/docs` short link to the knowledge base |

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
- The Contribute section has no form: its button opens a chat on X.
- A Content-Security-Policy meta tag allows only same-origin resources. Keep it that way, or update it
  if you add a third-party service.
- `assets/og-image.png` is rendered from the logo with a small Swift script (AppKit). Regenerate it if the headline changes.

## Deploy

Hosted on Netlify from the private `genie-rom/www` repo, branch `main`. No build command; the publish
directory is the repo root. Every push to `main` deploys. The custom domain is `genieos.si`, with
`www.genieos.si` redirecting to it.
