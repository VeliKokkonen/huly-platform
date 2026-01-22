## Hello Server Pod Tutorial (Backend Roundtrip Example)

This is a **copy/paste** step-by-step tutorial for extending the existing Hello plugin with a minimal **backend HTTP pod** (Docker container) and a frontend button that sends data to the backend and renders the JSON response.

This tutorial is intentionally explicit:
- every file you need to create (with full contents)
- every file you need to edit (with the exact snippet + where it goes)
- why each line exists and how it connects to the platform/runtime

### Files changed by this tutorial (added/modified)

This section is a quick index of every source file you will add/modify while following the tutorial, plus why it exists.

#### Added (new files)

- `docs/HELLO_SERVER_POD_TUTORIAL.md`: this tutorial document

- `services/hello/pod-hello/config/rig.json`: configures the repo rig for this service package
- `services/hello/pod-hello/tsconfig.json`: enables TypeScript build output (`lib/`) + declarations (`types/`)
- `services/hello/pod-hello/package.json`: declares the pod package + scripts (`bundle` and docker helper scripts)
- `services/hello/pod-hello/jest.config.js`: standard test config (consistent with other packages)
- `services/hello/pod-hello/Dockerfile`: defines the container runtime (runs `bundle/bundle.js`)
- `services/hello/pod-hello/src/config.ts`: reads the service port (`PORT`, default `4011`)
- `services/hello/pod-hello/src/index.ts`: Express server implementing:
  - `GET /api/v1/health`
  - `POST /api/v1/echo` (returns `{ id, serverTimestamp, received }`)

#### Modified (existing files)

- `rush.json`: registers the new Rush project `@hcengineering/pod-hello` (so Rush installs/builds it)
- `dev/docker-compose.yaml`: adds a `hello` container that runs the service locally on `4011`
- `dev/prod/webpack.config.js`: adds a dev-server proxy so the browser can call the backend as same-origin (`/hello/...`)
- `plugins/hello-resources/src/components/HelloApp.svelte`: adds a button that POSTs to `/hello/api/v1/echo` and renders the response

#### Auto-generated during setup (expected diffs)

- `common/config/rush/pnpm-lock.yaml`: updated by `node common/scripts/install-run-rush.js update` (do not edit by hand)

### What you’re building

When you click **Send to backend** in the Hello app, the frontend will:

- `POST /hello/api/v1/echo` with body `{ "message": "Hello from frontend" }`

Because of the webpack dev-server proxy, the browser request goes to:
- `http://<dev-server-origin>/hello/api/v1/echo`

…and webpack proxies it to the real backend pod:
- `http://huly.local:4011/api/v1/echo`

The backend responds with JSON:

- `{ id, serverTimestamp, received }`

Example:

```json
{
  "id": "9a0d3c9a-0f5a-4cf2-a82d-6fe8a09a1e7e",
  "serverTimestamp": "2026-01-22T12:34:56.789Z",
  "received": { "message": "Hello from frontend" }
}
```

### Why we use a separate HTTP pod (instead of transactor middleware)

Huly’s transactor/server pipeline is powerful but complex. For a first backend example, a separate HTTP pod is easier to understand:

- **Simple request/response**: plain HTTP + JSON.
- **Standard tooling**: Express middleware, logs, curl, etc.
- **Isolated deployment**: runs as its own container from `dev/docker-compose.yaml`.

### Prereqs and conventions

- You should have completed the frontend Hello plugin tutorial first (so you already have a Hello app in the Workbench).
- Run Rush via the repo-pinned wrapper:

```bash
node common/scripts/install-run-rush.js <command>
```

- Frontend dev server lives in `dev/prod` (run via `rushx dev-server`).
- Backend services are typically run via `dev/docker-compose.yaml` (`sudo docker compose ...`).

### Step 0: Inspect what changes you’re about to make (recommended)

From repo root:

```bash
git status --porcelain
git diff --stat
```

Later, to verify your work matches the official tutorial version, you’ll use:

```bash
git diff -- <path>
```

## Part A — Create the backend pod package

