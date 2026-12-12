import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp } from './utils';

async function openPracticeZone() {
  const user = userEvent.setup();
  renderApp('/learning');
  await user.click(screen.getByRole('tab', { name: 'Practice Zone' }));
  return user;
}

const RAILWAY_TITLE = 'Railway ticket booking';

function railwayCard(): HTMLElement {
  const heading = screen.getByRole('heading', { level: 3, name: RAILWAY_TITLE });
  const card = heading.closest('li');
  if (!card) {
    throw new Error('Expected the railway practice card.');
  }
  return card;
}

async function fillField(user: ReturnType<typeof userEvent.setup>, name: string, value: string) {
  await user.type(screen.getByRole('textbox', { name }), value);
}

async function completeRailwayBooking(user: ReturnType<typeof userEvent.setup>) {
  await fillField(user, 'From station', 'Mysuru');
  await fillField(user, 'To station', 'Bengaluru');
  await fillField(user, 'Practice date', '2026-01-20');
  await user.click(screen.getByRole('button', { name: 'Next' }));

  await user.click(screen.getByRole('radio', { name: 'Mysuru Express — departs 06:00' }));
  await user.click(screen.getByRole('button', { name: 'Next' }));

  await fillField(user, 'Sample full name', 'Asha Rao');
  await fillField(user, 'Sample age', '68');
  await user.click(screen.getByRole('button', { name: 'Next' }));

  await user.click(screen.getByRole('radio', { name: 'Yes, continue the practice' }));
  await user.click(screen.getByRole('button', { name: 'Finish practice' }));
}

describe('Practice Zone', () => {
  it('opens directly from the dashboard card', async () => {
    const user = userEvent.setup();
    renderApp('/');

    await user.click(screen.getByRole('link', { name: 'Open Practice Zone' }));

    expect(
      screen.getByRole('heading', { level: 2, name: 'Choose a task to practise' }),
    ).toBeInTheDocument();
  });

  it('lists all six simulations with clear practice-only safety copy', async () => {
    await openPracticeZone();

    expect(
      screen.getByRole('heading', { level: 2, name: 'Choose a task to practise' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Nothing is booked, paid, uploaded, sent or submitted/),
    ).toBeInTheDocument();

    for (const title of [
      'Railway ticket booking',
      'UPI payment',
      'Document upload',
      'WhatsApp messages',
      'Email and attachments',
      'Government application form',
    ]) {
      expect(screen.getByRole('heading', { level: 3, name: title })).toBeInTheDocument();
    }
  });

  it('opens with three modes and labels the simulation as practice', async () => {
    const user = await openPracticeZone();
    await user.click(within(railwayCard()).getByRole('button', { name: 'Start practice' }));

    expect(screen.getByRole('group', { name: 'Learning mode' })).toBeInTheDocument();
    for (const mode of ['Learn', 'Practise', 'Independent']) {
      expect(screen.getByRole('button', { name: mode })).toBeInTheDocument();
    }
    expect(screen.getAllByText('Practice Mode').length).toBeGreaterThan(0);
  });

  it('explains every step in Learn mode', async () => {
    const user = await openPracticeZone();
    await user.click(within(railwayCard()).getByRole('button', { name: 'Start practice' }));
    await user.click(screen.getByRole('button', { name: 'Learn' }));

    expect(
      screen.getByText(/Enter a fictional starting station, destination and travel date/),
    ).toBeInTheDocument();
  });

  it('keeps hints optional in Practise mode', async () => {
    const user = await openPracticeZone();
    await user.click(within(railwayCard()).getByRole('button', { name: 'Start practice' }));

    const hintText = /Enter a fictional starting station, destination and travel date/;
    expect(screen.queryByText(hintText)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Show hint' }));
    expect(screen.getByText(hintText)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Hide hint' }));
    expect(screen.queryByText(hintText)).not.toBeInTheDocument();
  });

  it('asks again instead of failing when a step is incomplete', async () => {
    const user = await openPracticeZone();
    await user.click(within(railwayCard()).getByRole('button', { name: 'Start practice' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(
      screen.getByText('Please complete this step'),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText('Fill in or choose the sample details to continue.').length,
    ).toBeGreaterThan(0);

    // Progress stays on step one so the person can simply try again.
    expect(
      screen.getByText('Step 1 of 4'),
    ).toBeInTheDocument();
  });

  it('records completion locally without storing entered details', async () => {
    const user = await openPracticeZone();
    await user.click(within(railwayCard()).getByRole('button', { name: 'Start practice' }));
    await completeRailwayBooking(user);

    expect(
      screen.getByText('Practice complete'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/No ticket was booked, no seat was reserved and no money was paid/),
    ).toBeInTheDocument();

    const stored = window.localStorage.getItem('ec.practice.progress') ?? '';
    expect(stored).toContain('railway');
    expect(stored).not.toContain('Asha Rao');
    expect(stored).not.toContain('Mysuru');
    expect(stored).not.toContain('Bengaluru');

    await user.click(screen.getByRole('button', { name: 'Back to Practice Zone' }));
    expect(within(railwayCard()).getByText('Completed')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear practice progress' }));
    expect(window.localStorage.getItem('ec.practice.progress')).toBeNull();
    expect(within(railwayCard()).getByText('Not started')).toBeInTheDocument();
  });

  it('summarises which steps needed help in Independent mode', async () => {
    const user = await openPracticeZone();
    await user.click(within(railwayCard()).getByRole('button', { name: 'Start practice' }));
    await user.click(screen.getByRole('button', { name: 'Independent' }));

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(
      screen.getByText('Please complete this step'),
    ).toBeInTheDocument();

    await fillField(user, 'From station', 'Mysuru');
    await fillField(user, 'To station', 'Bengaluru');
    await fillField(user, 'Practice date', '2026-01-20');
    await user.click(screen.getByRole('button', { name: 'Next' }));

    await user.click(screen.getByRole('radio', { name: 'Mysuru Express — departs 06:00' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));

    await fillField(user, 'Sample full name', 'Asha Rao');
    await fillField(user, 'Sample age', '68');
    await user.click(screen.getByRole('button', { name: 'Next' }));

    await user.click(screen.getByRole('radio', { name: 'Yes, continue the practice' }));
    await user.click(screen.getByRole('button', { name: 'Finish practice' }));

    expect(
      screen.getByText('Steps where you needed help'),
    ).toBeInTheDocument();
    expect(screen.getByText(/You can repeat this practice/)).toBeInTheDocument();
  });
});
