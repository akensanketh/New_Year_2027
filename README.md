# Hello 2027 — Interactive New Year Wish & Game

A lightweight, zero-dependency interactive web app to celebrate **New Year 2027**. Built with pure HTML5 Canvas, CSS3, ES6 modules, and procedural Web Audio API sound effects.

## Features

1. **Sky & Wish (Countdown + Fireworks + Lanterns)**
   - Live countdown to **January 1, 2027 00:00:00** in your local timezone.
   - Click or drag anywhere on the night sky to launch custom fireworks (or press `Space` for a salvo).
   - Release glowing **Wish Lanterns** carrying your name and 2027 wish; click any rising lantern to read it.
   - Share personalized wishes via URL parameters (`?to=Name&wish=Your+Wish`) with one-click copy.
   - Use the **Preview Midnight** button (`🎆`) in the top-right to trigger the 2027 celebration anytime.

2. **Spark Rush 2027 (30-Second Mini-Game)**
   - Catch glowing Wish Stars (+10), Golden Lanterns (+25), Clock Orbs (+3s), and Supernovas (clear sky).
   - Avoid dark red Duds that reset your combo multiplier.
   - Tracks personal best locally in `localStorage`, awards a title tier, and lets you copy your score.

3. **Fortune Card & Time Capsule**
   - Click to flip a 3D golden envelope revealing a 2027 fortune, lucky color, and lucky number.
   - Save 3 personal intentions for 2027 in your browser's `localStorage` and copy them anytime.

## Run Locally

Because the app uses ES modules (`<script type="module">`), open it through a local static server rather than `file://`:

```powershell
# Using Python
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Deploy to GitHub Pages

Push this repository to GitHub, then enable **Settings → Pages → Deploy from a branch (`main`, `/ (root)`)**.
