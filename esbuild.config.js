import { build } from 'esbuild';

await build({
  entryPoints: ['public/js/app.ts'],
  bundle: true,
  outfile: 'public/js/bundle.js',
  format: 'esm',
  platform: 'browser',
  sourcemap: true,
  minify: false,
});

console.log('Frontend built.');
