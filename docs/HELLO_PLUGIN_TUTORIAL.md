## Hello Plugin Tutorial (First Huly Extension)

This is a **copy/paste** step-by-step tutorial for building your first Huly Platform plugin. By the end you will have a **Hello** Workbench app that shows **“Hello World!”**, and can be enabled/disabled from **Settings → Configuration**.

This tutorial is intentionally explicit:
- every file you need to create (with full contents)
- every file you need to edit (with the exact snippet + where it goes)
- why each line exists and how it connects to the platform

### Files changed by this tutorial (added/modified)

This section is a quick index of every source file you will add/modify while following the tutorial, plus why it exists.

#### Added (new files)

- `docs/HELLO_PLUGIN_TUTORIAL.md`: this tutorial document

- `plugins/hello/config/rig.json`: configures the repo rig for the `@hcengineering/hello` package
- `plugins/hello/package.json`: declares the `@hcengineering/hello` contract package (scripts + deps)
- `plugins/hello/tsconfig.json`: enables TypeScript build output (`lib/`) + declarations (`types/`)
- `plugins/hello/jest.config.js`: standard test config (kept consistent with other plugin packages)
- `plugins/hello/src/plugin.ts`: defines `helloId` and declares `hello.component.HelloApp`
- `plugins/hello/src/index.ts`: exports `helloId` and default plugin object
- `plugins/hello/types/index.d.ts`: committed type surface for consumers (TS import compatibility)
- `plugins/hello/types/plugin.d.ts`: committed type surface for `helloId` and `helloPlugin`

- `plugins/hello-resources/config/rig.json`: configures the UI rig profile for Svelte/resources packages
- `plugins/hello-resources/package.json`: declares the `@hcengineering/hello-resources` runtime bundle package
- `plugins/hello-resources/tsconfig.json`: enables TS build output + declarations for resources
- `plugins/hello-resources/src/index.ts`: returns the `Resources` map (provides `component.HelloApp`)
- `plugins/hello-resources/src/plugin.ts`: minimal plugin state for the resources bundle (via `mergeIds`)
- `plugins/hello-resources/src/components/HelloApp.svelte`: the actual “Hello World!” UI

- `models/hello/config/rig.json`: configures the model rig profile for the model package
- `models/hello/package.json`: declares `@hcengineering/model-hello` (model deps + scripts)
- `models/hello/tsconfig.json`: enables model TS build output + declarations
- `models/hello/jest.config.js`: standard test config for model packages
- `models/hello/src/plugin.ts`: merges `hello-resources` into the `hello` contract (so `hello.component.*` exists)
- `models/hello/src/index.ts`: creates the `workbench.class.Application` model doc for the Hello app
- `models/hello/types/index.d.ts`: committed type surface for model consumers (TS import compatibility)
- `models/hello/types/plugin.d.ts`: committed type surface for the merged plugin state

#### Modified (existing files)

- `rush.json`: registers the new Rush projects (`@hcengineering/hello`, `@hcengineering/hello-resources`, `@hcengineering/model-hello`)
- `dev/prod/package.json`: adds dependencies so webpack can import/load hello plugins
- `dev/prod/src/platform.ts`: registers `addLocation(helloId, () => import('@hcengineering/hello-resources'))`
- `models/all/package.json`: adds dependency on `@hcengineering/model-hello`
- `models/all/src/index.ts`: imports `helloModel/helloId` and creates a visible `PluginConfiguration` entry (Settings → Configuration)
- `dev/docker-compose.yaml`: bind-mounts `models/all/bundle/model.json` into `transactor_cockroach` for fast dev iteration

#### Auto-generated during setup (expected diffs)

- `common/config/rush/pnpm-lock.yaml`: updated by `node common/scripts/install-run-rush.js update` (do not edit by hand)

### What you’re building (and why it’s 3 packages)

Huly plugins in this repo typically come in **three packages**:

