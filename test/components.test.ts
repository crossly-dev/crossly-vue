import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CrosslyBuyButton,
  CrosslyCatalog,
  CrosslyPlugin,
  CrosslyPriceIndex,
  CrosslyPriceMark,
  isCrosslyDefined,
} from '../src/index.js';
import { API, LISTING, PK, headersOf, mockFetch } from './helpers.js';

const mounted: VueWrapper[] = [];
function track<T extends VueWrapper>(w: T): T {
  mounted.push(w);
  return w;
}
afterEach(() => {
  while (mounted.length) mounted.pop()!.unmount();
  document.body.innerHTML = '';
});

describe('<CrosslyCatalog>', () => {
  it('renders the fallback, then <crossly-catalog> with attributes, and makes exactly one request', async () => {
    const fetch = mockFetch(() => ({ body: { data: [LISTING] } }));
    const wrapper = track(
      mount(CrosslyCatalog, {
        props: { pk: PK, api: API, limit: 3 },
        attrs: { class: 'shop', style: '--crossly-accent: #ff5a5f' },
        slots: { fallback: () => h('p', 'loading') },
        attachTo: document.body,
      }),
    );
    expect(document.body.textContent).toContain('loading');

    await vi.waitFor(() => expect(wrapper.emitted('loaded')).toHaveLength(1));
    expect(isCrosslyDefined()).toBe(true);

    const el = document.querySelector('crossly-catalog')!;
    expect(el).not.toBeNull();
    expect(el.getAttribute('pk')).toBe(PK);
    expect(el.getAttribute('limit')).toBe('3');
    expect(el.getAttribute('q')).toBeNull();
    expect(el.getAttribute('class')).toBe('shop');
    expect((el as HTMLElement).style.getPropertyValue('--crossly-accent')).toBe('#ff5a5f');
    expect(document.body.textContent).not.toContain('loading');

    const [detail, event] = wrapper.emitted('loaded')![0]!;
    expect(detail).toEqual({ listings: [LISTING] });
    expect((event as CustomEvent).type).toBe('crossly:loaded');

    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe(`${API}/embed/v1/catalog?limit=3`);
    expect(headersOf(init)['x-crossly-key']).toBe(PK);
    expect(init?.credentials).toBe('omit');
    expect(el.shadowRoot!.textContent).toContain("Levi's 501");
  });

  it('takes pk and api from the plugin', async () => {
    const fetch = mockFetch(() => ({ body: { data: [LISTING] } }));
    const wrapper = track(
      mount(CrosslyCatalog, {
        global: { plugins: [[CrosslyPlugin, { pk: PK, api: API }]] },
        attachTo: document.body,
      }),
    );
    await vi.waitFor(() => expect(wrapper.emitted('loaded')).toHaveLength(1));
    const el = document.querySelector('crossly-catalog')!;
    expect(el.getAttribute('pk')).toBe(PK);
    expect(el.getAttribute('api')).toBe(API);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0]![0]).toBe(`${API}/embed/v1/catalog`);
  });

  it('reloads when a prop changes', async () => {
    const fetch = mockFetch(() => ({ body: { data: [LISTING] } }));
    const wrapper = track(mount(CrosslyCatalog, { props: { pk: PK, api: API, limit: 3 }, attachTo: document.body }));
    await vi.waitFor(() => expect(wrapper.emitted('loaded')).toHaveLength(1));
    await wrapper.setProps({ limit: 5 });
    await vi.waitFor(() => expect(wrapper.emitted('loaded')).toHaveLength(2));
    expect(fetch.mock.calls.at(-1)![0]).toBe(`${API}/embed/v1/catalog?limit=5`);
  });

  it('emits error with the API message', async () => {
    mockFetch(() => ({
      status: 401,
      body: { error: { code: 'unauthorized', message: 'A valid Crossly publishable key is required.' } },
    }));
    const wrapper = track(mount(CrosslyCatalog, { props: { pk: PK, api: API }, attachTo: document.body }));
    await vi.waitFor(() => expect(wrapper.emitted('error')).toHaveLength(1));
    expect(wrapper.emitted('error')![0]![0]).toEqual({ message: 'A valid Crossly publishable key is required.' });
    expect(wrapper.emitted('loaded')).toBeUndefined();
  });
});

