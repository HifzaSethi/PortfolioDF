import { PUBLIC_ROUTES } from './routes';
import type { RouteMeta } from '../types/content';

const generatedEntries: Record<string, RouteMeta> = Object.fromEntries(
  PUBLIC_ROUTES.map((entry) => [
    entry.path,
    {
      title: entry.title,
      description: entry.description,
      canonicalPath: entry.canonicalPath,
      ogType: entry.ogType,
      breadcrumbs: entry.breadcrumbs,
    },
  ])
);

export const ROUTE_META: Record<string, RouteMeta> = {
  ...generatedEntries,
  '/admin': {
    title: 'Content Admin | Digital Field. (DF.)',
    description: 'Private content administration for Digital Field.',
    canonicalPath: '/admin',
    noIndex: true,
  },
  '/404': {
    title: 'Page Not Found | Digital Field. (DF.)',
    description: 'The requested route could not be found. Return to Digital Field.',
    canonicalPath: '/404',
    noIndex: true,
  },
};