- `plugins/hello` (**contract**): declares `helloId` and which resources exist (e.g. `component.HelloApp`)
- `plugins/hello-resources` (**frontend implementation**): provides the actual Svelte component(s) as a `Resources` export
- `models/hello` (**model**): creates the model docs (e.g. Workbench app) and merges resources into the contract via `mergeIds`

Why 3 packages?
- The contract package is what other code imports (`helloId`, `hello.component.*`).
- The resources package is what the runtime lazy-loads via `addLocation()` (webpack split chunk).
- The model package is what “materializes” UI things like apps, widgets, actions, etc. by creating docs in `core.space.Model`.

### Prereqs and conventions

- Run Rush via the repo-pinned wrapper:

```bash
node common/scripts/install-run-rush.js <command>
```

- Frontend dev server lives in `dev/prod`.
- In dev docker-compose, the backend transactor serves the **model** that drives what apps/configurations exist.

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

## Part A — Create the 3 packages

### Step 1: Create `plugins/hello` (plugin contract)

Create these files:

#### 1.1 `plugins/hello/config/rig.json`

Why: tells tooling to use the repo’s rig package defaults.

```json
{  
  "$schema": "https://developer.microsoft.com/json-schemas/rig-package/rig.schema.json",
  "rigPackageName": "@hcengineering/platform-rig"
}
```

#### 1.2 `plugins/hello/tsconfig.json`

Why: sets `declarationDir` so consumers can import `@hcengineering/hello` with types.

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

#### 1.3 `plugins/hello/package.json`

Why:
- declares workspace package name `@hcengineering/hello`
- standard scripts used by Rush phases (`_phase:build`, `_phase:validate`, etc.)
- depends on `@hcengineering/platform` (plugin primitives) and `@hcengineering/ui` (for `AnyComponent` type)

```json
{
  "name": "@hcengineering/hello",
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
  "license": "EPL-2.0",
  "scripts": {
    "build": "compile",
    "build:watch": "compile",
    "format": "format src",
    "test": "jest --passWithNoTests --silent",
    "_phase:build": "compile transpile src",
    "_phase:test": "jest --passWithNoTests --silent",
    "_phase:format": "format src",
    "_phase:validate": "compile validate"
  },
  "devDependencies": {
    "@hcengineering/platform-rig": "workspace:^0.7.19",
    "@typescript-eslint/eslint-plugin": "^6.21.0",
    "@typescript-eslint/parser": "^6.21.0",
    "eslint-config-standard-with-typescript": "^40.0.0",
    "eslint-plugin-import": "^2.26.0",
    "eslint-plugin-n": "^15.4.0",
    "eslint-plugin-promise": "^6.1.1",
    "eslint": "^8.54.0",
    "prettier": "^3.6.2",
    "typescript": "^5.9.3",
    "jest": "^29.7.0",
    "ts-jest": "^29.1.1",
    "@types/jest": "^29.5.5"
  },
  "dependencies": {
    "@hcengineering/platform": "workspace:^0.7.19",
    "@hcengineering/ui": "workspace:^0.7.0"
  },
  "repository": "https://github.com/hcengineering/platform",
  "publishConfig": {
    "access": "public"
  }
}
```

#### 1.4 `plugins/hello/src/plugin.ts`

Why these lines exist:
- `helloId`: the globally unique plugin id (used for resource addressing + configuration)
- `plugin(helloId, { ... })`: declares *what resources exist* (this is the “contract”)
- `HelloApp`: declared as an `AnyComponent`, implemented later by `hello-resources`

```ts
import type { Plugin } from '@hcengineering/platform'
import { plugin } from '@hcengineering/platform'
import type { AnyComponent } from '@hcengineering/ui/src/types'

/** @public */
export const helloId = 'hello' as Plugin

export const helloPlugin = plugin(helloId, {
  component: {
    HelloApp: '' as AnyComponent
  }
})

export default helloPlugin
```

#### 1.5 `plugins/hello/src/index.ts`

Why: this is the package entrypoint; consumers import from `@hcengineering/hello`.

```ts
import { helloId, helloPlugin } from './plugin'

export { helloId }
export default helloPlugin
```

