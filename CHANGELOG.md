# Changelog

All notable changes to `@crossly/vue` are documented here. This project follows
[Semantic Versioning](https://semver.org/).

## 0.1.0 - 2026-11-27

First release.

- `<CrosslyCatalog>`, `<CrosslyBuyButton>`, `<CrosslyPriceIndex>` and `<CrosslyPriceMark>` wrap the
  `@crossly/embed` ^0.1.0 custom elements.
- Typed emits: `loaded`, `checkout`, `error` (`crossly:loaded`, `crossly:checkout`, `crossly:error`), with
  `(detail, event)`.
- `CrosslyPlugin` provides a default `pk` / `api` and registers the components globally (typed through
  `GlobalComponents`). `provideCrossly()` / `useCrosslyConfig()` work per subtree.
- SSR-safe: no `window` access at import. The elements are registered in `onMounted`. The `#fallback` slot
  renders on the server.
- Attributes are set before insertion, so each mount makes one request.
