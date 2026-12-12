import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { routes } from './routes';
import { usePlayer } from './store/player';

const collection = {
  response: {
    docs: [
      {
        identifier: 'bp2005-07-04.a',
        date: '2005-07-04T00:00:00Z',
        venue: 'Theatre of Living Arts',
        coverage: 'Philadelphia, PA',
        downloads: 10,
        source: 'AKG',
      },
      {
        identifier: 'bp2005-07-04.b',
        date: '2005-07-04T00:00:00Z',
        venue: 'Theatre of Living Arts',
        coverage: 'Philadelphia, PA',
        downloads: 99,
        source: 'Schoeps',
      },
      {
        identifier: 'bp2004-01-01.c',
        date: '2004-01-01T00:00:00Z',
        venue: 'Somewhere',
        downloads: 1,
      },
    ],
  },
};

const metadata = {
  metadata: {
    title: 'Brothers Past Live',
    date: '2005-07-04',
    venue: 'Theatre of Living Arts',
    coverage: 'Philadelphia, PA',
  },
  files: [
    { name: 't1.mp3', format: 'VBR MP3', title: 'Lunar Cycle >', track: '1', length: '10:00' },
    { name: 't2.mp3', format: 'VBR MP3', title: 'Celebrity', track: '2', length: '05:00' },
  ],
};

function renderAt(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

describe('App', () => {
  beforeEach(() => {
    usePlayer.setState({ queue: [], index: 0, isPlaying: false, show: undefined });
    vi.spyOn(window.HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.spyOn(window.HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        const body = url.includes('advancedsearch')
          ? collection
          : url.includes('/metadata/bp')
            ? metadata
            : {};
        return new Response(JSON.stringify(body), { status: 200 });
      }),
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('lists both bands on the home page', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { name: 'Brothers Past' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'The Disco Biscuits' })).toBeInTheDocument();
  });

  it('browses a year and links to the most-played source of each show', async () => {
    renderAt('/brothers-past/2005');
    const link = await screen.findByRole('link', { name: /Theatre of Living Arts/ });
    expect(link).toHaveAttribute('href', '/brothers-past/show/bp2005-07-04.b');
    expect(screen.getByText('2 sources')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /2004/ })).toBeInTheDocument();
  });

  it('plays a show from the setlist', async () => {
    const user = userEvent.setup();
    renderAt('/brothers-past/show/bp2005-07-04.b');
    expect(await screen.findByRole('heading', { name: 'Mon, Jul 4, 2005' })).toBeInTheDocument();
    expect(await screen.findByLabelText('2 recordings of this show')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Celebrity/ }));
    expect(screen.getByTestId('now-playing')).toHaveTextContent('Celebrity');
    expect(usePlayer.getState()).toMatchObject({ index: 1, isPlaying: true });
  });

  it('shows a not-found page for an unknown band', () => {
    renderAt('/phish');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });

  it('shows an error when an item does not exist', async () => {
    renderAt('/disco-biscuits/show/nope2000-01-01');
    expect(await screen.findByText(/doesn't exist on archive.org/)).toBeInTheDocument();
  });
});
