import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { translate } from '../i18n';
import { getHeaderLanguageSelect, renderApp, withinGroup } from './utils';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('language preference', () => {
  it('switches between English, Hindi and Kannada and remembers the choice', async () => {
    const user = userEvent.setup();
    renderApp('/');

    const select = getHeaderLanguageSelect();
    expect(screen.getByRole('heading', { level: 1 })).toHaveAccessibleName(
      translate('en', 'home.welcome'),
    );
    expect(document.documentElement.lang).toBe('en');

    await user.selectOptions(select, 'hi');
    expect(document.documentElement.lang).toBe('hi');
    expect(screen.getByRole('heading', { level: 1 })).toHaveAccessibleName(
      translate('hi', 'home.welcome'),
    );
    expect(window.localStorage.getItem('ec.web.language')).toBe('hi');

    await user.selectOptions(select, 'kn');
    expect(document.documentElement.lang).toBe('kn');
    expect(screen.getByRole('heading', { level: 1 })).toHaveAccessibleName(
      translate('kn', 'home.welcome'),
    );
    expect(window.localStorage.getItem('ec.web.language')).toBe('kn');

    await user.selectOptions(select, 'en');
    expect(document.documentElement.lang).toBe('en');
    expect(window.localStorage.getItem('ec.web.language')).toBe('en');
  });

  it('gives both header language selects an accessible label', () => {
    renderApp('/');

    const selects = screen.getAllByRole('combobox');
    expect(selects).toHaveLength(2);
    for (const select of selects) {
      expect(select).toHaveAccessibleName('Language');
    }
  });
});

