# Bug Report: JSON Parse Error with auxiliaryWorkers in @cloudflare/vite-plugin

## Summary

When using `@cloudflare/vite-plugin` with `auxiliaryWorkers` that contain framework-based applications (TanStack Start or React Router), the dev server fails to start with a JSON parsing error:

```
SyntaxError: Unexpected token 'E', "Error: Fai"... is not valid JSON
```

## Expected Behavior

When running `pnpm dev` in the proxy directory:

1. Vite should start the proxy worker as the primary worker
2. The Cloudflare plugin should initialize auxiliary workers (backend and backend2)
3. Service bindings should be established between proxy and auxiliary workers
4. All three workers should run in a single dev server session
5. The proxy should be able to forward requests to backend services via service bindings

## Actual Behavior

The dev server fails immediately during startup with:

```
> @repro/proxy@0.0.0 dev /home/cramt/code/vaultpay/repro/proxy
> vite dev

18:32:51 [vite] (repro_backend2) Re-optimizing dependencies because lockfile has changed
18:32:51 [vite] (repro_backend) Re-optimizing dependencies because lockfile has changed
error when starting dev server:
SyntaxError: Unexpected token 'E', "Error: Fai"... is not valid JSON
    at JSON.parse (<anonymous>)
    at parseJSONFromBytes (/home/cramt/code/vaultpay/node_modules/.pnpm/undici@7.14.0/node_modules/undici/lib/web/fetch/body.js:510:15)
    at successSteps (/home/cramt/code/vaultpay/node_modules/.pnpm/undici@7.14.0/node_modules/undici/lib/web/fetch/body.js:471:23)
    at readAllBytes (/home/cramt/code/vaultpay/node_modules/.pnpm/undici@7.14.0/node_modules/undici/lib/web/fetch/body.js:511:9)
    at process.processTicksAndRejections (node:internal/process/task_queues:95:5)
```

## Analysis

### What's Happening

1. **The Cloudflare Vite plugin attempts to start auxiliary workers** by reading their wrangler configs
2. **Something in the auxiliary worker initialization fails** and returns an error message
3. **The error message (starting with "Error: Fai...") is being parsed as JSON** instead of being handled as an error
4. **JSON.parse() fails** because the error message is not valid JSON

### Observations

- ✅ **Proxy works fine without auxiliaryWorkers**: When `auxiliaryWorkers` is commented out, the proxy starts successfully
- ❌ **Fails with TanStack Start auxiliary worker**: Adding `{ configPath: "../backend/wrangler.toml" }` causes the error
- ❌ **Fails with React Router auxiliary worker**: Adding `{ configPath: "../backend2/wrangler.toml" }` causes the error
- ❌ **Fails with either auxiliary worker alone**: The error occurs regardless of which framework is used
- 🔍 **Error message is truncated**: "Error: Fai..." suggests the full error message is "Error: Failed to..." something

### Hypothesis

The Cloudflare Vite plugin is likely:
1. Making an HTTP request to initialize or communicate with the auxiliary worker
2. Expecting a JSON response
3. Receiving an error message instead (starting with "Error: Fai...")
4. Attempting to parse that error message as JSON
5. Failing because it's plain text, not JSON

The error is likely related to:
- Framework entry points (`@tanstack/react-start/server-entry` or `@react-router/cloudflare/server`)
- Worker build process initialization
- Service binding setup
- Workerd/miniflare configuration for framework-based workers

## Steps to Reproduce

1. Clone this repro repository
2. Install dependencies: `pnpm install`
3. Navigate to proxy: `cd repro/proxy`
4. Run dev server: `pnpm dev`
5. Observe the JSON parse error

### Minimal Repro Structure

```
repro/
├── proxy/                   # Primary worker (simple TS worker)
│   ├── src/index.ts        # Basic proxy that forwards via service bindings
│   ├── vite.config.ts      # Cloudflare plugin with auxiliaryWorkers
│   └── wrangler.toml       # Service bindings to backend/backend2
├── backend/                 # Auxiliary worker (TanStack Start)
│   ├── src/routes/         # TanStack Start routes
│   ├── vite.config.ts      # TanStack Start + Cloudflare
│   └── wrangler.toml       # main = "@tanstack/react-start/server-entry"
└── backend2/                # Auxiliary worker (React Router)
    ├── src/routes/         # React Router routes
    ├── vite.config.ts      # React Router + Cloudflare
    └── wrangler.toml       # main = "@react-router/cloudflare/server"
```

