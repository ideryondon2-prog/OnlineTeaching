# OnlineTeaching

University course portal built with Node.js, Express, EJS, and SQLite.

## Local development

Use Node.js 20 or later:

```sh
npm ci
npm run dev
```

The local login page provides demo-account quick-login controls. When no `DEMO_PASSWORD` is set outside production, the app uses a local-only development password.

Run the focused checks with `npm test`.

## Render deployment

The `render.yaml` Blueprint requires `DEMO_PASSWORD` as a private environment variable. Set it in Render before creating or deploying the service. The application refuses to start in production if it is missing, and production login pages do not render demo quick-login controls or the password.

Do not commit the secret or put it in `render.yaml`; the blueprint marks it `sync: false` so Render prompts for it. Keep it private and share it only with trusted demo users.

The free Render service uses local SQLite storage without a persistent disk. That is suitable for a temporary demo, but account and course-progress changes may be lost when the service restarts or is redeployed.