#### 1.6 `plugins/hello/types/*` (committed types)

Why: in this repo, packages typically ship `types/*.d.ts`. If you don’t have these, downstream TS compilation can fail even if JS builds.

Create:

`plugins/hello/types/index.d.ts`

```ts
import { helloId } from './plugin';
import helloPlugin from './plugin';
export { helloId };
export default helloPlugin;
```

`plugins/hello/types/plugin.d.ts`

```ts
import type { Plugin } from '@hcengineering/platform';
import type { AnyComponent } from '@hcengineering/ui/src/types';
export declare const helloId: Plugin;
export declare const helloPlugin: {
    component: {
        HelloApp: AnyComponent;
    };
};
export default helloPlugin;
```

### Step 2: Create `plugins/hello-resources` (frontend implementation)

This is the **lazy-loaded runtime plugin module**. The platform loads this when it needs actual implementations.

#### 2.1 `plugins/hello-resources/config/rig.json`

Why: `rigProfile: ui` enables the UI toolchain (Svelte, svelte-check, etc.).

```json
{  
  "$schema": "https://developer.microsoft.com/json-schemas/rig-package/rig.schema.json",
  "rigPackageName": "@hcengineering/platform-rig",
  "rigProfile": "ui"
}
```

#### 2.2 `plugins/hello-resources/tsconfig.json`

```json
{
  "extends": "./node_modules/@hcengineering/platform-rig/profiles/ui/tsconfig.json",

  "compilerOptions": {
    "rootDir": "./src",
    "outDir": "./lib",
    "declarationDir": "./types"
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "lib", "dist", "types", "bundle"]
}
```

#### 2.3 `plugins/hello-resources/package.json`

Why:
- depends on `@hcengineering/hello` (contract)
- depends on `svelte` because it exports Svelte components

```json
{
  "name": "@hcengineering/hello-resources",
  "version": "0.7.0",
  "main": "src/index.ts",
  "author": "Hardcore Engineering Inc.",
  "license": "EPL-2.0",
  "scripts": {
    "build": "compile ui",
    "build:docs": "api-extractor run --local",
    "format": "format src",
    "svelte-check": "do-svelte-check",
    "_phase:svelte-check": "do-svelte-check",
    "build:watch": "compile ui",
    "_phase:build": "compile ui",
    "_phase:format": "format src",
    "_phase:validate": "compile validate"
  },
  "devDependencies": {
    "@hcengineering/platform-rig": "workspace:^0.7.19",
    "@types/jest": "^29.5.5",
    "@types/node": "^22.18.1",
    "@typescript-eslint/eslint-plugin": "^6.21.0",
    "@typescript-eslint/parser": "^6.21.0",
    "eslint": "^8.54.0",
    "eslint-config-standard-with-typescript": "^40.0.0",
    "eslint-plugin-import": "^2.26.0",
    "eslint-plugin-n": "^15.4.0",
    "eslint-plugin-promise": "^6.1.1",
    "eslint-plugin-svelte": "^2.35.1",
    "jest": "^29.7.0",
    "prettier": "^3.6.2",
    "prettier-plugin-svelte": "^3.4.0",
    "sass": "^1.80.0",
    "svelte-check": "^3.6.9",
    "svelte-eslint-parser": "^0.33.1",
    "svelte-loader": "^3.2.0",
    "svelte-preprocess": "^5.1.4",
    "ts-jest": "^29.1.1",
    "typescript": "^5.9.3"
  },
  "dependencies": {
    "@hcengineering/platform": "workspace:^0.7.19",
    "@hcengineering/ui": "workspace:^0.7.0",
    "@hcengineering/hello": "workspace:^0.7.0",
    "svelte": "^4.2.20"
  }
}
```

#### 2.4 `plugins/hello-resources/src/index.ts`

Why:
- This is what `addLocation(helloId, ...)` loads.
- It returns the actual `Resources` map with `component.HelloApp`.

```ts
import { type Resources } from '@hcengineering/platform'

import HelloApp from './components/HelloApp.svelte'

export default async (): Promise<Resources> => ({
  component: {
    HelloApp
  }
})
```