### Step 1: Create `services/hello/pod-hello` (a minimal HTTP service)

Create folder: `services/hello/pod-hello`.

Why: this is a standalone service package in the monorepo (built with Rush like everything else).

#### 1.1 `services/hello/pod-hello/config/rig.json`

Why: tells repo tooling to use the standard rig defaults for this package.

```json
{  
  "$schema": "https://developer.microsoft.com/json-schemas/rig-package/rig.schema.json",
  "rigPackageName": "@hcengineering/platform-rig"
}
```

#### 1.2 `services/hello/pod-hello/tsconfig.json`

Why:
- matches other packages in the repo (`extends` the rig profile)
- ensures TypeScript outputs build artifacts to `lib/` and types to `types/`

```json
{
  "extends": "./node_modules/@hcengineering/platform-rig/profiles/default/tsconfig.json",

  "compilerOptions": {
    "rootDir": "./src",
    "outDir": "./lib",
    "declarationDir": "./types",
    "tsBuildInfoFile": ".build/build.tsbuildinfo"
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "lib", "dist", "types", "bundle"]
}
```

#### 1.3 `services/hello/pod-hello/jest.config.js`

Why: standard Jest config (even if you don’t add tests yet).

```js
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/?(*.)+(spec|test).[jt]s?(x)'],
  roots: ['./src'],
  coverageReporters: ['text-summary', 'html']
}
```

#### 1.4 `services/hello/pod-hello/package.json`

Why:
- defines the package name `@hcengineering/pod-hello` so Rush can build it
- `bundle` produces `bundle/bundle.js` (what the Dockerfile runs)
- includes helper scripts for docker tagging/pushing (not required for local dev)

Create this file with the following full contents:

```json
{
  "name": "@hcengineering/pod-hello",
  "version": "0.7.0",
  "main": "lib/index.js",
  "svelte": "src/index.ts",
  "types": "types/index.d.ts",
  "files": [
    "lib/**/*",
    "types/**/*",
    "tsconfig.json"
  ],
  "author": "Hardcore Engineering Inc.",
  "template": "@hcengineering/node-package",
  "license": "EPL-2.0",
  "scripts": {
    "build": "compile",
    "build:watch": "compile",
    "test": "jest --passWithNoTests --silent",
    "_phase:bundle": "rushx bundle",
    "_phase:docker-build": "rushx docker:build",
    "_phase:docker-staging": "rushx docker:staging",
    "bundle": "node ../../../common/scripts/esbuild.js --entry=src/index.ts --keep-names=true --bundle=true --sourcemap=external",
    "docker:build": "../../../common/scripts/docker_build.sh hardcoreeng/hello",
    "docker:tbuild": "docker build -t hardcoreeng/hello . --platform=linux/amd64 && ../../../common/scripts/docker_tag_push.sh hardcoreeng/hello",
    "docker:abuild": "docker build -t hardcoreeng/hello . --platform=linux/arm64 && ../../../common/scripts/docker_tag_push.sh hardcoreeng/hello",
    "docker:staging": "../../../common/scripts/docker_tag.sh hardcoreeng/hello staging",
    "docker:push": "../../../common/scripts/docker_tag.sh hardcoreeng/hello",
    "run-local": "cross-env ts-node src/index.ts",
    "format": "format src",
    "_phase:build": "compile transpile src",
    "_phase:test": "jest --passWithNoTests --silent",
    "_phase:format": "format src",
    "_phase:validate": "compile validate"
  },
  "devDependencies": {
    "@hcengineering/platform-rig": "workspace:^0.7.19",
    "@tsconfig/node16": "^1.0.4",
    "@types/express": "^4.17.13",
    "@types/node": "^22.18.1",
    "@typescript-eslint/eslint-plugin": "^6.21.0",
    "@typescript-eslint/parser": "^6.21.0",
    "cross-env": "~7.0.3",
    "esbuild": "^0.25.10",
    "eslint": "^8.54.0",
    "eslint-config-standard-with-typescript": "^40.0.0",
    "eslint-plugin-import": "^2.26.0",
    "eslint-plugin-n": "^15.4.0",
    "eslint-plugin-promise": "^6.1.1",
    "jest": "^29.7.0",
    "ts-jest": "^29.7.0",
    "@types/jest": "^29.5.5",
    "prettier": "^3.6.2",
    "ts-node": "^10.9.2",
    "typescript": "^5.9.3"
  },
  "dependencies": {
    "express": "^4.21.2"
  }
}
```

