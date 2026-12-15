# Jason Miller’s interactive portfolio

This is the source of the live site at https://www.jasonpaulmiller.com/.
The older React application at the repository root is retained as a reference.

## Develop and build

Requires Node.js 22 or newer.

```sh
cd room
npm ci
npm test
npm run dev
npm run build
```

`dist/` is the complete static website. `profile.html` is a readable portfolio without the 3D room. Edit `content/portfolio.json` for both portfolio views.

The optimized Blender scene is checked in at `src/assets/room.glb`. It includes the transparent oak and stacked U.S./Mexico flag gallery. The original Blender project is maintained separately in `website_blender`; its unoptimized export exceeds GitHub’s individual-file limit and is intentionally excluded. If exporting a new scene, place it at `public/models/room.glb` and run `npm run prepare:room` before building.

## Publish

GitHub Pages publishes the `gh-pages` branch, with `www.jasonpaulmiller.com` retained in its `CNAME`. Publish the contents of `room/dist/` to that branch, preserving `CNAME` and adding `.nojekyll`. Commit and push normally; do not force-push. The source commit for each release is recorded in `deployment.json` on the published branch.

## The study

The checked-in Blender export stays intact. Development and production builds
derive a smaller study.glb, preserving named nodes and reducing fine geometry
on distant buildings. The first build takes longer. Later builds reuse this
asset unless the source GLB or optimizer changes. Build output includes the
raw file and a gzip version for browsers with native decompression.

At startup Three.js captures six antialiased views at the seated eye position.
Looking around samples the corresponding world-space rays. Scroll varies the
focal length. The computer transition moves the lens axis and focal length
together so that the monitor becomes square to the frame. The desktop starts
appearing during that movement. Changing the eye position or failing to
allocate the view textures falls back to drawing the scene directly.

The six color textures use 37.5 MiB on touch devices and 96–121.5 MiB on
desktop. The room sleeps when settled, hidden or inside the computer.
Window ivy moves only during active frames, with reduced motion respected.
Use a mouse or swipe to look around. Scroll or press + and − to zoom.
Use the arrow keys when the scene is focused, R to reset, Enter to open
the computer, and Escape to return to the previous view. Profile remains
available throughout loading and without WebGL.

## Local verification

Run `npm test`, `npm run build` and `node scripts/check-study.mjs` in
this directory. The last command uses installed Chrome and a temporary
loopback-only Vite preview. It exercises mouse, emulated touch, reduced
motion, interrupted transitions, navigation, the terminal and profile.

The eight-second sweep reports browser animation intervals. These timings
depend on the host GPU and browser. Touch emulation does not measure a phone.
Use the same browser, viewport and hardware for before/after comparisons.