## Environment

```
Node.js: v20.19.6
pnpm: 9.0.0
wrangler: 4.56.0
OS: Linux 6.18.1-zen1
```

### Key Dependencies

```json
{
  "@cloudflare/vite-plugin": "^1.19.0",
  "vite": "^7.3.0",
  "wrangler": "^4.56.0"
}
```

**Backend (TanStack Start):**
```json
{
  "@tanstack/react-start": "^1.144.0",
  "@tanstack/react-router": "^1.144.0"
}
```

**Backend2 (React Router):**
```json
{
  "react-router": "^7.1.3",
  "@react-router/cloudflare": "^7.1.3",
  "@react-router/dev": "^7.1.3"
}
```

## Configuration Details

### Proxy vite.config.ts

```typescript
import { defineConfig } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
  plugins: [
    cloudflare({
      viteEnvironment: { name: "ssr" },
      auxiliaryWorkers: [
        { configPath: "../backend/wrangler.toml" },
        { configPath: "../backend2/wrangler.toml" },
      ],
    }),
  ],
});
```

### Backend wrangler.toml (TanStack Start)

```toml
name = "repro-backend"
compatibility_date = "2024-12-01"
compatibility_flags = ["nodejs_compat_v2"]
main = "@tanstack/react-start/server-entry"
```

### Backend2 wrangler.toml (React Router)

```toml
name = "repro-backend2"
compatibility_date = "2024-12-01"
compatibility_flags = ["nodejs_compat_v2"]
main = "@react-router/cloudflare/server"
```

## Workarounds Attempted

1. ❌ Using only one auxiliary worker (TanStack Start OR React Router) - same error
2. ❌ Building auxiliary workers first - same error
3. ❌ Different compatibility dates - same error
4. ✅ Removing auxiliaryWorkers entirely - proxy starts successfully

## Impact

This blocks the ability to:
- Run multiple framework-based workers in a single Vite dev session
- Use service bindings for inter-worker communication during development
- Test microservice architectures locally with framework-based workers
- Develop applications that use the multi-worker architecture pattern

## Related Documentation

- [Cloudflare Vite Plugin - Auxiliary Workers](https://developers.cloudflare.com/workers/development-testing/multi-workers/)
- [@cloudflare/vite-plugin NPM](https://www.npmjs.com/package/@cloudflare/vite-plugin)
- [Wrangler Service Bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/)

## Potential Root Cause

The error stack trace shows:
```
at parseJSONFromBytes (.../undici/lib/web/fetch/body.js:510:15)
at successSteps (.../undici/lib/web/fetch/body.js:471:23)
```

This suggests the Cloudflare Vite plugin is using `fetch()` and calling `.json()` on a response that contains an error message instead of JSON. The plugin needs to:
1. Check if the response is ok before calling `.json()`
2. Handle error responses appropriately
3. Provide better error messages when auxiliary worker initialization fails

## Next Steps for Investigation

1. Enable debug logging in @cloudflare/vite-plugin to see what's being fetched
2. Check if there's a way to see the full error message (currently truncated to "Error: Fai...")
3. Determine what URL/endpoint is being called that returns this error
4. Understand why framework-based workers fail to initialize as auxiliary workers

## Files for GitHub Issue

This repro is fully self-contained. To use it:
1. Share the `repro/` directory contents
2. Reference this `BUG_REPORT.md`
3. Include the exact error output above
4. Mention environment details

## Questions to Ask in Issue

1. Are auxiliary workers supposed to work with framework-based applications (TanStack Start, React Router)?
2. Is there additional configuration needed for framework-based auxiliary workers?
3. What is the error handling strategy for failed auxiliary worker initialization?
4. How can we get the full error message instead of the truncated "Error: Fai..."?
