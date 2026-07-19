# Flashcard app

A simple Svelte flashcard app. Create cards with text and optional images on both sides, then study them in the browser.

No Python packages required — cards are stored in the browser with `localStorage`.

## Setup

```bash
npm install
```

## Run

```bash
npm run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`).

## Features (v1)

- Manually enter front (question) and back (answer) text
- Optionally attach an image to either side
- Study mode: flip cards, previous / next
- Data stays in the browser (`localStorage`)
