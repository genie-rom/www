# genieos.si

The public website for Genie OS, a voice-first Android OS built on LineageOS.

Plain static site: HTML, CSS and one ES module. No build step, no framework, no third-party requests.

| File | What it does |
| --- | --- |
| `index.html` | All page content and meta tags |
| `styles.css` | Palette, layout, responsive and reduced-motion rules |
| `site.js` | Sticky header, mobile menu, and the hero phone demo |
| `404.html` | Not-found page (Netlify serves it automatically) |
| `assets/` | Logo, favicons, touch icons, OG image, boot animation |
| `robots.txt`, `sitemap.xml`, `site.webmanifest` | SEO and install metadata |
| `netlify.toml` | Netlify publish settings, security headers, www to apex redirect |

## Run it locally

ES modules do not load from `file://`, so serve the folder:

```sh
python3 -m http.server 8765
```

Then open http://localhost:8765.

## Notes

- Fonts are the system UI and monospace stacks, so nothing is downloaded before first paint.
- The hero demo is plain HTML and CSS driven by `site.js`. It pauses when off screen, has a pause button,
  and does not autoplay when the visitor prefers reduced motion. Without JavaScript it shows a still frame.
- A Content-Security-Policy meta tag allows only same-origin resources. Keep it that way, or update it
  if you add a third-party service.
- `assets/og-image.png` is rendered from the logo with a small Swift script (AppKit). Regenerate it if the headline changes.

## Deploy

Hosted on Netlify from the private `genie-rom/www` repo, branch `main`. No build command; the publish
directory is the repo root. Every push to `main` deploys. The custom domain is `genieos.si`, with
`www.genieos.si` redirecting to it.
