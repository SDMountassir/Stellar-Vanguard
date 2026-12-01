import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const builtAt = new Date().toISOString();
  const buildId =
    mode === 'development'
      ? 'dev'
      : `sv-${builtAt.replace(/[-:TZ.]/g, '').slice(0, 14)}`;

  const versionPayload = JSON.stringify(
    {
      appName: 'Stellar Vanguard',
      buildId,
      builtAt,
    },
    null,
    2
  );

  return {
    define: {
      __APP_BUILD_ID__: JSON.stringify(buildId),
      __APP_BUILT_AT__: JSON.stringify(builtAt),
    },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        manifest: {
          id: '/',
          name: 'Stellar Vanguard',
          short_name: 'Vanguard',
          description: 'Simulateur spatial de carrière, construction de vaisseaux, colonie planétaire et station orbitale.',
          theme_color: '#0B0E17',
          background_color: '#0B0E17',
          display: 'standalone',
          orientation: 'portrait',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,woff,woff2}'],
          globIgnores: ['**/__drive_export/**', '**/__offline_export/**', '**/version.json'],
          navigateFallback: null,
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: /\/version\.json(\?.*)?$/i,
              handler: 'NetworkOnly',
            },
            {
              urlPattern: ({ request }) => request.mode === 'navigate',
              handler: 'NetworkFirst',
              options: {
                cacheName: 'pages-cache',
                networkTimeoutSeconds: 3,
                cacheableResponse: {
                  statuses: [200],
                },
              },
            },
            {
              urlPattern: /\/src\/assets\/images\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'local-artwork-cache',
                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'classic',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Emits version.json so ZimaOS / LAN HTTP deployments detect offline updates without HTTPS
      {
        name: 'offline-version-manifest',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          if (!fs.existsSync(distDir)) return;
          fs.writeFileSync(path.resolve(distDir, 'version.json'), versionPayload, 'utf-8');
        },
        configureServer(server) {
          server.middlewares.use('/version.json', (_req, res) => {
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            res.end(versionPayload);
          });
        },
      },
      // Generates both:
      // 1) dist/__drive_export/standalone.html (lightweight for Google Drive / Apps Script)
      // 2) dist/__offline_export/stellar-vanguard-standalone.html (100% self-contained single HTML
      //    with all artwork images + icons embedded as base64 and zero external links)
      {
        name: 'drive-webapp-export',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          const indexHtmlPath = path.resolve(distDir, 'index.html');
          if (!fs.existsSync(indexHtmlPath)) return;

          const baseHtml = fs.readFileSync(indexHtmlPath, 'utf-8');

          const inlineAssets = (sourceHtml: string, embedArtworkAndStripExternal: boolean): string => {
            let html = sourceHtml;

            // Inline built stylesheets
            html = html.replace(
              /<link\s+[^>]*rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/gi,
              (_match, href: string) => {
                const cssPath = path.resolve(distDir, href.replace(/^\//, ''));
                if (!fs.existsSync(cssPath)) return '';
                const css = fs.readFileSync(cssPath, 'utf-8').replace(/<\/style/gi, '<\\/style');
                return `<style>${css}</style>`;
              }
            );

            // Extract and inline built JS module right before </body> for maximum browser/WebView compatibility
            let inlinedScriptBlock = '';
            html = html.replace(
              /<script\s+[^>]*type="module"[^>]*src="(\/assets\/[^"]+\.js)"[^>]*><\/script>/gi,
              (_match, src: string) => {
                const jsPath = path.resolve(distDir, src.replace(/^\//, ''));
                if (!fs.existsSync(jsPath)) return '';
                let js = fs.readFileSync(jsPath, 'utf-8');

                if (embedArtworkAndStripExternal) {
                  const imagesDir = path.resolve(__dirname, 'src/assets/images');
                  if (fs.existsSync(imagesDir)) {
                    for (const fileName of fs.readdirSync(imagesDir)) {
                      const ext = path.extname(fileName).toLowerCase();
                      const mime =
                        ext === '.jpg' || ext === '.jpeg'
                          ? 'image/jpeg'
                          : ext === '.png'
                          ? 'image/png'
                          : ext === '.webp'
                          ? 'image/webp'
                          : ext === '.svg'
                          ? 'image/svg+xml'
                          : null;
                      if (!mime) continue;
                      const fullPath = path.resolve(imagesDir, fileName);
                      const dataUri = `data:${mime};base64,${fs.readFileSync(fullPath).toString('base64')}`;
                      js = js.split(`/src/assets/images/${fileName}`).join(dataUri);
                    }
                  }
                }

                js = js.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
                const standaloneBoot = embedArtworkAndStripExternal
                  ? '<script>window.__STELLAR_STANDALONE__=true;</script>'
                  : '';
                inlinedScriptBlock = `${standaloneBoot}<script type="module">${js}</script>`;
                return '';
              }
            );

            if (inlinedScriptBlock) {
              html = html.replace(/<\/body>/i, () => `${inlinedScriptBlock}\n  </body>`);
            }

            // Strip PWA service worker registration script for standalone/Apps Script hosting
            html = html.replace(
              /<script[^>]*id="vite-plugin-pwa:register-sw"[^>]*><\/script>/gi,
              ''
            );

            if (embedArtworkAndStripExternal) {
              // Remove external Google Fonts links and manifest link for 100% offline zero-network boot
              html = html.replace(/<link[^>]*fonts\.googleapis\.com[^>]*>/gi, '');
              html = html.replace(/<link[^>]*fonts\.gstatic\.com[^>]*>/gi, '');
              html = html.replace(/<link[^>]*rel="manifest"[^>]*>/gi, '');

              // Inline favicon SVG and Apple touch icon PNG
              const iconSvgPath = path.resolve(__dirname, 'public/icon.svg');
              if (fs.existsSync(iconSvgPath)) {
                const svgDataUri = `data:image/svg+xml;base64,${fs.readFileSync(iconSvgPath).toString('base64')}`;
                html = html.replace(/href="\/icon\.svg"/gi, `href="${svgDataUri}"`);
              }
              const appleIconPath = path.resolve(__dirname, 'public/apple-touch-icon.png');
              if (fs.existsSync(appleIconPath)) {
                const pngDataUri = `data:image/png;base64,${fs.readFileSync(appleIconPath).toString('base64')}`;
                html = html.replace(/href="\/apple-touch-icon\.png"/gi, `href="${pngDataUri}"`);
              }
            }

            return html;
          };

          const driveExportDir = path.resolve(distDir, '__drive_export');
          fs.mkdirSync(driveExportDir, {recursive: true});
          fs.writeFileSync(
            path.resolve(driveExportDir, 'standalone.html'),
            inlineAssets(baseHtml, false),
            'utf-8'
          );
          fs.writeFileSync(path.resolve(driveExportDir, 'version.json'), versionPayload, 'utf-8');

          const offlineExportDir = path.resolve(distDir, '__offline_export');
          fs.mkdirSync(offlineExportDir, {recursive: true});
          fs.writeFileSync(
            path.resolve(offlineExportDir, 'stellar-vanguard-standalone.html'),
            inlineAssets(baseHtml, true),
            'utf-8'
          );
          fs.writeFileSync(path.resolve(offlineExportDir, 'version.json'), versionPayload, 'utf-8');
        },
        configureServer(server) {
          server.middlewares.use('/__drive_export/standalone.html', (_req, res, next) => {
            const standalonePath = path.resolve(__dirname, 'dist/__drive_export/standalone.html');
            if (fs.existsSync(standalonePath)) {
              res.setHeader('Content-Type', 'text/html; charset=utf-8');
              res.setHeader('Cache-Control', 'no-store');
              res.end(fs.readFileSync(standalonePath));
              return;
            }
            next();
          });
          server.middlewares.use('/__drive_export/version.json', (_req, res) => {
            const standaloneVer = path.resolve(__dirname, 'dist/__drive_export/version.json');
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            if (fs.existsSync(standaloneVer)) {
              res.end(fs.readFileSync(standaloneVer));
              return;
            }
            res.end(versionPayload);
          });
          server.middlewares.use('/__offline_export/stellar-vanguard-standalone.html', (_req, res, next) => {
            const offlinePath = path.resolve(
              __dirname,
              'dist/__offline_export/stellar-vanguard-standalone.html'
            );
            if (fs.existsSync(offlinePath)) {
              res.setHeader('Content-Type', 'text/html; charset=utf-8');
              res.setHeader('Cache-Control', 'no-store');
              res.end(fs.readFileSync(offlinePath));
              return;
            }
            next();
          });
          server.middlewares.use('/__offline_export/version.json', (_req, res) => {
            const offlineVer = path.resolve(__dirname, 'dist/__offline_export/version.json');
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            if (fs.existsSync(offlineVer)) {
              res.end(fs.readFileSync(offlineVer));
              return;
            }
            res.end(versionPayload);
          });
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
