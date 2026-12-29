<a name="codify"></a>

<h1 align="center">
  <img src="docs/codify.svg" width="100%" alt="Codify | React and Node.js in the browser">
</h1>

<p align="center">
  <a href="https://github.com/rushikeshg25/codify/actions/workflows/security-checks.yml"><img src="https://github.com/rushikeshg25/codify/actions/workflows/security-checks.yml/badge.svg?branch=master" alt="Security checks on master"></a>
  <a href="web/package.json"><img src="https://img.shields.io/badge/Next.js-15-18181B" alt="Next.js 15"></a>
  <a href="server/go.mod"><img src="https://img.shields.io/badge/Go-1.27.5-007D9C" alt="Go toolchain 1.27.5"></a>
  <a href="boilerplate/node-boilerplate/Dockerfile"><img src="https://img.shields.io/badge/Node.js-22-397D39" alt="Node.js 22"></a>
</p>

<p align="center">
  <a href="#quickstart"><strong>Quickstart</strong></a> ·
  <a href="codify-demo.mp4">Demo video</a> ·
  <a href="#inside-a-workspace">Workspace</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#local-development">Local development</a> ·
  <a href="#checks">Checks</a>
</p>

**Codify** gives you a browser editor, a terminal and an app preview in one
workspace. Choose React to experiment with a component or Node.js to try an
Express route. Each workspace, called a *codeground*, runs in its own Kubernetes pod.

> [!IMPORTANT]
> Workspace files are temporary. Copy your work out before leaving.
> Deleting a workspace or letting it expire removes its files.

## Quickstart

Try the Node.js starter with Node.js 22 and npm. This runs the same Express
app you see in the preview, without the editor or a cluster.

```sh
git clone https://github.com/rushikeshg25/codify.git
cd codify
(cd boilerplate/node-boilerplate/codeground && npm ci && npm run dev)
```

