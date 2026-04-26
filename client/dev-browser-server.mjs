import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
import { transform } from 'sucrase';

const clientDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(clientDir, '..');
const srcDir = path.join(clientDir, 'src');
const nodeModulesDir = path.join(rootDir, 'node_modules');

const port = Number(process.env.CLIENT_PORT || 5173);
const apiUrl = process.env.CLIENT_API_URL || 'http://localhost:5000/api';
const socketUrl = process.env.CLIENT_SOCKET_URL || 'http://localhost:5000';

const vendorFiles = new Map([
  ['/vendor/react.development.js', path.join(nodeModulesDir, 'react/umd/react.development.js')],
  ['/vendor/react-dom.development.js', path.join(nodeModulesDir, 'react-dom/umd/react-dom.development.js')],
  ['/vendor/react-router.development.js', path.join(nodeModulesDir, 'react-router/dist/umd/react-router.development.js')],
  ['/vendor/remix-router.umd.js', path.join(nodeModulesDir, '@remix-run/router/dist/router.umd.js')],
  ['/vendor/react-router-dom.development.js', path.join(nodeModulesDir, 'react-router-dom/dist/umd/react-router-dom.development.js')],
  ['/vendor/socket.io.js', path.join(nodeModulesDir, 'socket.io-client/dist/socket.io.js')],
  ['/vendor/lucide-react.js', path.join(nodeModulesDir, 'lucide-react/dist/umd/lucide-react.js')]
]);

const reactNamedExports = [
  'Children',
  'Component',
  'Fragment',
  'PureComponent',
  'StrictMode',
  'Suspense',
  'cloneElement',
  'createContext',
  'createElement',
  'createFactory',
  'createRef',
  'forwardRef',
  'isValidElement',
  'lazy',
  'memo',
  'startTransition',
  'useCallback',
  'useContext',
  'useDebugValue',
  'useDeferredValue',
  'useEffect',
  'useId',
  'useImperativeHandle',
  'useInsertionEffect',
  'useLayoutEffect',
  'useMemo',
  'useReducer',
  'useRef',
  'useState',
  'useSyncExternalStore',
  'useTransition'
];

const reactDomNamedExports = ['createRoot', 'hydrateRoot'];

const reactRouterDomNamedExports = [
  'BrowserRouter',
  'Link',
  'NavLink',
  'Navigate',
  'Outlet',
  'Route',
  'Routes',
  'ScrollRestoration',
  'createBrowserRouter',
  'createHashRouter',
  'createMemoryRouter',
  'createPath',
  'createRoutesFromChildren',
  'createRoutesFromElements',
  'generatePath',
  'isRouteErrorResponse',
  'matchPath',
  'matchRoutes',
  'parsePath',
  'redirect',
  'renderMatches',
  'resolvePath',
  'useActionData',
  'useAsyncError',
  'useAsyncValue',
  'useBeforeUnload',
  'useBlocker',
  'useFetcher',
  'useFetchers',
  'useFormAction',
  'useHref',
  'useInRouterContext',
  'useLinkClickHandler',
  'useLoaderData',
  'useLocation',
  'useMatch',
  'useMatches',
  'useNavigate',
  'useNavigation',
  'useNavigationType',
  'useOutlet',
  'useOutletContext',
  'useParams',
  'useResolvedPath',
  'useRevalidator',
  'useRouteError',
  'useRouteLoaderData',
  'useRoutes',
  'useSearchParams'
];

const lucideIconNames = [
  'ArrowRight',
  'Bell',
  'BookOpen',
  'CalendarCheck2',
  'CalendarClock',
  'CalendarDays',
  'Camera',
  'Check',
  'CheckCircle2',
  'ChevronRight',
  'ClipboardList',
  'Clock3',
  'CreditCard',
  'Drill',
  'Filter',
  'Heart',
  'Home',
  'ImagePlus',
  'LampDesk',
  'LayoutDashboard',
  'LocateFixed',
  'Lock',
  'LogOut',
  'Mail',
  'MapPin',
  'MessageCircle',
  'MessageSquare',
  'Menu',
  'Microwave',
  'PencilLine',
  'Phone',
  'Plus',
  'PlusCircle',
  'ReceiptText',
  'Save',
  'Search',
  'SendHorizontal',
  'Shield',
  'ShieldCheck',
  'Sofa',
  'Sparkles',
  'Speaker',
  'Star',
  'Trash2',
  'Truck',
  'UserCircle2',
  'UserRound',
  'Users',
  'Wallet',
  'Wrench',
  'X'
];

function buildGlobalModule(globalName, namedExports) {
  const lines = [`const source = globalThis.${globalName};`, 'export default source;'];
  for (const name of namedExports) {
    lines.push(`export const ${name} = source.${name};`);
  }
  return lines.join('\n');
}

