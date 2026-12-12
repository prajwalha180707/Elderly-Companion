import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { App } from '../App';
import { AccessibilityProvider } from '../context/AccessibilityProvider';
import { LanguageProvider } from '../context/LanguageProvider';
import { AccountProvider } from '../features/account/AccountProvider';

/** Render the full application (providers, layout and routes) at a given path. */
export function renderApp(initialPath = '/') {
  return render(
    <LanguageProvider>
      <AccessibilityProvider>
        <AccountProvider>
          <MemoryRouter initialEntries={[initialPath]}>
            <App />
          </MemoryRouter>
        </AccountProvider>
      </AccessibilityProvider>
    </LanguageProvider>,
  );
}

/** The header renders a language select for desktop and one for the menu. */
export function getHeaderLanguageSelect(): HTMLSelectElement {
  const [select] = screen.getAllByRole('combobox');
  if (!select) {
    throw new Error('Expected a language select in the header.');
  }
  return select as HTMLSelectElement;
}

/** Scope queries to a named settings group (a card or a radio group). */
export function withinGroup(name: string) {
  const group =
    screen.queryByRole('group', { name }) ?? screen.getByRole('radiogroup', { name });
  return within(group);
}
