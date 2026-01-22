# Huly Platform – Fast Local Dev Setup (Windows Cursor + Remote Linux via SSH)

This guide is optimized for the common setup where:

- Your **code + Docker** run on a **Linux** machine (e.g. Linux Mint).
- You use **Cursor on Windows** via **Remote SSH** to edit.
- You open the UI in a **Windows browser**.

The recommended fastest iteration loop is:

- **Backend**: run via **Docker Compose** (prebuilt images).
- **Frontend**: run via **webpack dev server** (`rushx dev-server`) for hot reload.

---

## Prerequisites (Linux machine)

Install:

- **Node.js v20.11.0** (repo requirement)
- **Docker** + **Docker Compose**
- **Git**
- **Rush** (`@microsoft/rush`)

### Node.js (recommended via nvm)

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
source ~/.bashrc

nvm install 20.11.0
nvm use 20.11.0
```

### Rush

```bash
npm install -g @microsoft/rush
```

### Docker permissions (Linux)

If you see `permission denied ... /var/run/docker.sock`, either:

**Option A (recommended): add your user to the docker group**

```bash
sudo groupadd docker 2>/dev/null || true
sudo usermod -aG docker "$USER"

# Re-login/reboot so group membership applies.
# If you want to avoid logging out:
newgrp docker

docker ps
```

**Option B (quick): use sudo**

```bash
sudo docker ps
```

---

## Repo setup (Linux machine)

From repo root:

### 1) Init submodules

```bash
git submodule init
git submodule update
```

### 2) NPM auth (GitHub Packages)

Some packages are configured for GitHub Packages (and the repo README mentions this).

**Option A (interactive):**

```bash
npm login --registry=https://npm.pkg.github.com
```

**Option B (recommended): PAT in `~/.npmrc`**

Create a GitHub Personal Access Token with at least `read:packages`, then add:

```bash
cat >> ~/.npmrc <<'EOF'
@hcengineering:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=YOUR_GITHUB_TOKEN
EOF
```

### 3) Install + build once

```bash
rush install
rush build
```

---

## Critical hostname routing (Linux + Windows)

The dev environment expects the hostname **`huly.local`**.

You must set it up in **two places**:

### A) Linux: make `huly.local` resolve locally

```bash
sudo sh -c 'printf "\n127.0.0.1 huly.local\n::1 huly.local\n" >> /etc/hosts'
getent hosts huly.local
```

This is needed because the webpack dev server proxies to URLs like `http://huly.local:3000`.

### B) Windows: make `huly.local` resolve to the Linux machine IP

Because the browser is on Windows, it must reach the backend services referenced by the app config:
`ws://huly.local:3332`, `ws://huly.local:3078`, `http://huly.local:4030`, etc.

Edit (as Administrator):

- `C:\Windows\System32\drivers\etc\hosts`

Add a line (replace with your Linux host’s LAN IP):

- `192.168.68.55 huly.local`

---

## Start the backend (Docker, Linux machine)

```bash
cd dev
docker compose up -d
docker compose ps
```

Key ports you’ll typically need reachable from Windows:

- `3000` (account)
- `3332` (transactor WebSocket)
- `3078` (collaborator WebSocket)
- `8087` (front container used by some proxies)
- plus optional services (e.g. `4030`, `4040`, `8096`, `8099`, `4017`, ...)

If Linux has a firewall enabled, allow those inbound from your LAN.

---

## Start the frontend dev server (hot reload, Linux machine)

In a separate terminal:

```bash
cd dev/prod
rush validate
rushx dev-server
```

It will print URLs like:

- `http://localhost:8080/` (Linux local)
- `http://<linux-ip>:8080/` (LAN)

Open the **LAN** URL in your **Windows browser**.

---

## First login + workspace

- Use the login screen → **Sign up** → **Sign up with password**
- Create a workspace when prompted

“Admin” is email-based. In `dev/docker-compose.yaml`, account service sets:

- `ADMIN_EMAILS=admin,${PLATFORM_ADMIN_EMAILS}`

If you need admin-only features, set `PLATFORM_ADMIN_EMAILS` to include your email before bringing up containers.

---

## Testing

### Unit tests (whole repo)

```bash
rush test
```

### Unit tests (single package)

```bash
cd plugins/task
rushx test
```

UI tests are heavier and described in the root `README.md` under “UI tests”.

---

## Troubleshooting

### 1) `permission denied ... /var/run/docker.sock`

Fix Docker permissions (see “Docker permissions” above).

### 2) Webpack proxy errors: `[HPM] ... ENOTFOUND ... huly.local`

Linux can’t resolve `huly.local`.

- Ensure the Linux `/etc/hosts` lines exist (see above)
- Restart `rushx dev-server` after changing hosts (Node may cache DNS)

### 3) Workspace won’t open; WebSocket fails to `ws://huly.local:3332/...`

This almost always means Windows can’t reach the Linux backend:

- Ensure Windows hosts has `huly.local → <linux-ip>`
- Ensure `docker compose ps` shows `transactor` running and port `3332` published
- Ensure Linux firewall allows inbound `3332`

### 4) Signup error: `JSON.parse: unexpected character at line 1 column 1`

Often caused by the proxy failing (backend unreachable), returning HTML/error text instead of JSON.
Fix `huly.local` routing + ensure `account` container is up.

### 5) CORS errors to `http://huly.local:4017/collect`

This is the analytics collector. If it’s down or blocked by firewall you may see warnings.
It’s usually not a blocker for core dev.