#### 1.5 `services/hello/pod-hello/src/config.ts`

Why these lines exist:
- `PORT` should be configurable in Docker (env var)
- defaulting to `4011` makes local dev predictable

```ts
export interface Config {
  Port: number
}

const parseNumber = (str: string | undefined): number | undefined => (str !== undefined ? Number(str) : undefined)

const config: Config = (() => {
  const params: Partial<Config> = {
    Port: parseNumber(process.env.PORT) ?? 4011
  }

  const missingEnv = (Object.keys(params) as Array<keyof Config>).filter((key) => params[key] === undefined)
  if (missingEnv.length > 0) {
    throw Error(`Missing config for attributes: ${missingEnv.join(', ')}`)
  }

  return params as Config
})()

export default config
```

#### 1.6 `services/hello/pod-hello/src/index.ts`

This is the actual HTTP API.

Why these lines exist:
- `express.json()` parses the JSON body for the echo endpoint
- `crypto.randomUUID()` generates a server-side request id
- `serverTimestamp` demonstrates that response data is computed on the server (not the client)

```ts
import express, { type Request, type Response } from 'express'
import crypto from 'node:crypto'
import config from './config'

const app = express()
app.use(express.json())

app.get('/api/v1/health', (_req: Request, res: Response) => {
  res.json({ ok: true })
})

app.post('/api/v1/echo', (req: Request, res: Response) => {
  const message = typeof req.body?.message === 'string' ? req.body.message : undefined

  res.json({
    id: crypto.randomUUID(),
    serverTimestamp: new Date().toISOString(),
    received: { message }
  })
})

app.listen(config.Port, () => {
  // eslint-disable-next-line no-console
  console.log(`pod-hello listening on :${config.Port}`)
})
```

#### 1.7 `services/hello/pod-hello/Dockerfile`

Why:
- this service is bundled into a single file (`bundle/bundle.js`)
- the runtime image only needs Node + your bundle (fast startup)

```dockerfile
FROM hardcoreeng/base-slim:v20250916
WORKDIR /app

COPY bundle/bundle.js ./
COPY bundle/bundle.js.map ./

CMD [ "dumb-init", "node", "bundle.js" ]
```

## Part B — Wire it into Rush + your local dev runtime

### Step 2: Register the new project in `rush.json`

Why: without this, Rush won’t install/build your new package, and `rush build` won’t know it exists.

Edit `rush.json` and add a project entry for:
- `packageName: "@hcengineering/pod-hello"`
- `projectFolder: "services/hello/pod-hello"`

Then run:

```bash
node common/scripts/install-run-rush.js update
```

### Step 3: Add the service container in `dev/docker-compose.yaml`

Why:
- the backend pod runs in Docker alongside the rest of your backend stack
- it needs a stable hostname/port that your frontend proxy can talk to (`huly.local:4011`)

Edit `dev/docker-compose.yaml` and add a service:

```yaml
  hello:
    # Local dev: use the locally built image tag (avoid pulling from Docker Hub)
    image: hardcoreeng/hello
    extra_hosts:
      - 'huly.local:host-gateway'
    ports:
      - 4011:4011
    environment:
      - PORT=4011
    restart: unless-stopped
```

Note: `image: hardcoreeng/hello` is intentionally **not** a Docker Hub image. You build it locally in a later step.

### Step 4: Add a dev-server proxy for same-origin calls (`/hello/...`)

Why this is needed:
- Your **frontend dev-server** runs on its own origin (host/port).
- The **backend pod** runs on `http://huly.local:4011`.
- Browsers enforce cross-origin rules; a proxy keeps your frontend fetch simple and avoids CORS.

