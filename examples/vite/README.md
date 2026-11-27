# @crossly/vue + Vite

```bash
cd examples/vite
npm install
echo "VITE_CROSSLY_PK=crossly_pk_live_your_key" > .env.local
npx vite
```

`src/main.ts` installs `CrosslyPlugin` with the key. `src/App.vue` renders the catalog, buy buttons for the first
three available listings (from `@loaded`), and the Crossly 50 index.