#### 2.5 `plugins/hello-resources/src/components/HelloApp.svelte`

Why:
- Real UI implementation of the app view.
- Uses `getEmbeddedLabel()` so we don’t need a translation asset package for the first tutorial.

```svelte
<script lang="ts">
  import { Label } from '@hcengineering/ui'
  import { getEmbeddedLabel } from '@hcengineering/platform'
</script>

<div class="root">
  <div class="card">
    <div class="title"><Label label={getEmbeddedLabel('Hello World!')} /></div>
    <div class="subtitle">
      <Label label={getEmbeddedLabel('This is a minimal example plugin application view.')} />
    </div>
  </div>
</div>
```

Full styling is in the official repo version (`plugins/hello-resources/src/components/HelloApp.svelte`).

#### 2.6 `plugins/hello-resources/src/plugin.ts`

Why:
- Provides a minimal plugin “state object” for resources packages.
- `mergeIds(helloId, hello, {})` keeps plugin id namespace consistent.

```ts
import { mergeIds } from '@hcengineering/platform'
import hello, { helloId } from '@hcengineering/hello'

export default mergeIds(helloId, hello, {})
```

### Step 3: Create `models/hello` (model docs + merge glue)

This is what makes the app appear in the Workbench and makes it controllable via plugin configuration.

#### 3.1 `models/hello/config/rig.json`

```json
{  
  "$schema": "https://developer.microsoft.com/json-schemas/rig-package/rig.schema.json",
  "rigPackageName": "@hcengineering/platform-rig",
  "rigProfile": "model"
}
```

#### 3.2 `models/hello/package.json`

Key dependencies:
- `@hcengineering/model-*` packages for `Builder` and model classes
- `@hcengineering/hello` + `@hcengineering/hello-resources` so we can merge and reference the component

```json
{
  "name": "@hcengineering/model-hello",
  "version": "0.7.0",
  "main": "lib/index.js",
  "svelte": "src/index.ts",
  "types": "types/index.d.ts",
  "author": "Hardcore Engineering Inc.",
  "template": "@hcengineering/model-package",
  "license": "EPL-2.0",
  "scripts": {
    "build": "compile",
    "build:watch": "compile",
    "format": "format src",
    "_phase:build": "compile transpile src",
    "_phase:format": "format src",
    "_phase:validate": "compile validate",
    "_phase:test": "jest --passWithNoTests --silent --forceExit",
    "test": "jest --passWithNoTests --silent --forceExit"
  },
  "devDependencies": {
    "@hcengineering/platform-rig": "workspace:^0.7.19",
    "@typescript-eslint/eslint-plugin": "^6.21.0",
    "eslint-plugin-import": "^2.26.0",
    "eslint-plugin-promise": "^6.1.1",
    "eslint-plugin-n": "^15.4.0",
    "eslint": "^8.54.0",
    "@typescript-eslint/parser": "^6.21.0",
    "eslint-config-standard-with-typescript": "^40.0.0",
    "prettier": "^3.6.2",
    "typescript": "^5.9.3",
    "@types/node": "^22.18.1",
    "jest": "^29.7.0",
    "@types/jest": "^29.5.5",
    "ts-jest": "^29.1.1"
  },
  "dependencies": {
    "@hcengineering/core": "workspace:^0.7.24",
    "@hcengineering/model": "workspace:^0.7.17",
    "@hcengineering/model-core": "workspace:^0.7.0",
    "@hcengineering/model-workbench": "workspace:^0.7.0",
    "@hcengineering/platform": "workspace:^0.7.19",
    "@hcengineering/ui": "workspace:^0.7.0",
    "@hcengineering/view": "workspace:^0.7.0",
    "@hcengineering/hello": "workspace:^0.7.0",
    "@hcengineering/hello-resources": "workspace:^0.7.0"
  }
}
```

#### 3.3 `models/hello/src/plugin.ts`

Why: `mergeIds` is what makes `hello.component.HelloApp` usable in model code.