Open [localhost:8090](http://localhost:8090) to see `Hello World!`.
Change the response in [index.js](boilerplate/node-boilerplate/codeground/index.js).
Stop with Ctrl+C and rerun the last command to see your change.

For the [React starter](boilerplate/react-boilerplate/codeground), run
`npm ci` and `npm run dev` in that directory. Open [localhost:5173](http://localhost:5173)
and change the heading in [App.tsx](boilerplate/react-boilerplate/codeground/src/App.tsx).

## Inside a workspace

With the [full stack running](#local-development), sign up, name a workspace
and select **React** or **Node**. Once it starts, open a file in the tree,
edit it and use the terminal to run commands alongside the preview.

- **Editing.** Codify keeps a draft for each file and sends changes after three
  seconds of inactivity. Unsent drafts resume on reconnect. Reloading the page
  can lose them. The editor receives no confirmation of a successful disk write.
- **Lifetime.** The open editor sends a heartbeat every minute. By default the
  manager checks every five minutes and stops running workspaces after 30 minutes
  without a heartbeat. MySQL retains the workspace record after an idle stop.

## Architecture

| Component | Responsibility |
| --- | --- |
| [Web](web) | Next.js serves the dashboard and connects the Ace editor, terminal and preview to a workspace. |
| [API](server/internal/server/routes.go) | Go and Gin handle accounts, workspace ownership and access tokens. The API writes metadata to MySQL and queues work in RabbitMQ. |
| [Manager](codeground-manager) | A Go worker consumes `codeground-queue`, manages Kubernetes resources and updates workspace status. |
| [Templates](boilerplate) | Each container runs a starter app and a separate editor process for file access and Socket.IO terminal sessions. |

After startup the browser connects directly to two hosts. The manager routes
`app-<id>.codify.localhost` to the preview on port 5173 or 8090 and
`api-<id>.codify.localhost` to the editor process on port 9000. The editor
uses a short-lived token issued by the API for that workspace.

## Local development

Use Go 1.27.5, Bun 1.4.3, Node.js 22, OpenSSL and Docker Compose.
[Compose](docker-compose.yml) starts MySQL and RabbitMQ. The browser editor
also needs the API, web app and a manager connected to a development cluster.

### 1. Prepare local services

For a fresh checkout, create a private `.env` at the repository root.
Replace each `REPLACE_*` value with a separate `openssl rand -hex 32` result.
Keep the file local. If you already have a `.env`, review the values before
adding any missing settings.

```dotenv
PORT=8080
BLUEPRINT_DB_HOST=127.0.0.1
BLUEPRINT_DB_PORT=3306
BLUEPRINT_DB_DATABASE=codify
BLUEPRINT_DB_USERNAME=codify
BLUEPRINT_DB_PASSWORD=REPLACE_DB
BLUEPRINT_DB_ROOT_PASSWORD=REPLACE_ROOT
RABBITMQ_USER=codify
RABBITMQ_PASSWORD=REPLACE_BROKER
RABBITMQ_PORT=5672
RABBITMQ_MANAGEMENT_PORT=15672
RABBITMQ_URL=amqp://codify:${RABBITMQ_PASSWORD}@127.0.0.1:5672/
JWT_SECRET=REPLACE_SESSION
CODEGROUND_TOKEN_SECRET=REPLACE_WORKSPACE
```

Run `docker compose up -d` from the root. Once MySQL and RabbitMQ are ready,
initialize the fresh database. For an existing database, review the migration
notes in [init.sql](server/internal/database/init.sql) first.

```sh
docker compose exec -T mysql_bp sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot' < server/internal/database/init.sql
```

### 2. Start the API and web app

In a new shell at the repository root, export the variables from your own
`.env` and run the API. [localhost:8080/health](http://localhost:8080/health)
reports database health.

```sh
set -a
. ./.env
set +a
unset BLUEPRINT_DB_ROOT_PASSWORD
(cd server && go run ./cmd/api)
```

In a separate shell, run the web app and open [localhost:3000](http://localhost:3000).

```sh
(cd web && bun install --frozen-lockfile && bun run dev)
```

### 3. Enable workspace creation

Use `kubectl` with a dedicated development cluster and namespace. Check your kubeconfig
context before starting the manager. It creates and deletes Deployments, Services,
Secrets, Ingresses and NetworkPolicies in that namespace.

- Configure a default ingress controller that handles WebSocket upgrades and
  routes both workspace hosts. Ensure `*.codify.localhost` resolves to it.
- Make the [configured images](codeground-manager/k8s.go) available to the cluster
  and use a network plugin that enforces NetworkPolicy.
- Keep [browser URLs](web/lib/config.ts) and ingress rules aligned. Changing
  `NEXT_PUBLIC_CODEGROUND_DOMAIN` alone leaves the manager's hostnames unchanged.

In another shell, export the same settings as the API. Set `KUBECONFIG` if
your development cluster uses a different file from `~/.kube/config`.

```sh
set -a
. ./.env
set +a
unset BLUEPRINT_DB_ROOT_PASSWORD JWT_SECRET
export K8S_NAMESPACE=codify
kubectl config current-context
kubectl get namespace "$K8S_NAMESPACE"
```

After verifying the target and creating the namespace if needed, run
`(cd codeground-manager && go run .)`. See the [manager settings](codeground-manager/.env.example)
for idle timeouts and the [API settings](server/.env.example) for token lifetime
and browser origin.

## Checks

Run these from the repository root. The [CI workflow](.github/workflows/security-checks.yml)
also checks dependencies, builds and linting.

```sh
node --test boilerplate/start.test.mjs
(cd web && bun install --frozen-lockfile && bun test)
(
  export JWT_SECRET="$(openssl rand -hex 32)"
  export CODEGROUND_TOKEN_SECRET="$(openssl rand -hex 32)"
  (cd server && go test ./...) && (cd codeground-manager && go test ./...)
)
```

[Editor behavior](web/README.md#preview-and-editor-behavior) · [Original README](README-v1.md) · [Back to top](#codify)
