import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';

function jsonResponse(data: unknown) {
  return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(data) });
}

// Mocks the backend: no run to resume, POST /api/runs creates run "r1",
// and every /advance call stays pending until the test resolves it.
function mockBackend() {
  let resolveAdvance: (data: unknown) => void = () => {};

  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init?: RequestInit) => {
      if (url === '/api/runs' && init?.method !== 'POST') return jsonResponse({ run: null });
      if (url === '/api/runs') return jsonResponse({ run: { id: 'r1', status: 'queued' } });
      if (url === '/api/runs/r1/advance') {
        return new Promise((resolve) => {
          resolveAdvance = (data) => resolve(jsonResponse(data));
        });
      }
      return Promise.reject(new Error(`Unexpected fetch: ${url}`));
    }),
  );

  return { finishRun: () => resolveAdvance({ run: { id: 'r1', status: 'done' }, steps: [] }) };
}

function startRun() {
  fireEvent.change(screen.getByPlaceholderText('Delivery address'), {
    target: { value: 'Kyiv, Khreshchatyk 1' },
  });
  fireEvent.change(screen.getByPlaceholderText('What to buy?'), {
    target: { value: 'milk' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Run!' }));
}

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

  describe('Stop button', () => {
    it('is enabled while the run is in progress', async () => {
      mockBackend();
      render(<App />);

      startRun();

      // "Running..." is shown only while loading is true.
      expect(await screen.findByRole('button', { name: 'Running...' })).toBeDisabled();
      expect(await screen.findByRole('button', { name: 'Stop' })).toBeEnabled();
    });

    it('is disabled after the run has finished', async () => {
      const { finishRun } = mockBackend();
      render(<App />);

      startRun();
      await screen.findByRole('button', { name: 'Stop' });
      finishRun();

      // "Run!" is back once loading is false.
      expect(await screen.findByRole('button', { name: 'Run!' })).toBeInTheDocument();
      expect(screen.getByText('Status: done')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Stop' })).toBeDisabled();
    });
  });
});