```ts
import { mergeIds } from '@hcengineering/platform'
import { helloId } from '@hcengineering/hello'
import hello from '@hcengineering/hello-resources/src/plugin'

export default mergeIds(helloId, hello, {})
```

#### 3.4 `models/hello/src/index.ts`

Why these lines exist:
- `createModel(builder)`: model entrypoint used by `models/all`
- `builder.createDoc(workbench.class.Application, ...)`: this is the *actual* Workbench app creation
- `component: hello.component.HelloApp`: connects the model doc to your Svelte component

```ts
import { type Builder } from '@hcengineering/model'
import core from '@hcengineering/model-core'
import workbench from '@hcengineering/model-workbench'
import view from '@hcengineering/view'
import { getEmbeddedLabel } from '@hcengineering/platform'

import hello from './plugin'

export { helloId } from '@hcengineering/hello'
export { hello as default }

export function createModel (builder: Builder): void {
  builder.createDoc(workbench.class.Application, core.space.Model, {
    label: getEmbeddedLabel('Hello'),
    icon: view.icon.List,
    alias: 'hello',
    hidden: false,
    component: hello.component.HelloApp
  })
}
```

#### 3.5 `models/hello/types/*` (committed types)

Create:

`models/hello/types/index.d.ts`

```ts
import { type Builder } from '@hcengineering/model';
import hello from './plugin';
export { helloId } from '@hcengineering/hello';
export { hello as default };
export declare function createModel(builder: Builder): void;
```

`models/hello/types/plugin.d.ts`

```ts
import type { AnyComponent } from '@hcengineering/ui/src/types';
declare const _default: {
    component: {
        HelloApp: AnyComponent;
    };
};
export default _default;
```

## Part B — Wire it into the platform

### Step 4: Register the projects in `rush.json`

Add these entries (near other plugin/model projects) so Rush knows these packages exist:

```json
{
  "packageName": "@hcengineering/hello",
  "projectFolder": "plugins/hello",
  "shouldPublish": false
},
{
  "packageName": "@hcengineering/hello-resources",
  "projectFolder": "plugins/hello-resources",
  "shouldPublish": false
},
{
  "packageName": "@hcengineering/model-hello",
  "projectFolder": "models/hello",
  "shouldPublish": false
}
```

Why: without this, Rush won’t install/build your new packages, and `workspace:^...` dependencies won’t resolve.

### Step 5: Add dependencies so things compile

#### 5.1 `models/all/package.json`

Add:

```json
"@hcengineering/model-hello": "workspace:^0.7.0",
```

Why: `models/all/src/index.ts` imports `@hcengineering/model-hello`.

#### 5.2 `dev/prod/package.json`

Add:

```json
"@hcengineering/hello": "workspace:^0.7.0",
"@hcengineering/hello-resources": "workspace:^0.7.0",
```

Why:
- `dev/prod/src/platform.ts` imports `helloId` from `@hcengineering/hello`
- it lazy-loads `@hcengineering/hello-resources`

### Step 6: Wire the plugin into the frontend loader (`addLocation`)

Edit `dev/prod/src/platform.ts`:

1) Add the import:

```ts
import { helloId } from '@hcengineering/hello'
```

2) Register its resources location (near other `addLocation(...)` calls):

```ts
addLocation(helloId, async () => await import(/* webpackChunkName: "hello" */ '@hcengineering/hello-resources'))
```

Why:
- The platform only loads plugin resources if a location is registered.
- `addLocation` tells the runtime how to lazy-load your plugin’s `Resources`.
- Without it, attempting to resolve `hello.component.HelloApp` at runtime will fail.

### Step 7: Make it show up in Settings → Configuration (“Customize” toggle)

Edit `models/all/src/index.ts`:

1) Add the import:

```ts
import { helloId, createModel as helloModel } from '@hcengineering/model-hello'
```

2) Ensure you import `getEmbeddedLabel` from `@hcengineering/platform`:

```ts
import { getEmbeddedLabel, type Plugin } from '@hcengineering/platform'
```