Edit `dev/prod/webpack.config.js` inside the `devProxy` object and add (near the top is fine):

```js
'/hello': {
  target: 'http://huly.local:4011',
  changeOrigin: true,
  pathRewrite: { '^/hello': '' },
  logLevel: 'debug'
},
```

How to read it:
- `'/hello'`: the browser calls paths beginning with `/hello`.
- `target`: where webpack forwards the request.
- `pathRewrite`: removes `/hello` so `/hello/api/v1/echo` becomes `/api/v1/echo` on the pod.

## Part C — Add the frontend roundtrip button

### Step 5: Update the Hello app UI to call the backend

Edit `plugins/hello-resources/src/components/HelloApp.svelte`.

Goal:
- add a **Send to backend** button
- `fetch('/hello/api/v1/echo', { method: 'POST', body: ... })`
- render either an error or the JSON response

Replace the file with the following full contents:

```svelte
<!--
// Copyright © 2026 Hardcore Engineering Inc.
//
// Licensed under the Eclipse Public License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License. You may
// obtain a copy of the License at https://www.eclipse.org/legal/epl-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
//
// See the License for the specific language governing permissions and
// limitations under the License.
-->
<script lang="ts">
  import { Label } from '@hcengineering/ui'
  import { getEmbeddedLabel } from '@hcengineering/platform'

  type EchoResponse = {
    id: string
    serverTimestamp: string
    received: { message?: string }
  }

  let lastResponse: EchoResponse | undefined
  let isLoading = false
  let lastError: string | undefined

  async function sendToBackend (): Promise<void> {
    isLoading = true
    lastError = undefined
    try {
      const res = await fetch('/hello/api/v1/echo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Hello from frontend' })
      })

      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`)
      }

      lastResponse = (await res.json()) as EchoResponse
    } catch (err: any) {
      lastResponse = undefined
      lastError = err?.message ?? String(err)
    } finally {
      isLoading = false
    }
  }
</script>