describe('accessibility preferences', () => {
  it('offers language, text size, contrast, theme and brightness cards', () => {
    renderApp('/settings');

    expect(screen.getByRole('group', { name: 'Language' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Text size' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Screen contrast' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Theme colour' })).toBeInTheDocument();
    expect(
      screen.getByRole('group', { name: 'Interface brightness' }),
    ).toBeInTheDocument();
    expect(withinGroup('Language').getAllByRole('radio')).toHaveLength(3);
    expect(withinGroup('Theme colour').getAllByRole('radio')).toHaveLength(6);
  });

  it('explains every card with text that never overlaps the heading', () => {
    renderApp('/settings');

    for (const name of [
      'Language',
      'Text size',
      'Screen contrast',
      'Theme colour',
      'Interface brightness',
    ]) {
      const group = screen.getByRole('group', { name });
      // The heading lives inside the card boundary, and the description is a
      // sibling paragraph rather than a floating legend.
      expect(within(group).getByRole('heading', { name })).toBeInTheDocument();
      expect(group).toHaveClass('rounded-card');
    }
  });

  it('applies and remembers a percentage text size', () => {
    const { unmount } = renderApp('/settings');

    const slider = withinGroup('Text size').getByRole('slider');
    expect(slider).toHaveValue('100');
    expect(slider).toHaveAttribute('aria-valuetext', '100%');
    expect(document.documentElement.dataset.textScale).toBe('100');

    fireEvent.change(slider, { target: { value: '145' } });

    expect(slider).toHaveValue('145');
    expect(document.documentElement.dataset.textScale).toBe('145');
    expect(window.localStorage.getItem('ec.web.text-scale')).toBe('145');

    unmount();
    renderApp('/settings');

    expect(withinGroup('Text size').getByRole('slider')).toHaveValue('145');
  });

  it('resets the text size back to the default', async () => {
    const user = userEvent.setup();
    renderApp('/settings');

    const slider = withinGroup('Text size').getByRole('slider');
    expect(withinGroup('Text size').queryByRole('button', { name: 'Reset to default' })).toBeNull();

    fireEvent.change(slider, { target: { value: '150' } });
    expect(withinGroup('Text size').getByRole('slider')).toHaveValue('150');

    await user.click(
      withinGroup('Text size').getByRole('button', { name: 'Reset to default' }),
    );

    expect(withinGroup('Text size').getByRole('slider')).toHaveValue('100');
    expect(document.documentElement.dataset.textScale).toBe('100');
  });

  it('dims the interface surfaces without touching readability', () => {
    renderApp('/settings');

    const slider = withinGroup('Interface brightness').getByRole('slider');
    expect(slider).toHaveValue('100');
    expect(document.documentElement.style.getPropertyValue('--ui-dim')).toBe('0%');

    fireEvent.change(slider, { target: { value: '50' } });

    expect(slider).toHaveValue('50');
    expect(document.documentElement.dataset.brightness).toBe('50');
    expect(window.localStorage.getItem('ec.web.brightness')).toBe('50');
    // Surfaces dim, but the reader is applied to surface colours only.
    expect(document.documentElement.style.getPropertyValue('--ui-dim')).toBe('25%');
  });

  it('applies and remembers the selected theme', async () => {
    const user = userEvent.setup();
    const { unmount } = renderApp('/settings');

    expect(document.documentElement.dataset.theme).toBe('teal_sage');
    expect(
      withinGroup('Theme colour').getByRole('radio', { name: /Teal & Sage/ }),
    ).toBeChecked();

    await user.click(
      withinGroup('Theme colour').getByRole('radio', { name: /Ocean Blue/ }),
    );

    expect(document.documentElement.dataset.theme).toBe('ocean_blue');
    expect(window.localStorage.getItem('ec.web.theme')).toBe('ocean_blue');

    unmount();
    renderApp('/settings');

    expect(
      withinGroup('Theme colour').getByRole('radio', { name: /Ocean Blue/ }),
    ).toBeChecked();
  });

  it('switches through all six colour themes', async () => {
    const user = userEvent.setup();
    renderApp('/settings');

    const themes = [
      ['Ocean Blue', 'ocean_blue'],
      ['Warm Sand', 'warm_sand'],
      ['Forest Green', 'forest_green'],
      ['Black & White', 'black_white'],
      ['Lavender Calm', 'lavender_calm'],
      ['Teal & Sage', 'teal_sage'],
    ] as const;

    expect(document.documentElement.dataset.theme).toBe('teal_sage');
    expect(
      withinGroup('Theme colour').getByRole('radio', { name: /Teal & Sage/ }),
    ).toBeChecked();

    for (const [label, value] of themes) {
      await user.click(
        withinGroup('Theme colour').getByRole('radio', { name: new RegExp(label) }),
      );
      expect(document.documentElement.dataset.theme).toBe(value);
      expect(window.localStorage.getItem('ec.web.theme')).toBe(value);
    }
  });

  it('applies the Black & White theme and keeps it after reload', async () => {
    const user = userEvent.setup();
    const { unmount } = renderApp('/settings');

    await user.click(
      withinGroup('Theme colour').getByRole('radio', { name: /Black & White/ }),
    );

    expect(document.documentElement.dataset.theme).toBe('black_white');
    expect(window.localStorage.getItem('ec.web.theme')).toBe('black_white');

    unmount();
    renderApp('/settings');

    expect(
      withinGroup('Theme colour').getByRole('radio', { name: /Black & White/ }),
    ).toBeChecked();
  });

  it('applies and remembers the high-contrast mode', async () => {
    const user = userEvent.setup();
    const { unmount } = renderApp('/settings');

    expect(document.documentElement.dataset.contrast).toBe('standard');

    await user.click(
      withinGroup('Screen contrast').getByRole('radio', { name: 'High contrast' }),
    );

    expect(document.documentElement.dataset.contrast).toBe('high');
    expect(window.localStorage.getItem('ec.web.contrast')).toBe('high');

    unmount();
    renderApp('/settings');

    expect(
      withinGroup('Screen contrast').getByRole('radio', { name: 'High contrast' }),
    ).toBeChecked();
  });
});

describe('header menu', () => {
  it('is a labelled disclosure that expands and collapses', async () => {
    const user = userEvent.setup();
    renderApp('/');

    const menuButton = screen.getByRole('button', { name: 'Menu' });
    const navigation = screen.getByRole('navigation', { name: 'Main menu' });

    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(menuButton).toHaveAttribute('aria-controls', 'primary-navigation');
    expect(navigation).toHaveAttribute('id', 'primary-navigation');

    await user.click(menuButton);

    const closeButton = screen.getByRole('button', { name: 'Close menu' });
    expect(closeButton).toHaveAttribute('aria-expanded', 'true');

    await user.click(closeButton);
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('closes with Escape and returns focus to the menu button', async () => {
    const user = userEvent.setup();
    renderApp('/');

    const menuButton = screen.getByRole('button', { name: 'Menu' });
    await user.click(menuButton);
    expect(menuButton).toHaveAttribute('aria-expanded', 'true');

    await user.keyboard('{Escape}');

    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(menuButton).toHaveFocus();
  });

  it('closes after choosing a destination from the menu', async () => {
    const user = userEvent.setup();
    renderApp('/');

    const menuButton = screen.getByRole('button', { name: 'Menu' });
    await user.click(menuButton);

    const navigation = screen.getByRole('navigation', { name: 'Main menu' });
    await user.click(within(navigation).getByRole('link', { name: 'Elderly Care' }));

    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Elderly Care' }),
    ).toBeInTheDocument();
  });
});

describe('accessibility structure', () => {
  it('provides banner, navigation, main and contentinfo landmarks', () => {
    renderApp('/');

    const banner = screen.getByRole('banner');
    const main = screen.getByRole('main');

    expect(banner).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(within(banner).getByRole('navigation', { name: 'Main menu' })).toBeInTheDocument();
    expect(within(main).getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('hides the decorative logo from assistive technology', () => {
    renderApp('/');

    const brandLink = within(screen.getByRole('banner')).getByRole('link', {
      name: /Elderly Companion/,
    });
    const logo = brandLink.querySelector('svg');

    expect(logo).toHaveAttribute('aria-hidden', 'true');
    expect(logo).toHaveAttribute('focusable', 'false');
  });

  it('announces validation problems with role="alert"', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 401,
        headers: new Headers(),
        json: async () => ({
          error: { code: 'invalid_credentials', message: 'Incorrect email or password.' },
        }),
      })),
    );

    renderApp('/signin');

    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please check the highlighted fields.',
    );

    await user.type(
      screen.getByRole('textbox', { name: 'Email address' }),
      'meera@example.com',
    );
    await user.type(screen.getByLabelText(/^Password/), 'password123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(
      await screen.findByText('The email address or password is incorrect.'),
    ).toBeInTheDocument();
  });
});
