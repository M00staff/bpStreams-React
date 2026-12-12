import type { RouteObject } from 'react-router';
import { Layout } from './components/Layout';
import { BandPage } from './pages/BandPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ShowPage } from './pages/ShowPage';

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: ':bandSlug', element: <BandPage /> },
      { path: ':bandSlug/:year', element: <BandPage /> },
      { path: ':bandSlug/show/:identifier', element: <ShowPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
