import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp } from './utils';

type RouteCase = {
  path: string;
  heading: string;
  title: string;
};

const ROUTES: readonly RouteCase[] = [
  { path: '/', heading: 'Welcome to Elderly Companion', title: 'Home' },
  { path: '/ai-companion', heading: 'AI Companion', title: 'AI Companion' },
  { path: '/learning', heading: 'Digital Learning', title: 'Digital Learning' },
  { path: '/care', heading: 'Elderly Care', title: 'Elderly Care' },
  { path: '/services', heading: 'Digital Services', title: 'Digital Services' },
  { path: '/family', heading: 'Family Companion', title: 'Family Companion' },
  { path: '/settings', heading: 'Settings', title: 'Settings' },
  { path: '/profile', heading: 'Profile and account', title: 'Profile and account' },
  { path: '/signin', heading: 'Sign in', title: 'Sign in' },
  { path: '/register', heading: 'Create account', title: 'Create account' },
  {
    path: '/forgot-password',
    heading: 'Forgot password',
    title: 'Forgot password',
  },
];

describe('home page', () => {
  it('welcomes the person and keeps the AI companion as the main entry point', () => {
    renderApp('/');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Welcome to Elderly Companion' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Talk to your AI helper' }),
    ).toBeInTheDocument();

    expect(screen.getByRole('link', { name: 'Open AI Companion' })).toHaveAttribute(
      'href',
      '/ai-companion',
    );
  });

  it('shows the four product modules and the safety information', () => {
    renderApp('/');
    const main = screen.getByRole('main');

    expect(
      within(main).getByRole('heading', { level: 2, name: 'What would you like to do?' }),
    ).toBeInTheDocument();

    for (const name of [
      'Digital Learning',
      'Elderly Care',
      'Digital Services',
      'Family Companion',
    ]) {
      expect(within(main).getByRole('heading', { level: 3, name })).toBeInTheDocument();
      expect(
        within(main).getByRole('link', { name: `Open ${name}` }),
      ).toBeInTheDocument();
    }

    expect(
      within(main).getByRole('heading', { level: 2, name: 'Your safety comes first' }),
    ).toBeInTheDocument();
    expect(
      within(main).getByText(/never asks for OTPs, UPI PINs or bank passwords/),
    ).toBeInTheDocument();
    expect(
      within(main).getByRole('link', { name: 'Learn how to stay safe online' }),
    ).toHaveAttribute('href', '/learning');
  });
});

describe('routing', () => {
  it.each(ROUTES)(
    'renders $path with one heading and its own browser title',
    ({ path, heading, title }) => {
      renderApp(path);

      const headings = screen.getAllByRole('heading', { level: 1 });
      expect(headings).toHaveLength(1);
      expect(headings[0]).toHaveAccessibleName(heading);
      expect(document.title).toBe(`${title} | Elderly Companion`);
    },
  );

  it('shows the not-found page for an unknown route', () => {
    renderApp('/this-page-does-not-exist');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Page not found' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('The page you were looking for does not exist.'),
    ).toBeInTheDocument();
    expect(document.title).toBe('Page not found | Elderly Companion');
  });

  it('marks the current primary navigation link with aria-current', () => {
    renderApp('/learning');

    const nav = screen.getByRole('navigation', { name: 'Main menu' });
    expect(within(nav).getByRole('link', { name: 'Digital Learning' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: 'Home' })).not.toHaveAttribute(
      'aria-current',
    );
  });
});

describe('navigation', () => {
  it('moves between screens from the header navigation', async () => {
    const user = userEvent.setup();
    renderApp('/');

    const nav = screen.getByRole('navigation', { name: 'Main menu' });
    await user.click(within(nav).getByRole('link', { name: 'Digital Learning' }));

    expect(
      screen.getByRole('heading', { level: 1, name: 'Digital Learning' }),
    ).toBeInTheDocument();
    expect(document.title).toBe('Digital Learning | Elderly Companion');
  });

  it('moves between screens from the footer and the home page buttons', async () => {
    const user = userEvent.setup();
    renderApp('/');

    const footerNav = screen.getByRole('navigation', { name: 'Footer links' });
    await user.click(within(footerNav).getByRole('link', { name: 'Settings' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'View profile' }));
    expect(
      screen.getByRole('heading', { level: 1, name: 'Profile and account' }),
    ).toBeInTheDocument();

    const main = screen.getByRole('main');
    await user.click(within(main).getByRole('link', { name: 'Open Elderly Care' }));
    expect(
      screen.getByRole('heading', { level: 1, name: 'Elderly Care' }),
    ).toBeInTheDocument();
  });

  it('offers a skip link to the main content', () => {
    renderApp('/');

    const main = screen.getByRole('main');
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute(
      'href',
      '#main-content',
    );
    expect(main).toHaveAttribute('id', 'main-content');
    expect(main).toHaveAttribute('tabindex', '-1');
  });

  it('navigates from the not-found page back home', async () => {
    const user = userEvent.setup();
    renderApp('/missing');

    await user.click(screen.getByRole('link', { name: 'Go to home' }));

    expect(
      screen.getByRole('heading', { level: 1, name: 'Welcome to Elderly Companion' }),
    ).toBeInTheDocument();
  });
});