const virtualModules = new Map([
  ['/virtual/react.js', buildGlobalModule('React', reactNamedExports)],
  [
    '/virtual/react-jsx-runtime.js',
    [
      'const React = globalThis.React;',
      'const jsx = (type, props, key) => React.createElement(type, { ...(props || {}), key });',
      'const jsxs = jsx;',
      'const jsxDEV = jsx;',
      'export { jsx, jsxs, jsxDEV };',
      'export const Fragment = React.Fragment;',
      'export default { jsx, jsxs, jsxDEV, Fragment };'
    ].join('\n')
  ],
  ['/virtual/react-jsx-dev-runtime.js', [
    'const React = globalThis.React;',
    'const jsx = (type, props, key) => React.createElement(type, { ...(props || {}), key });',
    'const jsxs = jsx;',
    'const jsxDEV = jsx;',
    'export { jsx, jsxs, jsxDEV };',
    'export const Fragment = React.Fragment;',
    'export default { jsx, jsxs, jsxDEV, Fragment };'
  ].join('\n')],
  ['/virtual/react-dom-client.js', buildGlobalModule('ReactDOM', reactDomNamedExports)],
  ['/virtual/react-router-dom.js', buildGlobalModule('ReactRouterDOM', reactRouterDomNamedExports)],
  ['/virtual/socket.io-client.js', 'const io = globalThis.io;\nexport { io };\nexport default io;'],
  ['/virtual/lucide-react.js', [
    'const icons = globalThis.LucideReact;',
    ...lucideIconNames.map(name => `export const ${name} = icons.${name};`),
    'export default icons;'
  ].join('\n')]
]);

const importMap = {
  imports: {
    react: '/virtual/react.js',
    'react/jsx-runtime': '/virtual/react-jsx-runtime.js',
    'react/jsx-dev-runtime': '/virtual/react-jsx-dev-runtime.js',
    'react-dom/client': '/virtual/react-dom-client.js',
    'react-router-dom': '/virtual/react-router-dom.js',
    'socket.io-client': '/virtual/socket.io-client.js',
    'lucide-react': '/virtual/lucide-react.js'
  }
};

async function compileTailwindCss() {
  const configModule = await import(pathToFileURL(path.join(clientDir, 'tailwind.config.js')).href);
  const tailwindConfig = configModule.default || configModule;
  const inputCss = await readFile(path.join(srcDir, 'index.css'), 'utf8');

  try {
    const result = await postcss([tailwindcss(tailwindConfig), autoprefixer]).process(inputCss, {
      from: path.join(srcDir, 'index.css')
    });
    return result.css;
  } catch (error) {
    console.warn('Tailwind compilation failed, serving raw CSS instead.');
    console.warn(error);
    return inputCss;
  }
}

function buildHtml() {
  return `
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Rentify</title>
    <meta
      name="description"
      content="Rentify is a peer-to-peer rental marketplace for household items, tools, electronics, and more."
    />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700&family=Manrope:wght@400;500;600;700;800&display=swap"
      rel="stylesheet"
    />
    <link rel="stylesheet" href="/styles.css" />
    <script type="importmap">
${JSON.stringify(importMap, null, 2)}
    </script>
  </head>
  <body>
    <div id="root"></div>
    <script src="/vendor/react.development.js"></script>
    <script src="/vendor/react-dom.development.js"></script>
    <script src="/vendor/remix-router.umd.js"></script>
    <script src="/vendor/react-router.development.js"></script>
    <script src="/vendor/react-router-dom.development.js"></script>
    <script>window.react = window.React;</script>
    <script src="/vendor/socket.io.js"></script>
    <script src="/vendor/lucide-react.js"></script>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
`.trimStart();
}

function transformClientSource(sourcePath, source) {
  const rewritten = source
    .replace(/import\.meta\.env\.VITE_API_URL/g, JSON.stringify(apiUrl))
    .replace(/import\.meta\.env\.VITE_SOCKET_URL/g, JSON.stringify(socketUrl))
    .replace(/^\s*import\s+['"]\.\/index\.css['"];\s*$/gm, '');

  const { code } = transform(rewritten, {
    transforms: ['jsx'],
    jsxRuntime: 'automatic',
    production: true,
    filePath: sourcePath
  });

  return code;
}

function sendText(res, statusCode, contentType, body) {
  res.writeHead(statusCode, {
    'Content-Type': `${contentType}; charset=utf-8`,
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

async function sendFile(res, filePath, contentType) {
  const contents = await readFile(filePath);
  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': 'no-store'
  });
  res.end(contents);
}

const stylesCss = await compileTailwindCss();
const html = buildHtml();

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    const pathname = decodeURIComponent(url.pathname);

    if (pathname === '/' || pathname === '/index.html') {
      sendText(res, 200, 'text/html', html);
      return;
    }

    if (pathname === '/styles.css') {
      sendText(res, 200, 'text/css', stylesCss);
      return;
    }

    if (vendorFiles.has(pathname)) {
      await sendFile(res, vendorFiles.get(pathname), 'application/javascript');
      return;
    }

    if (pathname.startsWith('/virtual/')) {
      const source = virtualModules.get(pathname);
      if (!source) {
        sendText(res, 404, 'text/plain', 'Not found');
        return;
      }

      sendText(res, 200, 'application/javascript', source);
      return;
    }

    if (pathname.startsWith('/src/')) {
      const relative = pathname.slice('/src/'.length);
      const filePath = path.join(srcDir, relative);
      const source = await readFile(filePath, 'utf8');
      const code = transformClientSource(filePath, source);
      sendText(res, 200, 'application/javascript', code);
      return;
    }

    sendText(res, 404, 'text/plain', 'Not found');
  } catch (error) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(error instanceof Error ? `${error.name}: ${error.message}` : String(error));
  }
});

globalThis.__rentifyBrowserServer = server;
globalThis.__rentifyBrowserKeepAlive = setInterval(() => {
  if (server.listening) {
    // Keep the module and server instance strongly rooted for the dev session.
    void stylesCss;
  }
}, 60_000);

server.listen(port, () => {
  console.log(`Rentify browser UI running on http://localhost:${port}`);
  console.log(`Using API at ${apiUrl}`);
});
