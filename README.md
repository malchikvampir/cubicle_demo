# Rubik's Cube

An interactive 3D Rubik's Cube built with React, Three.js, React Three Fiber, and GSAP.

[Play the GitHub Pages demo](https://malchikvampir.github.io/cubicle_demo/)

## Controls

- Drag to orbit around the cube.
- Scroll to zoom.
- Click a trapezoid along a face edge to turn its corresponding layer by 90 degrees.
- Click **Scramble** to apply 20 random face turns instantly.
- Solve the scrambled cube to see **You won!**

## Run locally

With Node.js 24 and npm installed, run the following commands.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Run `npm run build` to create the production site in `build/`.

## Deployment

GitHub Actions builds and publishes the demo to GitHub Pages on pushes to `main`.
