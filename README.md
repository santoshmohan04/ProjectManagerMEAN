# Project Manager

A project and task management application with an Angular single-page client and a TypeScript/Express API backed by MongoDB.

## Repository layout

- `ProjectManager_Client/` — Angular 20 client (standalone components, Angular Material, NgRx Signals).
- `ProjectManagerServer/` — Express 5 API, TypeScript, Mongoose, and Jest tests.

## Requirements

Install a supported Node.js release, npm, and MongoDB. The API defaults to `mongodb://localhost:27017/projectmanager` and port `4300`; override these with `MONGODB_CONNECTION_STRING` and `PORT` in the server environment.

## Run locally

Start MongoDB, then run the API:

```sh
cd ProjectManagerServer
npm install
npm run dev
```

In another terminal, start the client:

```sh
cd ProjectManager_Client
npm install
npm start
```

The client serves at `http://localhost:4200`. Set the API URL in `src/environments/environment.ts` when your API is not at the configured default. Seed data is available through `npm run seed` in the server directory; inspect `src/scripts/seed.ts` before using it against a database with existing data.

## Build and tests

```sh
# API
cd ProjectManagerServer
npm run build
npm test

# Client
cd ProjectManager_Client
npm run build
npm test
```

## Documentation

- [Architecture](ARCHITECTURE.md)
- [API reference](API_DOCUMENTATION.md)
- [Frontend guide](FRONTEND.md)
- [Server setup](ProjectManagerServer/README.md)
- [Client setup](ProjectManager_Client/README.md)

Feature references: [audit](AUDIT_FEATURE.md), [role guard](ROLE_GUARD.md), [authentication store](ProjectManager_Client/AUTH_STORE_DOCUMENTATION.md), and the project, task, and user store guides.
