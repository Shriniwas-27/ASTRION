# ASTRION — Near-Earth Object Hazard Intelligence Platform

This is a shareable copy of the integrated ASTRION project. It includes the React + TypeScript + Vite application, the supplied cinematic landing page and its original 280 ordered animation frames, the research application pages, Stitch reference files, configuration, and API contract notes.

## Run on Windows

1. Install Node.js (LTS).
2. Extract this folder.
3. Open PowerShell in this folder and run:

```powershell
npm ci
npm run dev
```

4. Open the `Local` URL Vite prints (usually http://localhost:5173/).

To create a production build, run `npm run build`. To run the existing tests, run `npm test`.

## Notes

- The landing animation uses the original frame sequence in `public/frames/` and its existing scroll-driven playback. Do not rename/reorder those frames.
- `neo (3).csv` is not included because it was not present in the application folder when this package was assembled. The search interface can load the CSV from the user's machine; the backend and trained model integrations are pending.
- No `node_modules` directory is included. `npm ci` installs exact locked dependencies from `package-lock.json`.
- `.env.example` contains placeholders only; no secrets are included.