it('does not emit loaded for an empty catalog (the element shows its own empty state)', async () => {
  const fetch = mockFetch(() => ({ body: { data: [] } }));
  const wrapper = track(mount(CrosslyCatalog, { props: { pk: PK, api: API }, attachTo: document.body }));
  await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
  await vi.waitFor(() =>
    expect(document.querySelector('crossly-catalog')!.shadowRoot!.textContent).toContain('Nothing listed right now.'),
  );
  expect(wrapper.emitted('loaded')).toBeUndefined();
});

describe('<CrosslyBuyButton>', () => {
  it('posts the checkout and emits the hosted checkout URL', async () => {
    const checkoutUrl = 'https://crossly.net/checkout?item=lst_1%3A2&src=embed';
    const fetch = mockFetch(() => ({ body: { data: { checkoutUrl, mode: 'redirect' } } }));
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const wrapper = track(
      mount(CrosslyBuyButton, {
        props: { pk: PK, api: API, listing: 'lst_1', quantity: 2, label: 'Get it', target: '_blank' },
        attachTo: document.body,
      }),
    );

    await vi.waitFor(() =>
      expect(document.querySelector('crossly-buy-button')?.shadowRoot?.querySelector('button')).toBeTruthy(),
    );
    const button = document.querySelector('crossly-buy-button')!.shadowRoot!.querySelector('button')!;
    expect(button.textContent).toBe('Get it');
    expect(button.disabled).toBe(false);
    expect(fetch).not.toHaveBeenCalled();

    button.click();
    await vi.waitFor(() => expect(wrapper.emitted('checkout')).toHaveLength(1));
    expect(wrapper.emitted('checkout')![0]![0]).toEqual({ checkoutUrl });
    expect(open).toHaveBeenCalledWith(checkoutUrl, '_blank', 'noopener,noreferrer');

    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe(`${API}/embed/v1/checkout`);
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({
      items: [{ listingId: 'lst_1', quantity: 2 }],
      returnUrl: window.location.href,
    });
  });
});

describe('<CrosslyPriceIndex> and <CrosslyPriceMark>', () => {
  it('loads an index by slug with the default range', async () => {
    const index = {
      slug: 'crossly-50',
      name: 'Crossly 50',
      level: 104.2,
      changeBps: 431,
      points: [],
      quality: 'A',
      n: 50,
      asOf: '2026-11-26',
      insufficient: false,
      href: 'https://crossly.net/vault/index/crossly-50',
    };
    const fetch = mockFetch(() => ({ body: { data: index } }));
    const wrapper = track(
      mount(CrosslyPriceIndex, { props: { pk: PK, api: API, slug: 'crossly-50' }, attachTo: document.body }),
    );
    await vi.waitFor(() => expect(wrapper.emitted('loaded')).toHaveLength(1));
    expect(wrapper.emitted('loaded')![0]![0]).toEqual({ index });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0]![0]).toBe(`${API}/embed/v1/vault/index/crossly-50?range=1y`);
  });

  it('sets the reserved `key` attribute from bookKey and makes one request', async () => {
    const mark = {
      bookKey: 'var_1:nm:psa10',
      name: 'Charizard',
      label: 'PSA 10',
      imageUrl: null,
      mark: { cents: 125000, quality: 'B', asOf: '2026-11-26T00:00:00Z' },
      trades30d: 4,
      insufficient: false,
      points: [],
      href: 'https://crossly.net/vault/m/var_1',
    };
    const fetch = mockFetch(() => ({ body: { data: mark } }));
    const wrapper = track(
      mount(CrosslyPriceMark, {
        props: { pk: PK, api: API, bookKey: 'var_1:nm:psa10', range: '3m' },
        attachTo: document.body,
      }),
    );
    await vi.waitFor(() => expect(wrapper.emitted('loaded')).toHaveLength(1));
    expect(document.querySelector('crossly-mark')!.getAttribute('key')).toBe('var_1:nm:psa10');
    expect(wrapper.emitted('loaded')![0]![0]).toEqual({ mark });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0]![0]).toBe(`${API}/embed/v1/vault/mark?bookKey=var_1%3Anm%3Apsa10&range=3m`);
  });
});
