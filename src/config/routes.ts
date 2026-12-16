import routesJson from './routes-data.json';
import type { RouteMeta } from '../types/content';

export interface RouteServiceSchema {
  name: string;
  serviceType: string;
  description: string;
}

export interface RouteConfigEntry extends RouteMeta {
  path: string;
  ogImage: string;
  summary: string;
  service?: RouteServiceSchema;
}

export const SITE_CANONICAL_ORIGIN = routesJson.siteUrl;
export const DEFAULT_OG_IMAGE_URL = routesJson.defaultOgImage;

export const PUBLIC_ROUTES: RouteConfigEntry[] = routesJson.routes.map((entry) => ({
  path: entry.path,
  canonicalPath: entry.path,
  title: entry.title,
  description: entry.description,
  ogType: (entry.ogType as 'website' | 'article' | undefined) ?? 'website',
  ogImage: DEFAULT_OG_IMAGE_URL,
  breadcrumbs: entry.breadcrumbs,
  service: entry.service,
  summary: entry.summary,
}));

export const ROUTE_CONFIG_BY_PATH: Record<string, RouteConfigEntry> = Object.fromEntries(
  PUBLIC_ROUTES.map((entry) => [entry.path, entry])
);
