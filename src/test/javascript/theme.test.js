const fs = require('fs');
const path = require('path');
const { loadApp, HTML_PATH } = require('./setup/loadApp');

const CSS_PATH = path.join(path.dirname(HTML_PATH), 'style.css');
const KEY = 'ops-theme';
const root = () => document.documentElement;
const button = () => document.getElementById('theme-toggle');

beforeEach(() => {
  window.localStorage.clear();
  root().removeAttribute('data-theme');
  delete window.matchMedia;
});

describe('AC-1: toggle button', () => {
  test('exists in the header', async () => {
    await loadApp();
    expect(button()).not.toBeNull();
    expect(document.getElementById('app-header').contains(button())).toBe(true);
  });

  test('click switches dark -> light -> dark', async () => {
    await loadApp();
    expect(root().getAttribute('data-theme')).toBe('dark');
    button().click();
    expect(root().getAttribute('data-theme')).toBe('light');
    button().click();
    expect(root().getAttribute('data-theme')).toBe('dark');
  });

  test('label names the theme you will get', async () => {
    await loadApp();
    expect(button().textContent).toMatch(/light/i);
    button().click();
    expect(button().textContent).toMatch(/dark/i);
  });
});

describe('AC-2: data-theme and CSS variables', () => {
  const css = fs.readFileSync(CSS_PATH, 'utf8');

  test('data-theme is always light or dark', async () => {
    await loadApp();
    for (let i = 0; i < 3; i++) {
      expect(['light', 'dark']).toContain(root().getAttribute('data-theme'));
      button().click();
    }
  });

  test('style.css defines both themes', () => {
    expect(css).toMatch(/\[data-theme="light"\]/);
    expect(css).toMatch(/\[data-theme="dark"\]/);
  });

  test('no hardcoded colour outside the variable blocks', () => {
    const outside = css
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/:root\[data-theme="[a-z]+"\]\s*\{[^}]*\}/g, '');
    expect(outside).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  test('chart elements are coloured by CSS, not by JS', async () => {
    await loadApp();
    const svg = document.getElementById('chart-on-time');
    expect(svg.querySelectorAll('.bar').length).toBeGreaterThan(0);
    expect(svg.querySelectorAll('.bar-label, .bar-value').length).toBeGreaterThan(0);
    expect(svg.querySelectorAll('[fill], [stroke], [style]').length).toBe(0);
    const tickets = document.getElementById('chart-tickets');
    expect(tickets.querySelectorAll('[fill], [stroke], [style]').length).toBe(0);
  });
});

describe('AC-3: persistence', () => {
  test('click stores the choice', async () => {
    await loadApp();
    button().click();
    expect(window.localStorage.getItem(KEY)).toBe('light');
    button().click();
    expect(window.localStorage.getItem(KEY)).toBe('dark');
  });

  test('stored light is restored on load', async () => {
    window.localStorage.setItem(KEY, 'light');
    await loadApp();
    expect(root().getAttribute('data-theme')).toBe('light');
  });

  test('stored dark is restored on load', async () => {
    window.localStorage.setItem(KEY, 'dark');
    await loadApp();
    expect(root().getAttribute('data-theme')).toBe('dark');
  });

  test('unreadable localStorage does not break the app', async () => {
    const spy = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const set = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    try {
      await loadApp();
      expect(root().getAttribute('data-theme')).toBe('dark');
      button().click();
      expect(root().getAttribute('data-theme')).toBe('light');
    } finally {
      spy.mockRestore();
      set.mockRestore();
    }
  });
});

describe('AC-4: dark by default, OS setting ignored', () => {
  test('nothing stored -> dark', async () => {
    await loadApp();
    expect(root().getAttribute('data-theme')).toBe('dark');
  });

  test('invalid stored value -> dark', async () => {
    window.localStorage.setItem(KEY, 'purple');
    await loadApp();
    expect(root().getAttribute('data-theme')).toBe('dark');
  });

  test('OS reporting a light scheme -> still dark', async () => {
    window.matchMedia = jest.fn().mockImplementation((query) => ({
      matches: query.includes('light'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {}
    }));
    await loadApp();
    expect(root().getAttribute('data-theme')).toBe('dark');
  });

  test('index.html ships data-theme="dark" on <html>', () => {
    expect(fs.readFileSync(HTML_PATH, 'utf8')).toMatch(/<html[^>]*data-theme="dark"/);
  });

  test('first click from the default gives light', async () => {
    await loadApp();
    button().click();
    expect(root().getAttribute('data-theme')).toBe('light');
  });
});