3) Add a builder entry:

```ts
[
  helloModel,
  helloId,
  {
    label: getEmbeddedLabel('Hello World Plugin'),
    description: getEmbeddedLabel('Example plugin that adds a Hello World application view.'),
    enabled: true,
    beta: true,
    classFilter: defaultFilter
  }
],
```

Why this works:
- `models/all` runs all model builders and records which transactions they emitted.
- Then it creates one `core.class.PluginConfiguration` doc per plugin.
- That configuration is what **Settings → Configuration** displays and toggles.

Here’s the core loop that creates `PluginConfiguration` docs in `models/all/src/index.ts`:

```ts
for (const [b, id, config] of builders) {
  const txes: Tx[] = []
  builder.onTx = (tx) => {
    txes.push(tx)
  }
  b(builder)
  builder.createDoc(
    core.class.PluginConfiguration,
    core.space.Model,
    {
      pluginId: id,
      transactions: txes.map((it) => it._id),
      ...config,
      label: config?.label ?? setting.string.Configure,
      hidden: config !== undefined ? config.hidden : true,
      enabled: (config?.enabled ?? true) && !(config?.hidden ?? false),
      beta: config?.beta ?? false
    },
    ('plugin-configuration-' + id) as Ref<PluginConfiguration>
  )
  builder.onTx = undefined
}
```

## Part C — Build, run, and test

### Step 8: Install/update workspace

After adding Rush projects and package.json deps:

```bash
node common/scripts/install-run-rush.js update
```

### Step 9: Build (targeted)

Fast build loop:

```bash
node common/scripts/install-run-rush.js build -t @hcengineering/hello -t @hcengineering/hello-resources -t @hcengineering/model-hello -t @hcengineering/model-all -t @hcengineering/prod
```

### Step 10: Make the backend serve the new model

This is the part most new developers miss:

- The **Hello app** and the **Configuration card** are created by **model transactions**.
- The UI gets the model from the backend transactor.
- If the transactor is still using an old model baked into its image, you won’t see your plugin even if the frontend builds.

#### Preferred dev workflow: bind-mount the model into transactor

Edit `dev/docker-compose.yaml` under `transactor_cockroach` volumes:

```yaml
- ../models/all/bundle/model.json:/usr/src/app/model.json:ro
```

Then regenerate the model and restart only the transactor:

```bash
node common/scripts/install-run-rush.js bundle --to @hcengineering/model-all
cd dev
sudo docker compose up -d --no-deps --force-recreate transactor_cockroach
```

### Step 11: Run the frontend

```bash
cd dev/prod
rushx dev-server
```

If it was already running, restart it so it picks up new deps/chunks.

### Step 12: Manual test checklist

- **Hello app appears** in the left Workbench app bar.
- Clicking it shows **Hello World!**
- **Settings → Configuration** shows **Hello World Plugin**:
  - Disable → page reload → Hello app disappears
  - Enable → page reload → Hello app returns

## Troubleshooting

### “I don’t see Hello app / Configuration entry”

You almost certainly updated the frontend but your transactor is serving an old model. Do:

```bash
node common/scripts/install-run-rush.js bundle --to @hcengineering/model-all
cd dev
sudo docker compose up -d --no-deps --force-recreate transactor_cockroach
```

### “docker:build permission denied (docker.sock)”

If you try to build docker images with Rush scripts, you may need `sudo` access to Docker.
For plugin iteration, prefer the bind-mount model approach (no image rebuild).

## Verify your work matches the official tutorial version

Use these commands from repo root:

```bash
git status --porcelain
git diff -- plugins/hello plugins/hello-resources models/hello
git diff -- dev/prod/src/platform.ts dev/prod/package.json
git diff -- models/all/src/index.ts models/all/package.json
git diff -- dev/docker-compose.yaml
git diff -- rush.json
```

Notes:
- `common/config/rush/pnpm-lock.yaml` will change after `rush update` — that’s expected.
- `dev/.env` is developer-local; it may differ per machine and isn’t required for the Hello plugin itself.

