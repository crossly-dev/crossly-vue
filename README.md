<p align="center">
  <a href="https://crossly.net"><img src="https://crossly.net/logo.png" alt="Crossly" height="64"></a>
</p>
<h1 align="center">@crossly/vue</h1>
<p align="center">Vue 3 components for the Crossly embeddable storefront: catalog, buy button and Vault Markets widgets for your reselling inventory.</p>
<p align="center">
  <a href="https://crossly.net"><img src="https://raw.githubusercontent.com/crossly-dev/.github/main/badges/official-sdk.svg" alt="Official Crossly SDK" height="28"></a><br>
  <a href="https://www.npmjs.com/package/@crossly/vue"><img src="https://img.shields.io/npm/v/@crossly/vue" alt="npm"></a>
  <a href="https://www.npmjs.com/package/@crossly/vue"><img src="https://img.shields.io/npm/dm/@crossly/vue" alt="npm downloads"></a>
  <a href="https://github.com/crossly-dev/crossly-vue/actions/workflows/ci.yml"><img src="https://github.com/crossly-dev/crossly-vue/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/crossly-dev/crossly-vue#compatibility"><img src="https://img.shields.io/badge/vue-3.3%2B-42b883" alt="Vue 3"></a>
  <a href="https://github.com/crossly-dev/crossly-vue/blob/main/LICENSE"><img src="https://img.shields.io/github/license/crossly-dev/crossly-vue" alt="License"></a>
</p>
<p align="center">
  <a href="https://crossly.net/docs">Docs</a> ·
  <a href="https://crossly.net/docs/ref-embeds">Guide</a> ·
  <a href="https://crossly.net/register">Free account</a> ·
  <a href="https://github.com/crossly-dev">All Crossly repos</a>
</p>

## Quick start

### Install

```bash
npm install @crossly/vue
# pnpm add @crossly/vue · yarn add @crossly/vue · bun add @crossly/vue
```

