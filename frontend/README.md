# Future Wallet Frontend

This directory is reserved for the **frontend** application of the Future Wallet project.

Recommended stack:
- React + TypeScript
- Vite (or Next.js) as the build tool
- A charting library (e.g. Recharts, ECharts, or Plotly) for time-series visuals

## Suggested bootstrap (manual step)

From the repository root, you can create a React + Vite app into this folder with:

```bash
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install
```

Then configure the app to talk to the FastAPI backend running on `http://localhost:8000`.

