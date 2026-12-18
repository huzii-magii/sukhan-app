import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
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
      // Fills the offline file list and version into dist/sw.js.
      // Large photos in dist/assets/aistudio are not saved offline.
      {
        name: 'sukhan-offline-precache',
        apply: 'build',
        enforce: 'post',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const swPath = path.join(distDir, 'sw.js');
          if (!fs.existsSync(swPath)) {
            return;
          }
          const walk = (dir: string): string[] =>
            fs.readdirSync(dir, {withFileTypes: true}).flatMap((entry) => {
              const full = path.join(dir, entry.name);
              return entry.isDirectory() ? walk(full) : [full];
            });
          const toRel = (file: string) => path.relative(distDir, file).split(path.sep).join('/');
          const appFiles = walk(path.join(distDir, 'assets'))
            .map(toRel)
            .filter((rel) => !rel.startsWith('assets/aistudio/') && /\.(js|css|woff2|svg|png|webp)$/.test(rel));
          const iconFiles = walk(path.join(distDir, 'icons')).map(toRel);
          const precache = ['./', 'index.html', 'manifest.webmanifest', ...iconFiles, ...appFiles].sort();
          const hash = crypto.createHash('sha1');
          for (const rel of precache) {
            const file = path.join(distDir, rel === './' ? 'index.html' : rel);
            hash.update(rel).update(fs.readFileSync(file));
          }
          const version = hash.digest('hex').slice(0, 10);
          const source = fs
            .readFileSync(swPath, 'utf8')
            .replace("/*VERSION*/ 'dev'", JSON.stringify(version))
            .replace('/*PRECACHE*/ []', JSON.stringify(precache));
          fs.writeFileSync(swPath, source);
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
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
