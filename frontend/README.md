# Future Wallet — Frontend

A **diary-style** web interface for the Future Wallet financial simulation engine.

## Design

- Paper texture background (`Texturelabs_Paper_360L.jpg`)
- Serif typography (Cormorant Garamond, Libre Baskerville)
- Sepia/cream color palette
- Journal-like layout with margins and stamps

## Demo mode

**No backend?** Click **Try Demo** to explore the full UI with realistic mock data. The frontend works without the backend.

## Run

1. Optional: Start the backend (from project root):
   ```bash
   uvicorn backend.api:app --reload
   ```

2. Start the frontend:
   ```bash
   npm install
   npm run dev
   ```

3. Open http://localhost:5173

## Build

```bash
npm run build
```
