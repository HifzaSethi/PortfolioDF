import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const BASE_HTML_PATH = path.join(DIST_DIR, 'index.html');
const ROUTES_DATA_PATH = path.join(ROOT_DIR, 'src/config/routes-data.json');
const I18N_STATUS_PATH = path.join(ROOT_DIR, 'src/i18n/status.json');

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeJsonForScript(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

function upsertHeadTag(html, regex, replacement) {
  if (regex.test(html)) {
    return html.replace(regex, replacement);
  }
  return html.replace('</head>', `    ${replacement}\n  </head>`);
}

function buildOrgAndServiceSchemas(siteUrl, defaultOgImage, entry) {
  const addresses = [
    {
      '@type': 'PostalAddress',
      streetAddress: 'Boulevard Plaza Tower 1, Downtown Dubai',
      addressLocality: 'Dubai',
      addressCountry: 'AE',
    },
    {
      '@type': 'PostalAddress',
      streetAddress: 'IBDAA Tower, Al Olaya',
      addressLocality: 'Riyadh',
      addressCountry: 'SA',
    },
  ];

  const schemas = [
    {
      id: 'df-jsonld-org',
      data: {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        '@id': `${siteUrl}/#organization`,
        name: 'Digital Field.',
        alternateName: 'DF.',
        description:
          'A digital & intelligence consultancy connecting brand, content, media, search, technology, customer experience, and data into measurable commercial growth.',
        foundingDate: '2021',
        founder: { '@type': 'Person', name: 'Islam Helal' },
        url: siteUrl,
        logo: defaultOgImage,
        email: 'hello@digitalfield.co',
        address: addresses,
      },
    },
    {
      id: 'df-jsonld-firm',
      data: {
        '@context': 'https://schema.org',
        '@type': 'ProfessionalService',
        '@id': `${siteUrl}/#service-firm`,
        name: 'Digital Field.',
        alternateName: 'DF.',
        url: siteUrl,
        image: defaultOgImage,
        foundingDate: '2021',
        founder: { '@type': 'Person', name: 'Islam Helal' },
        email: 'hello@digitalfield.co',
        address: addresses,
        parentOrganization: { '@id': `${siteUrl}/#organization` },
      },
    },
  ];

  if (entry.breadcrumbs && entry.breadcrumbs.length > 0) {
    schemas.push({
      id: 'df-jsonld-breadcrumbs',
      data: {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: entry.breadcrumbs.map((crumb, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: crumb.name,
          item: `${siteUrl}${crumb.path}`,
        })),
      },
    });
  }

  if (entry.service) {
    schemas.push({
      id: 'df-jsonld-service',
      data: {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: entry.service.name,
        serviceType: entry.service.serviceType,
        description: entry.service.description,
        url: `${siteUrl}${entry.path}`,
        provider: {
          '@type': 'Organization',
          '@id': `${siteUrl}/#organization`,
          name: 'Digital Field.',
        },
        areaServed: ['United Arab Emirates', 'Saudi Arabia'],
      },
    });
  }

  return schemas;
}

