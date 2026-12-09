# IMMORTALITY® — Creative agency landing

Concept landing page by **Valentyn Bilan** — 1:1 build of the Figma layout *IMMORTALITY — Landing / Desktop v2 (Bold)* with an award-style motion layer.

**Live:** enable GitHub Pages (Settings → Pages → Deploy from branch `main` / root).
Add `?static` to the URL to see the page without motion (used for pixel-perfect checks against Figma).

## Stack
- Plain HTML / CSS / JS — no build step needed to run
- GSAP 3.13 + ScrollTrigger + SplitText, Lenis smooth scroll (self-hosted in `js/vendor`)
- Custom WebGL hero shader (`js/webgl.js`): cursor-driven liquid displacement + RGB split, living lime ribbon
- Fonts self-hosted: Nastup (display), Manrope, Geist Mono, Plus Jakarta Sans, Inter

## Layout system
- **≥1100px** — 1:1 desktop composition from the 1920 Figma frame, fluid-scaled (`1u = 1px of the 1920 frame`)
- **<1100px** — reflowed tablet / mobile layout (`1m = 1px of a 390 frame`), burger menu, swipe slider, scroll-snap lab strip
- Edit `css/style.src.css`, then run `python3 build.py` to regenerate `css/style.css`

## Motion
Preloader · split-text reveals · velocity-reactive marquees · image clip reveals + parallax · liquid fill sweeps on outline type ·
counters · sticky process rail · services hover-image follower · magnetic buttons · custom cursor · testimonial slider ·
footer wordmark wave. Respects `prefers-reduced-motion`.
