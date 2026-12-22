# Horizon Pavilion Showcase

Multi-tab interactive web showcase hosted on Cloud Run (`https://horizon-pavilion.cloud.run`).

## Included Tabs & Routes

| Route | Tab | Highlights |
| --- | --- | --- |
| `/` | **GIFs & Stickers** | Searchable GIF & sticker directory with copy/download actions and 6-theme Theme Store |
| `/ui` | **UI Kit** | 14-component interactive bento UI kit with choreography and manual takeover |
| `/mizzle` | **Mizzle** | Interactive 3D raincoat rail with pendulum spring physics, size selector, and bag drawer |
| `/harlow` | **Harlow** | Glassmorphic Series A equity & cap table simulator |
| `/closet` | **Closet** | 4-screen mobile wardrobe app (Daily Builder, Closet Split Picker, Maya AI Stylist, Weekly Rail) |
| `/energy` | **Energy** | Isometric renewable energy cards with painterly grass stipple reveal, Day/Sunset/Night lighting, and flocking particle metrics |
| `/cache` | **Cache** | Semantic Cache Flow pixel-matrix Sankey diagram with hover tooltips, source filters, rolling digit drums, and Light/Dark modes |

## Run Locally on Your Mac

Requires **Node.js 22+** (no `npm install` needed — zero third-party dependencies):

```bash
node server.js
```

Then open [http://localhost:8080](http://localhost:8080) (or `/energy`, `/cache`, `/closet`, `/mizzle`, `/harlow`, `/ui`).
