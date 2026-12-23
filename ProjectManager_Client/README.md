# Project Manager Client

Angular 20 standalone application for the Project Manager API. It uses Angular Material, NgRx Signals, and RxJS.

## Requirements

Use Node.js and npm. Start the API from `../ProjectManagerServer` first; the client API base URL is configured in `src/environments/environment.ts` and `environment.prod.ts`.

## Commands

```sh
npm install
npm start       # development server at http://localhost:4200
npm run build   # production build in dist/
npm test        # Karma/Jasmine tests
```

Routes and feature areas are defined in `src/app/app.routes.ts`. See the repository [frontend guide](../FRONTEND.md) and [authentication store reference](AUTH_STORE_DOCUMENTATION.md) for more detail.
