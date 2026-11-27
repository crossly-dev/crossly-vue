// @vitest-environment node
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import {
  CrosslyBuyButton,
  CrosslyCatalog,
  CrosslyPlugin,
  CrosslyPriceIndex,
  CrosslyPriceMark,
  loadCrosslyElements,
} from '../src/index.js';

describe('server rendering', () => {
  it('imports and renders without a DOM', async () => {
    expect(typeof window).toBe('undefined');
    const app = createSSRApp({
      render: () =>
        h('div', [
          h(CrosslyCatalog, { limit: 3 }, { fallback: () => [h('p', 'loading')] }),
          h(CrosslyBuyButton, { listing: 'lst_1' }),
          h(CrosslyPriceIndex, { slug: 'crossly-50' }),
          h(CrosslyPriceMark, { bookKey: 'a:b:c' }),
        ]),
    });
    app.use(CrosslyPlugin, { pk: 'crossly_pk_test_x' });
    const html = await renderToString(app);
    expect(html).toContain('<p>loading</p>');
    expect(html).not.toContain('crossly-');
  });

  it('refuses to register elements on a server', async () => {
    await expect(loadCrosslyElements()).rejects.toThrow(/browser/);
  });
});
