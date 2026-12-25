# PulseLink

A portal for finding blood donors in emergency situations, built with React, Vite, Express, and MongoDB-ready Mongoose models.

## Run the website and API together

```bash
npm install
npm run dev:full
```

This starts the Vite website at `http://localhost:5173` and the API at `http://localhost:5000`.
The website loads and registers donors through the API.

For a production run, use `npm start`. It builds the website and serves both the site and API at `http://localhost:5000`.

Set `MONGO_URI` in the project-root `.env` file to connect MongoDB:

```env
MONGO_URI=mongodb://127.0.0.1:27017/pulselink
PORT=5000
```

If `MONGO_URI` is not set, donor data is kept in memory for the current server run.

Available API routes:

- `GET /api/donors?blood=O%2B&area=Koramangala`
- `POST /api/donors`
- `POST /api/alerts`
- `GET /api/health`
