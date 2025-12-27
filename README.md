# Minimal Reproduction for @cloudflare/vite-plugin Bug

⚠️ **This repro demonstrates a bug with auxiliaryWorkers in @cloudflare/vite-plugin**

See **[BUG_REPORT.md](./BUG_REPORT.md)** for detailed analysis and GitHub issue template.

## Quick Summary

This is a minimal reproduction that demonstrates a JSON parsing error when using `@cloudflare/vite-plugin` with `auxiliaryWorkers` containing framework-based applications.

**The Bug:** Running `pnpm dev` in the proxy directory fails with:
```
SyntaxError: Unexpected token 'E', "Error: Fai"... is not valid JSON
```

**Setup includes:**
- **proxy**: Simple reverse proxy worker that routes to backends via service bindings
- **backend**: TanStack Start demo app running on Cloudflare Workers
- **backend2**: React Router (v7 framework mode) demo app running on Cloudflare Workers

## Structure

```
repro/
├── proxy/          # Reverse proxy worker (primary)
│   ├── src/
│   │   └── index.ts       # Proxy worker code
│   ├── vite.config.ts     # Vite config with auxiliary workers
│   ├── wrangler.toml      # Service bindings to backends
│   └── package.json
├── backend/        # TanStack Start app (auxiliary)
│   ├── src/
│   │   ├── app.tsx        # Root component
│   │   └── routes/
│   │       └── index.tsx  # Home route
│   ├── vite.config.ts     # TanStack Start + Cloudflare
│   ├── wrangler.toml      # Backend worker config
│   └── package.json
└── backend2/       # React Router app (auxiliary)
    ├── src/
    │   ├── root.tsx       # Root component
    │   ├── routes.ts      # Route config
    │   └── routes/
    │       └── home.tsx   # Home route
    ├── vite.config.ts     # React Router + Cloudflare
    ├── wrangler.toml      # Backend2 worker config
    └── package.json
```

## Running

```bash
# From the proxy directory (runs proxy + both backends)
cd repro/proxy
pnpm dev

# Access at http://localhost:5173
```

## Routing

The proxy routes based on path:
- `/backend2/*` → backend2 (React Router framework)
- Everything else → backend (TanStack Start)

## Reproducing the Bug

```bash
# This will FAIL with JSON parse error
cd repro/proxy
pnpm dev
```

**Expected:** All three workers start in a single Vite dev session
**Actual:** Error immediately: `SyntaxError: Unexpected token 'E', "Error: Fai"... is not valid JSON`

## Verifying the Proxy Works Alone

To confirm the proxy itself works fine:

1. Edit `repro/proxy/vite.config.ts`
2. Comment out the `auxiliaryWorkers` array
3. Run `pnpm dev` - it will start successfully
4. The proxy worker runs but has no backends to forward to

## For GitHub Issue

See **[BUG_REPORT.md](./BUG_REPORT.md)** for:
- Detailed analysis of what's happening
- Complete environment information
- Configuration details
- Investigation notes
- Questions to ask Cloudflare team
