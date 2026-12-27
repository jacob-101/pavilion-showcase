# Horizon Pavilion Showcase

Multi-tab interactive web showcase hosted live on Google Cloud Run:

- **Live Showcase:** [https://horizon-pavilion.cloud.run](https://horizon-pavilion.cloud.run)
- **Matteo Motion Lab (32 Animations):** [https://horizon-pavilion.cloud.run/matteo](https://horizon-pavilion.cloud.run/matteo)

## Included Tabs & Routes

| Route | Tab | Highlights |
| --- | --- | --- |
| [`/`](https://horizon-pavilion.cloud.run/) | **GIFs & Stickers** | Searchable GIF & sticker directory with copy/download actions and 6-theme Theme Store |
| [`/ui`](https://horizon-pavilion.cloud.run/ui) | **UI Kit** | 14-component interactive bento UI kit with choreography and manual takeover |
| [`/mizzle`](https://horizon-pavilion.cloud.run/mizzle) | **Mizzle** | Interactive 3D raincoat rail with pendulum spring physics, size selector, and bag drawer |
| [`/harlow`](https://horizon-pavilion.cloud.run/harlow) | **Harlow** | Glassmorphic Series A equity & cap table simulator |
| [`/closet`](https://horizon-pavilion.cloud.run/closet) | **Closet** | 4-screen mobile wardrobe app (Daily Builder, Closet Split Picker, Maya AI Stylist, Weekly Rail) |
| [`/energy`](https://horizon-pavilion.cloud.run/energy) | **Energy** | Isometric renewable energy cards with painterly grass stipple reveal, Day/Sunset/Night lighting, and flocking particle metrics |
| [`/cache`](https://horizon-pavilion.cloud.run/cache) | **Cache** | Semantic Cache Flow pixel-matrix Sankey diagram with hover tooltips, source filters, rolling digit drums, and Light/Dark modes |
| [`/matteo`](https://horizon-pavilion.cloud.run/matteo) | **Matteo** | 32 interactive motion studies: all 7 verified `@matteodotsui` animations plus 25 companion viral X liquid-glass, 3D tactile, fluid canvas, and spring micro-interactions |

## Run Locally on Your Mac

Requires **Node.js 22+** (no `npm install` needed — zero third-party dependencies):

```bash
node server.js
```

Then open [http://localhost:8080](http://localhost:8080) (or `/matteo`, `/energy`, `/cache`, `/closet`, `/mizzle`, `/harlow`, `/ui`).
