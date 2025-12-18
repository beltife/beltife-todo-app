# Beltife To‑Do (React)

This repository now contains a small React application (Vite) converted from the original vanilla app.

Run locally

1. Install dependencies:

```bash
cd "c:/Users/USER/Desktop/Beltife todo app"
npm install
```

2. Start dev server:

```bash
npm run dev
```

Notes about cleanup

- The original vanilla `script.js`, `style.css`, and a copy of the original `index.html` have been moved to `legacy/` so nothing was lost.
- There is also a `todo-react/` folder (created earlier with Create React App) — I left it untouched. If you don't need it, you can remove or archive it.
- The React app entry is `src/main.jsx` and main component is `src/App.jsx`. Styles are in `src/style.css`.

If you'd like, I can:

- Split `App.jsx` into smaller components (Form, List, Item, Modal).
- Add ESLint/Prettier and a few unit tests.
- Remove the `todo-react/` folder or move it into `legacy/`.
