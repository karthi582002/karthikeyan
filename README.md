# The Data Nexus

Portfolio of Karthikeyan M, Data Engineer & Backend Engineer.

React, TypeScript, Vite, Three.js (React Three Fiber and Drei), GSAP, Lenis and Tailwind CSS.

## Run it

Needs Node.js 22.12 or newer.

```bash
npm install
npm run dev       # development server
npm run build     # type-check, then production build into dist/
npm run preview   # serve the production build locally
```

## The idea

A product studio, white by day and deep navy by night. Data is always a flowing ribbon or a set of
records, backend is always a built structure in porcelain and glass. The hero follows 126 records
from seven branches to a finished dashboard as the visitor scrolls. Its shapes are illustrative,
not business figures. Upright phones get their own version of it (`TowerScene.tsx`), where everything
falls and the camera falls with it. The flagship project's
scene sends sample records (`src/data/samples.ts`) through four steps into one table. The skills section is a
rocket in seven parts (`src/data/launch.ts`, `RocketScene.tsx`) that locks together and lifts off with the scroll or
the Launch button. The page closes with a race car (`src/stage/car.ts`, `CarScene.tsx`): it is fitted together, races on
nitro, brakes, and the contact details appear. Its timing is in `src/data/race.ts` and its sound, synthesized in the
browser, in `src/hooks/engine.ts`. Eight more sets assemble as they come into view.

## Themes

- **Dark mode:** the moon button. Light is the default, and the choice is remembered.
  The new look opens in a circle from the button.
- **Christmas:** the snowflake button. On by itself from 1 December to 6 January, off for the rest of
  the year. Snow settles on buttons and can be grabbed and thrown. Dates are in `src/hooks/useTheme.ts`,
  snow in `src/components/ui/Snowfall.tsx`, trees, hat and snowman in `src/stage/festive.tsx`.
- **Santa:** pressing the snowflake sends him across the screen, left to right on wide screens and downward
  on phones, and the theme changes behind him. The sleigh is `src/stage/Sleigh.tsx`, the flight
  `src/stage/SantaFlight.tsx`, and the bells are synthesized in `src/hooks/bells.ts`. Sound only plays after that press.

## Where things are

```
public/                    resume PDF, favicon
src/data/                  all text: profile, architecture, projects, skills, experience
src/components/sections/   one file per section
src/components/ui/         navigation, buttons, headings, Stage (loads and pauses the 3D)
src/stage/                 the 3D studio
  materials.tsx            porcelain, glass, satin, metal
  geometry.ts, parts.tsx   ribbons, gates, trays, pipes, beads, printed labels
  Studio.tsx               lighting, floor shadow, product camera
  scenes/                  the twelve sets
src/assets/stills/         a day and night still of each set, shown first and kept as the fallback
src/styles/                colors, type and layout
```

- **Change wording:** edit `src/data`.
- **Replace the resume:** overwrite `public/Karthikeyan_Resume.pdf`.
- **Tune a 3D set:** run `npm run dev` and open `/studio.html?scene=story`. Other names: `nexus`, `about`,
  `data`, `medallion`, `backend`, `flagship`, `erp`, `catalyst`, `core`, `climb`, `align`. Add `&active=2` to select a step, `&p=0.5` to set the
  scroll position, and `&dark` or `&festive` for the themes.

## Controls

The rocket and the car share one bar (`src/components/ui/Controls.tsx`). While either fills the screen, the left and
right arrows spin, steer or turn, Enter launches or races, and M turns sound on or off (`src/hooks/useStageKeys.ts`).
The scrolling keys, Space and Tab are left alone. On touch screens the arrows work as buttons and swiping does the same.

## Performance and access

- Text and a still image paint first. The 3D code is a separate file, fetched afterwards.
- A set starts when it nears the screen, pauses out of view, and is released when far away.
- Phones and tablets use lighter glass, fewer particles and smaller shadows. Resolution drops if frames run slow.
- With reduced motion the sets hold still but answer clicks, Santa stays home, and themes change at once. Without WebGL, without a
  graphics chip, or where live scenes crawl, the stills stay in place (`src/hooks/use3D.ts`).

## Deploy

The build is static and uses relative paths, so it works on any host and in a sub-folder.

- **Vercel or Netlify:** build command `npm run build`, output folder `dist`.
- **GitHub Pages:** publish the contents of `dist`.
- **Your own server:** copy the contents of `dist` to the web root.
