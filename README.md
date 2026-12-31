# Abdullah Asghar, portfolio

![The first screen: the name in solid 3D letters beside a large paper kite over the Margalla Hills](public/og.jpg)

**Live: https://kite-portfolio-ten.vercel.app/**

A 3D kite-flying portfolio. React, Vite, React Three Fiber, GSAP and Lenis.

    npm install
    npm run dev      # http://localhost:5199
    npm run build    # static site in dist/

- **Words and projects:** `src/content.js`. Screenshots are `public/shots/<id>.webp`, 1280 by 800.
- **Email button:** copy `.env.example` to `.env` and set `VITE_CONTACT_EMAIL`. On Vercel, add the same variable to the project. Until it is set, the main contact button goes to LinkedIn.
- **Time of day and camera path:** `measure()` in `src/scene/store.js`.
- **Skill tags and unrolling scrolls:** `src/scene/Lines.jsx`. Their words come from `TOOLS` and `NOW` in `src/content.js`.
- **Sky, paper and string:** `src/scene/shaders.js`.

Visitors who prefer reduced motion get a calm version. Browsers without WebGL get a flat version with ordinary images.

Credits: SplitText and Magnet are from React Bits (licence in `src/reactbits`). Lalezar, Instrument Sans and Noto Nastaliq Urdu are under the SIL Open Font License.