<div class="root">
  <div class="card">
    <div class="title"><Label label={getEmbeddedLabel('Hello World!')} /></div>
    <div class="subtitle">
      <Label label={getEmbeddedLabel('This is a minimal example plugin application view.')} />
    </div>

    <div class="actions">
      <button class="btn" disabled={isLoading} on:click={sendToBackend}>
        {#if isLoading}
          <Label label={getEmbeddedLabel('Sending…')} />
        {:else}
          <Label label={getEmbeddedLabel('Send to backend')} />
        {/if}
      </button>
    </div>

    {#if lastError}
      <div class="error">
        <Label label={getEmbeddedLabel('Request failed:')} />
        <pre class="pre">{lastError}</pre>
      </div>
    {/if}

    {#if lastResponse}
      <div class="result">
        <Label label={getEmbeddedLabel('Response:')} />
        <pre class="pre">{JSON.stringify(lastResponse, null, 2)}</pre>
      </div>
    {/if}
  </div>
</div>

<style lang="scss">
  .root {
    display: flex;
    height: 100%;
    width: 100%;
    align-items: center;
    justify-content: center;
    background: var(--theme-panel-color);
  }

  .card {
    padding: 2rem 2.25rem;
    border: 1px solid var(--theme-divider-color);
    border-radius: var(--medium-BorderRadius);
    background: var(--theme-bg-color);
    max-width: 40rem;
  }

  .title {
    font-size: 2rem;
    font-weight: 600;
    line-height: 1.1;
    margin-bottom: 0.75rem;
  }

  .subtitle {
    opacity: 0.85;
    line-height: 1.4;
  }

  .actions {
    margin-top: 1.25rem;
  }

  .btn {
    appearance: none;
    border: 1px solid var(--theme-button-border);
    background: var(--theme-button-default);
    color: var(--theme-text-color);
    border-radius: var(--small-BorderRadius);
    padding: 0.6rem 0.9rem;
    cursor: pointer;
  }

  .btn:disabled {
    opacity: 0.6;
    cursor: default;
  }

  .result,
  .error {
    margin-top: 1rem;
  }

  .pre {
    margin-top: 0.5rem;
    padding: 0.75rem;
    background: var(--theme-panel-color);
    border: 1px solid var(--theme-divider-color);
    border-radius: var(--small-BorderRadius);
    overflow: auto;
    max-height: 16rem;
    font-size: 0.85rem;
  }
</style>
```

## Part D — Build, run, and test

### Step 6: Install/update workspace

After adding the Rush project entry (and any package dependencies):

```bash
node common/scripts/install-run-rush.js update
```

### Step 7: Build + bundle the service

From repo root:

```bash
node common/scripts/install-run-rush.js build -t @hcengineering/pod-hello
node common/scripts/install-run-rush.js bundle --to @hcengineering/pod-hello
```

Why both:
- `build` compiles TypeScript/checks types
- `bundle` produces `services/hello/pod-hello/bundle/bundle.js` for the Dockerfile runtime

### Step 8: Build the docker image locally (no Docker Hub needed)

This is the key local-dev trick: **build the image directly**.

Why:
- many dev machines require `sudo` for Docker
- running Node-based Rush commands under `sudo` often fails because `sudo` may not have `node` in `PATH`

```bash
cd /home/user/src/huly/platform/services/hello/pod-hello
sudo docker build -t hardcoreeng/hello .
```

### Step 9: Start/recreate only the hello container

From repo root:

```bash
cd dev
sudo docker compose up -d --no-deps --force-recreate hello
```

Tip: avoid `sudo docker compose up -d` while iterating unless you’re sure you have all other images available locally. Otherwise compose will try to pull missing images (and fail if you don’t have access).

### Step 10: Start the frontend dev server

```bash
cd dev/prod
rushx dev-server
```

### Step 11: Validate (curl + UI)

#### 11.1 Backend health (curl)

```bash
curl -s http://huly.local:4011/api/v1/health
```

Expected:

```json
{"ok":true}
```

#### 11.2 Backend echo (curl)

```bash
curl -s -X POST http://huly.local:4011/api/v1/echo -H 'Content-Type: application/json' -d '{"message":"test"}'
```

#### 11.3 UI roundtrip

Open the **Hello** app and click **Send to backend**. You should see a JSON response containing:
- `id` (generated on the server)
- `serverTimestamp` (server time)
- `received.message` (server-side view of your request)

## Troubleshooting

### “I get 404 /hello/api/v1/echo”

- **Proxy missing**: ensure `dev/prod/webpack.config.js` has the `/hello` entry in `devProxy`.
- **Dev server not restarted**: after editing webpack config, restart `rushx dev-server`.

### “Fetch fails / ERR_CONNECTION_REFUSED”

- Ensure the container is running:

```bash
cd dev
sudo docker compose ps hello
```

- Check hello logs:

```bash
cd dev
sudo docker compose logs --tail=100 hello
```

### “docker build permission denied (docker.sock)”

If you see permission denied for `/var/run/docker.sock`, you need either:
- use `sudo docker ...` (as shown above), or
- add your user to the `docker` group (system/admin choice).

### “sudo: node: command not found”

This is common: `sudo` runs with a restricted `PATH`.

Fix: **don’t run Node/Rush under sudo**; instead:
- run `rush build` + `rush bundle` as your user
- run `sudo docker build ...` for the container image

### “docker compose up -d fails trying to pull other images”

`docker compose up -d` tries to start **everything** in the compose file, which may include images you don’t have locally or can’t pull.

Use the targeted command while developing the hello pod:

```bash
cd dev
sudo docker compose up -d --no-deps --force-recreate hello
```

## Verify your work matches the official tutorial version

From repo root:

```bash
git status --porcelain
git diff -- services/hello/pod-hello
git diff -- dev/docker-compose.yaml
git diff -- dev/prod/webpack.config.js
git diff -- plugins/hello-resources/src/components/HelloApp.svelte
git diff -- rush.json
git diff -- docs/HELLO_SERVER_POD_TUTORIAL.md
```