import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';

describe('App', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('renders the h1 heading', () => {
    // useAgentRun calls GET /api/runs on mount; a never-settling promise
    // keeps it from updating state after the test ends.
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));

    render(<App />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Silpo Voice Shopping Agent' }),
    ).toBeInTheDocument();
  });
});