function renderRouteHtml(baseHtml, siteUrl, defaultOgImage, entry, arabicCompletePaths, is404 = false) {
  const canonicalUrl = `${siteUrl}${entry.path === '/' ? '/' : entry.path}`;
  const titleEsc = escapeHtml(entry.title);
  const descEsc = escapeHtml(entry.description);
  const ogImgEsc = escapeHtml(defaultOgImage);
  const urlEsc = escapeHtml(canonicalUrl);

  const isArRoute = entry.path === '/ar' || entry.path.startsWith('/ar/');
  let out = baseHtml.replace(
    /<html\s+lang="[^"]*"(\s+dir="[^"]*")?/i,
    `<html lang="${isArRoute ? 'ar' : 'en'}" dir="${isArRoute ? 'rtl' : 'ltr'}"`
  );
  out = upsertHeadTag(out, /<title>[\s\S]*?<\/title>/i, `<title>${titleEsc}</title>`);
  out = upsertHeadTag(
    out,
    /<meta\s+name="description"[\s\S]*?>/i,
    `<meta name="description" content="${descEsc}" />`
  );
  out = upsertHeadTag(
    out,
    /<link\s+rel="canonical"[\s\S]*?>/i,
    `<link rel="canonical" href="${urlEsc}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+property="og:url"[\s\S]*?>/i,
    `<meta property="og:url" content="${urlEsc}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+property="og:title"[\s\S]*?>/i,
    `<meta property="og:title" content="${titleEsc}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+property="og:description"[\s\S]*?>/i,
    `<meta property="og:description" content="${descEsc}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+property="og:image"[\s\S]*?>/i,
    `<meta property="og:image" content="${ogImgEsc}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+name="twitter:title"[\s\S]*?>/i,
    `<meta name="twitter:title" content="${titleEsc}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+name="twitter:description"[\s\S]*?>/i,
    `<meta name="twitter:description" content="${descEsc}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+name="twitter:image"[\s\S]*?>/i,
    `<meta name="twitter:image" content="${ogImgEsc}" />`
  );

  // Clean previous injected blocks if rebuilding in-place
  out = out.replace(/<script\s+type="application\/ld\+json"\s+id="df-jsonld-[^"]*"[\s\S]*?<\/script>\s*/gi, '');
  out = out.replace(/<link\s+rel="alternate"\s+hreflang="[^"]*"[\s\S]*?>\s*/gi, '');
  out = out.replace(/<meta\s+name="robots"[\s\S]*?>\s*/gi, '');
  out = out.replace(/<noscript data-df-route-summary>[\s\S]*?<\/noscript>\s*/gi, '');

  if (entry.noIndex || is404) {
    out = out.replace(
      '</head>',
      `    <meta name="robots" content="noindex, nofollow, noarchive" />\n  </head>`
    );
  }

  // Only emit hreflang tags once the Arabic version of this route is flagged complete
  const normalizedBasePath = entry.path.startsWith('/ar')
    ? entry.path.replace(/^\/ar/, '') || '/'
    : entry.path;

  if (!is404 && !entry.noIndex && arabicCompletePaths.has(normalizedBasePath)) {
    const enUrl = `${siteUrl}${normalizedBasePath}`;
    const arUrl = `${siteUrl}/ar${normalizedBasePath === '/' ? '' : normalizedBasePath}`;
    const hreflangTags = [
      `<link rel="alternate" hreflang="en" href="${escapeHtml(enUrl)}" />`,
      `<link rel="alternate" hreflang="ar" href="${escapeHtml(arUrl)}" />`,
      `<link rel="alternate" hreflang="x-default" href="${escapeHtml(enUrl)}" />`,
    ].join('\n    ');
    out = out.replace('</head>', `    ${hreflangTags}\n  </head>`);
  }

  const schemas = buildOrgAndServiceSchemas(siteUrl, defaultOgImage, entry);
  const schemaTags = schemas
    .map(
      (item) =>
        `<script type="application/ld+json" id="${item.id}">${escapeJsonForScript(item.data)}</script>`
    )
    .join('\n    ');
  out = out.replace('</head>', `    ${schemaTags}\n  </head>`);

  const summaryBlock = `<noscript data-df-route-summary><main><h1>${titleEsc}</h1><p>${escapeHtml(
    entry.summary || entry.description
  )}</p><p><a href="${escapeHtml(siteUrl)}">Digital Field. (DF.)</a> — Dubai &amp; Riyadh · hello@digitalfield.co</p></main></noscript>`;
  out = out.replace('<div id="root"></div>', `${summaryBlock}\n    <div id="root"></div>`);

  return out;
}

function main() {
  if (!fs.existsSync(BASE_HTML_PATH)) {
    throw new Error('dist/index.html not found. Run vite build first.');
  }

  const baseHtml = fs.readFileSync(BASE_HTML_PATH, 'utf8');
  const routesConfig = JSON.parse(fs.readFileSync(ROUTES_DATA_PATH, 'utf8'));
  const siteUrl = routesConfig.siteUrl.replace(/\/$/, '');
  const defaultOgImage = routesConfig.defaultOgImage;

  const arabicCompletePaths = new Set();
  if (fs.existsSync(I18N_STATUS_PATH)) {
    try {
      const statusMap = JSON.parse(fs.readFileSync(I18N_STATUS_PATH, 'utf8'));
      for (const [routePath, state] of Object.entries(statusMap)) {
        if (state === 'complete') arabicCompletePaths.add(routePath);
      }
    } catch {
      // Ignore optional status parse failures
    }
  }

  for (const entry of routesConfig.routes) {
    const html = renderRouteHtml(baseHtml, siteUrl, defaultOgImage, entry, arabicCompletePaths);
    if (entry.path === '/') {
      fs.writeFileSync(BASE_HTML_PATH, html, 'utf8');
    } else {
      const rel = entry.path.replace(/^\/+/, '');
      const targetDir = path.join(DIST_DIR, rel);
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf8');
    }
  }

  // Write static 404.html fallback page
  const notFoundEntry = {
    path: '/404',
    title: 'Page Not Found | Digital Field. (DF.)',
    description: 'The requested route could not be found. Return to Digital Field.',
    summary: 'This path is outside the field. Return to Digital Field. homepage or services.',
    noIndex: true,
  };
  const html404 = renderRouteHtml(
    baseHtml,
    siteUrl,
    defaultOgImage,
    notFoundEntry,
    arabicCompletePaths,
    true
  );
  fs.writeFileSync(path.join(DIST_DIR, '404.html'), html404, 'utf8');

  console.log(
    `[build-static-routes] Generated static HTML head metadata for ${routesConfig.routes.length} routes + 404.html.`
  );
}

main();
