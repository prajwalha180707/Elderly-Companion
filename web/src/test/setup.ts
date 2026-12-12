import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Vitest runs without globals, so Testing Library's automatic cleanup is not
// registered for us. Reset the DOM and the preferences between every test.
afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.sessionStorage.clear();
  const root = document.documentElement;
  root.lang = 'en';
  delete root.dataset.textScale;
  delete root.dataset.theme;
  delete root.dataset.brightness;
  delete root.dataset.contrast;
  root.style.removeProperty('font-size');
  root.style.removeProperty('--ui-dim');
  document.title = '';
});
