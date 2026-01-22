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



