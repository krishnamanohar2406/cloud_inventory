# CloudInventory

CloudInventory is a MERN application for small teams to keep an inventory of
cloud infrastructure. Track resources, owners, status history, and monthly
costs in one place to reduce forgotten infrastructure and surprise bills.

## Features

- Create, view, update, and delete cloud resources.
- Track VMs, databases, storage, containers, and load balancers.
- Filter and search by environment, status, provider, name, owner, or tags.
- Sort and paginate resource lists.
- Record status changes in a resource's status history.
- View dashboard totals, monthly cost breakdowns, status counts, and the five
  most expensive active resources.
- Validate inputs in the React client and Express API.
- Return consistent JSON errors from the API.

## Tech stack

| Area | Technologies |
|---|---|
| Client | React 18, Vite 6, React Router 6, Axios, Recharts |
| API | Node.js, Express 4, Joi, Helmet, CORS, Morgan |
| Database | MongoDB with Mongoose |
| Tests | Jest, Supertest, mongodb-memory-server |

**Runtime requirement:** Node.js 20.19 or newer. The installed Mongoose 9
version requires this minimum.

## Architecture

```mermaid
flowchart LR
  Browser["React pages and components"]
  Hook["Client hooks"]
  Axios["Axios API service<br/>Bearer token"]
  Express["Express app and routes"]
  Middleware["Authentication<br/>Joi validation"]
  Controller["Resource controllers"]
  Model["Mongoose Resource model"]
  Mongo[("MongoDB")]
  Errors["Central error handler"]

  Browser --> Hook --> Axios --> Express
  Express --> Middleware --> Controller --> Model --> Mongo
  Middleware -. errors .-> Errors
  Controller -. errors .-> Errors
  Errors -. JSON error response .-> Axios
```

The Vite client calls the API through `client/src/services/api.js`. Express
routes authenticate requests, validate input, and pass work to controllers.
Controllers use the Mongoose model to read and write MongoDB documents.

## Project structure

```text
cloud_inventory/
├── README.md
├── .gitignore
├── client/
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── styles.css
│       ├── components/
│       ├── hooks/useResources.js
│       ├── pages/
│       └── services/api.js
└── server/
    ├── .env.example
    ├── package.json
    ├── package-lock.json
    ├── CloudInventory.postman_collection.json
    ├── src/
    │   ├── app.js
    │   ├── server.js
    │   ├── config/db.js
    │   ├── constants/resource.constants.js
    │   ├── controllers/resource.controller.js
    │   ├── middleware/
    │   ├── models/Resource.js
    │   ├── routes/
    │   ├── utils/
    │   └── validators/resource.validator.js
    └── tests/
```

## Setup

### Prerequisites

- Node.js 20.19+
- npm
- MongoDB running locally or a MongoDB connection URI

### Configure environment

Copy the example files:

```powershell
Copy-Item .\server\.env.example .\server\.env
Copy-Item .\client\.env.example .\client\.env
```

Set `MONGO_URI` in `server/.env` to your MongoDB connection string. Generate a
random bearer token with:

```powershell
node -e "process.stdout.write(require('crypto').randomBytes(32).toString('hex'))"
```

Set `API_BEARER_TOKEN` in `server/.env` to that value. It must be at least 32
characters. Set `VITE_API_TOKEN` in `client/.env` to the same value.

Set `CORS_ORIGINS` in `server/.env` to the comma-separated, exact origins
allowed to access the API from a browser. The example allows the default Vite
origins `http://localhost:5173` and `http://127.0.0.1:5173`.

The resource API uses a shared bearer token. A token included in a browser
build is visible to users, so this configuration is intended only for private
or trusted deployments. Do not expose this shared-token setup as authentication
for a public application.

### Install dependencies

Run these commands from the project root:

```powershell
Set-Location .\server
npm ci
Set-Location ..\client
npm ci
Set-Location ..
```

## Run locally

Start the API in one terminal:

```powershell
Set-Location .\server
npm run dev
```

Start the Vite client in a second terminal:

```powershell
Set-Location .\client
npm run dev
```

The client is served at `http://localhost:5173`; the API listens on
`http://localhost:5000` by default. `VITE_API_URL` should point to the API base
URL, including the `/api` prefix. For a production API process, use `npm start`
in the `server` directory. Build the client with `npm run build` in `client`.

## API

Resource endpoints require:

```http
Authorization: Bearer <API_BEARER_TOKEN>
```

`GET /api/health` is public. Resource errors use the shape
`{ "success": false, "message": "...", "errors": [] }`; `errors` is included
when validation details are available.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health check (no bearer token required) |
| POST | `/api/resources` | Create a resource |
| GET | `/api/resources` | List, search, filter, sort, and paginate resources |
| GET | `/api/resources/summary` | Dashboard aggregation |
| GET | `/api/resources/:id` | Get a resource and its status history |
| PUT | `/api/resources/:id` | Update resource fields (at least one field required; status is changed via PATCH) |
| PATCH | `/api/resources/:id/status` | Change status and append status history when it changes |
| DELETE | `/api/resources/:id` | Delete a resource (returns `204 No Content`) |

### List query parameters

| Parameter | Description |
|---|---|
| `environment` | `dev`, `staging`, or `production` |
| `status` | `running`, `stopped`, `maintenance`, or `decommissioned` |
| `provider` | `AWS`, `Azure`, `GCP`, or `Other` |
| `search` | Case-insensitive literal search in name, owner, and tags |
| `sort` | Allowlisted field; prefix with `-` for descending order (for example `-monthlyCost`) |
| `page` | One-based page number; defaults to `1` |
| `limit` | Page size; defaults to `10`, maximum `50` |

The list response is `{ "data": [], "page": 1, "limit": 10, "total": 0,
"totalPages": 0 }`.

The summary response contains `totalResources`, `totalMonthlyCost`,
`costByEnvironment`, `costByProvider`, `countByStatus`, and
`top5MostExpensive`. Decommissioned resources are excluded from cost totals and
the top-five cost ranking, but remain included in total and status counts.

### Resource fields

Resources contain `name`, `type`, `environment`, `provider`, `region`, `status`,
`monthlyCost`, `owner`, `tags`, `statusHistory`, and Mongoose timestamps.
Names are unique case-insensitively. Tags are limited to 50 entries, each at
most 50 characters. A newly created resource's initial status is recorded in
its history.

Import `server/CloudInventory.postman_collection.json` into Postman to try the
API. Set the collection's `apiToken` variable to match `API_BEARER_TOKEN`.

## Tests

Run the API test suite from `server`:

```powershell
npm test
```

Run tests in watch mode:

```powershell
npm run test:watch
```

The suite uses Jest, Supertest, and mongodb-memory-server. Build-check the
client from `client` with:

```powershell
npm run build
```

## Known limitations

- Authentication is one shared bearer token, not per-user login, roles, or
  team-level access control.
- The client-side bearer token is public in a browser bundle; this setup is not
  suitable for a public internet deployment.
- Monthly costs are numeric and do not have a configured currency.
- Resources are manually managed; the app does not discover or synchronize
  assets directly from cloud providers.
- Deleting a resource removes its stored status history with it.

## Screenshots

- Dashboard: _Screenshot placeholder._
- Resource list: _Screenshot placeholder._
- Resource detail and history: _Screenshot placeholder._

## AI development experience
