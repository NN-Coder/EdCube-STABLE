# EdCube Wisp Server

Lightweight standalone Wisp WebSocket-to-TCP tunnel server using `@mercuryworkshop/wisp-js/server`.

## 1. Test Locally

```bash
cd wisp-server
npm install
npm start
```

The server listens on `ws://localhost:4000/` (and exposes `GET /health`).
In EdCube (`npm run dev`), `/proxy` defaults to `ws://localhost:4000/`.

## 2. Deploy to Production (Fly.io / Railway / Render / VPS)

Because Cloudflare Workers isolates cannot open arbitrary raw outbound TCP sockets, host `wisp-server/` on any Node/Docker host:

### Option A: Railway / Render (Easiest)
1. Create a new service from this repo and set **Root Directory** to `wisp-server`.
2. Let it build from `Dockerfile` (or run `npm install && npm start`).
3. Copy your generated `https://<your-app>.up.railway.app` domain and convert it to `wss://<your-app>.up.railway.app/`.

### Option B: Fly.io
1. `cd wisp-server && fly launch --no-deploy`
2. Ensure `internal_port = 4000` in `fly.toml`, then run `fly deploy`.
3. Your Wisp URL is `wss://<your-fly-app>.fly.dev/`.

### Option C: VPS + Docker + Cloudflare DNS
1. Build and run on your VPS:
   ```bash
   docker build -t edcube-wisp .
   docker run -d --name edcube-wisp -p 4000:4000 --restart unless-stopped edcube-wisp
   ```
2. Put Caddy or Nginx in front of port `4000` for TLS (or proxy via Cloudflare with **WebSockets** enabled in Network settings) on a subdomain like `wisp.yourdomain.com`.

## 3. Connect EdCube to Your Wisp Server

Update `NEXT_PUBLIC_WISP_URL` in `wrangler.jsonc` (or `.env.local` for local testing):

```jsonc
"NEXT_PUBLIC_WISP_URL": "wss://wisp.yourdomain.com/"
```

Then redeploy EdCube (`npm run deploy`). You can also override the Wisp URL at runtime inside the **Proxy Settings** modal on `/proxy`.