`vue` (3.3+) is a peer dependency. `@crossly/embed` is installed with this package (see
[Why `@crossly/embed` is a dependency](#why-crosslyembed-is-a-dependency)).

### Use it

Mint a publishable key in **Crossly → Settings → API & developers → Embed keys**.

```ts
// main.ts
import { createApp } from 'vue';
import { CrosslyPlugin } from '@crossly/vue';
import App from './App.vue';

createApp(App)
  .use(CrosslyPlugin, { pk: import.meta.env.VITE_CROSSLY_PK }) // provides the key, registers the components
  .mount('#app');
```

```vue
<!-- App.vue -->
<script setup lang="ts">
import type { CatalogLoadedDetail } from '@crossly/vue';

function onLoaded({ listings }: CatalogLoadedDetail) {
  console.log(`${listings.length} listings`);
}
</script>

<template>
  <CrosslyCatalog :limit="24" @loaded="onLoaded" @error="({ message }) => console.warn(message)">
    <template #fallback><p>Loading the shop…</p></template>
  </CrosslyCatalog>

  <CrosslyBuyButton listing="lst_123" label="Buy now" />
</template>
```

You can also skip the plugin and import the components where you use them:
`import { CrosslyCatalog } from '@crossly/vue'`, then pass `pk` as a prop or call `provideCrossly({ pk })` in a
parent's `setup`.

A full Vite app is in [`examples/vite`](https://github.com/crossly-dev/crossly-vue/tree/main/examples/vite).

## Overview

Vue 3 components for the [Crossly](https://crossly.net) embeddable storefront. Put your Crossly listings, a buy
button and Vault Markets price widgets on your own Vue site, with typed props and typed emits.

They wrap the custom elements from [`@crossly/embed`](https://github.com/crossly-dev/crossly-embed)
(`<crossly-catalog>`, `<crossly-buy-button>`, `<crossly-index>`, `<crossly-mark>`). Every prop, event and
default below comes from that package's source.

- **SSR-safe.** Nothing touches `window` at import. The elements are registered in `onMounted`.
- **One request per mount.** Attributes are on the element before it's inserted, so it doesn't fetch twice.
- **No payments on your page.** The buy button sends the buyer to a Crossly-hosted checkout.
- **Public key only.** Uses a publishable key (`crossly_pk_live_…`). It is built to sit in page source.

> Using Nuxt? [`@crossly/nuxt`](https://github.com/crossly-dev/crossly-nuxt) registers these components and reads
> the key from runtime config.

## Do I need `compilerOptions.isCustomElement`?

**Not for these components.** They create the `crossly-*` elements with render functions, which the template
compiler never sees.

You need it only if you also write the raw elements in your own templates (`<crossly-catalog pk="…">`). Then tell
Vue they aren't components:

```ts
// vite.config.ts
import vue from '@vitejs/plugin-vue';

export default {
  plugins: [
    vue({ template: { compilerOptions: { isCustomElement: (tag) => tag.startsWith('crossly-') } } }),
  ],
};
```

(In Nuxt the module sets this for you.)

## Components

Every component accepts:

| prop / slot / event | type | |
|---|---|---|
| `pk` | `string` | Your publishable key. **Required** here, through `CrosslyPlugin`, or through `provideCrossly`. The prop wins. Without it the element shows "Missing `pk`". |
| `api` | `string` | Overrides the API base (default `https://crossly.net/api`). For testing. |
| `#fallback` slot | | Rendered on the server and until the elements are registered. Use it for a skeleton. |
| `@error` | `(detail: { message: string }, event: CustomEvent) => void` | `crossly:error`: the API rejected the request, or the embed script failed to load. |
| `class`, `style`, other attrs | | Forwarded to the custom element. |

Every emit passes the event's `detail` first and the raw `CustomEvent` second.

### `<CrosslyCatalog>` (`<crossly-catalog>`)

Your active listings as a responsive grid. Sold items show "Sold" in place of a price.

| prop / event | type | default | |
|---|---|---|---|
| `limit` | `number \| string` | `12` | How many to show, 1–48. |
| `q` | `string` | | Free-text filter over title and brand. See [Known limitations](#known-limitations). |
| `@loaded` | `(detail: { listings: EmbedListing[] }, event) => void` | | `crossly:loaded`: the listings that were rendered. Not emitted for an empty catalog (the element shows "Nothing listed right now."). |

`EmbedListing` is `{ id, title, description, priceCents, imageUrl, brand, size, condition, available }`. Money is
always integer cents.

### `<CrosslyBuyButton>` (`<crossly-buy-button>`)

Starts a checkout. It POSTs `{ items: [{ listingId, quantity }], returnUrl: location.href }` and sends the buyer to
the returned Crossly-hosted URL.

| prop / event | type | default | |
|---|---|---|---|
| `listing` | `string` | | **Required.** The listing id. The button is disabled without it. |
| `quantity` | `number \| string` | `1` | Units (the API accepts 1–10). |
| `label` | `string` | `"Buy now"` | Button text. Shows "Starting checkout…" while the request runs. |
| `target` | `'_self' \| '_blank' \| string` | `'_self'` | `_self` navigates this tab. Any other value goes to `window.open(url, target, 'noopener,noreferrer')`. |
| `@checkout` | `(detail: { checkoutUrl: string }, event) => void` | | `crossly:checkout`: the checkout URL was issued, just before navigation. |

### `<CrosslyPriceIndex>` (`<crossly-index>`)

A Crossly Vault Markets index level, its move, a sparkline, and what it rests on (quality letter, n markets,
as-of date). Shows **Insufficient data** when the data is too thin.

| prop / event | type | default | |
|---|---|---|---|
| `slug` | `string` | | **Required.** The index slug, e.g. `crossly-50`. |
| `range` | `'1m' \| '3m' \| '6m' \| '1y' \| '5y'` | `'1y'` | Sparkline history. |
| `@loaded` | `(detail: { index: EmbedIndexWidget }, event) => void` | | `crossly:loaded`. |

### `<CrosslyPriceMark>` (`<crossly-mark>`)

One vault market's mark, with its quality letter, trades in the last 30 days and as-of date. Shows **No market
yet** when there isn't one.

| prop / event | type | default | |
|---|---|---|---|
| `book-key` / `bookKey` | `string` | | **Required.** The market's book key, `<variantId>:<condition>:<grade>`. This becomes the element's `key` attribute (Vue reserves `key`). |
| `range` | `'1m' \| '3m' \| '6m' \| '1y' \| '5y'` | `'1y'` | Sparkline history. |
| `@loaded` | `(detail: { mark: EmbedMarkWidget }, event) => void` | | `crossly:loaded`. |

### Plugin and composables

| export | |
|---|---|
| `CrosslyPlugin` | `app.use(CrosslyPlugin, { pk?, api?, components? })`. Provides the defaults. Registers the four components globally unless `components: false`. Typed through `GlobalComponents`. |
| `provideCrossly(config)` | Provides `{ pk, api }` to a subtree. Pass a `reactive()` object to change it at runtime. |
| `useCrosslyConfig()` | The nearest provided config. |
| `CROSSLY_CONFIG` | The `InjectionKey`. |
| `loadCrosslyElements()` | Registers the four elements. Browser only (rejects on a server). Shared and idempotent. |
| `isCrosslyDefined()` | `true` once all four tags are registered, by this package or by the hosted `embed.js`. |
| types | `EmbedListing`, `EmbedIndexWidget`, `EmbedMarkWidget`, `CrosslyRange`, `CatalogLoadedDetail`, `CheckoutDetail`, `IndexLoadedDetail`, `MarkLoadedDetail`, `ErrorDetail`, `CrosslyEventMap`, `CrosslyConfig`. |

## Theming

The elements use Shadow DOM, so your CSS can't break their layout. They expose CSS custom properties and `::part`s.
Set the variables **on the element** (by tag, `class`, or `style`), not on a parent: each element declares its own
defaults on `:host`, and those override inherited values.

```css
crossly-catalog,
crossly-buy-button {
  --crossly-accent: #ff5a5f;
  --crossly-radius: 2px;
  --crossly-min-col: 260px;
  --crossly-card-bg: #fafafa;
}
crossly-catalog::part(card)  { box-shadow: 0 2px 8px rgb(0 0 0 / 0.08); }
crossly-catalog::part(title) { font-family: Georgia, serif; }
```

```vue
<CrosslyCatalog class="shop" style="--crossly-accent: #ff5a5f" />
```

| variable | default (light) | dark (`prefers-color-scheme`) |
|---|---|---|
| `--crossly-gap` | `16px` | |
| `--crossly-radius` | `10px` | |
| `--crossly-fg` | `#111` | `#f3f4f6` |
| `--crossly-muted` | `#666` | `#9ca3af` |
| `--crossly-accent` | `#10b981` | |
| `--crossly-card-bg` | `#fff` | `#111827` |
| `--crossly-border` | `#e5e7eb` | `#374151` |
| `--crossly-min-col` | `200px` | |

| element | parts |
|---|---|
| `crossly-catalog` | `grid`, `card`, `image`, `title`, `meta`, `price` |
| `crossly-buy-button` | `button` |
| `crossly-index`, `crossly-mark` | `widget`, `title`, `value`, `change` (index), `image` (mark), `sparkline`, `meta` |

## SSR

- `@crossly/embed` declares `class … extends HTMLElement` at module scope, so importing it on a server throws.
  This package never imports it statically.
- On the server, and until `onMounted` in the browser, each component renders only its `#fallback` slot. Server
  and client output match, so there's no hydration mismatch.
- On mount, one shared dynamic `import('@crossly/embed')` registers the elements. The component then renders the
  custom element.
- If your page already loads `https://crossly.net/embed.js`, that's fine. Registration is guarded.

## Known limitations

These come from `@crossly/embed` 0.1.0 and the live API. The wrapper does not hide them:

- **`crossly:checkout` can't be cancelled yet.** The event is dispatched as `cancelable`, but 0.1.0 navigates
  even if you call `preventDefault()`.
- **`q` (text search).** For a fresh search (`q` of 2+ characters), the API requires a proof-of-work header.
  The 0.1.0 element doesn't send one, so a `q` search surfaces as `@error` ("A proof-of-work solution is
  required for search…").
- **Origin allowlist.** If your key has an allowlist (Settings → API & developers → Embed keys), the page origin must be on it. That
  covers both the requests and the checkout `returnUrl`, which is always the current page.

## Why `@crossly/embed` is a dependency

It's a regular dependency, not a peer. These components are a typed facade over one exact contract (attribute
names, event names, `detail` shapes), so this package states which embed range it was written against and installs
it with itself. If your page also loads the hosted `embed.js`, nothing breaks: registration skips tags that are
already defined.

## Compatibility

| | |
|---|---|
| Vue | 3.3+ (CI runs the latest 3.x) |
| Module format | ESM, with TypeScript declarations |
| Browsers | anything with Custom Elements v1 and Shadow DOM |

## Links

- [Create a free Crossly account](https://crossly.net/register)
- [Embeds API reference](https://crossly.net/docs/ref-embeds)
- [All Crossly developer tools](https://github.com/crossly-dev)
- Crossly docs: https://crossly.net/docs
- The elements: https://github.com/crossly-dev/crossly-embed
- Nuxt: https://github.com/crossly-dev/crossly-nuxt
- Other frameworks: [React](https://github.com/crossly-dev/crossly-react) ·
  [Next.js](https://github.com/crossly-dev/crossly-next) · [Svelte](https://github.com/crossly-dev/crossly-svelte) ·
  [Angular](https://github.com/crossly-dev/crossly-angular) ·
  [React Native](https://github.com/crossly-dev/crossly-react-native)
- Security: see the org [security policy](https://github.com/crossly-dev/.github/blob/main/SECURITY.md). Use
  private vulnerability reporting on this repo.

## License

[MIT](https://github.com/crossly-dev/crossly-vue/blob/main/LICENSE)

---

<p align="center">
  <a href="https://crossly.net"><img src="https://raw.githubusercontent.com/crossly-dev/.github/main/badges/crossly.svg" alt="Crossly"></a>
</p>
<p align="center">
  <b>Crossly</b>: list once, sell everywhere.<br>
  <a href="https://crossly.net">Website</a> · <a href="https://crossly.net/docs">API docs</a> · <a href="https://github.com/crossly-dev/crossly-sdk">SDK</a> · <a href="https://github.com/crossly-dev/crossly-cli">CLI</a> · <a href="https://github.com/crossly-dev/crossly-mcp">MCP</a> · <a href="https://github.com/crossly-dev">All repos</a>
</p>
