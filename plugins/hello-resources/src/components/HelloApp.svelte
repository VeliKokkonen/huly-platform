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
</script>

<div class="root">
  <div class="card">
    <div class="title"><Label label={getEmbeddedLabel('Hello World!')} /></div>
    <div class="subtitle">
      <Label label={getEmbeddedLabel('This is a minimal example plugin application view.')} />
    </div>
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
</style>



