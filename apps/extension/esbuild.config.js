// esbuild.config.js — bundles the extension into a single CJS file
// node-pty is kept external (native addon), ws is bundled
const esbuild = require('esbuild');

const watch = process.argv.includes('--watch');

/** @type {import('esbuild').BuildOptions} */
const options = {
  entryPoints: ['src/extension.ts'],
  bundle: true,
  outfile: 'out/extension.js',
  external: [
    'vscode',
    // node-pty has native .node addons — must stay external, installed on remote
    'node-pty',
  ],
  // ws, qrcode — bundled in (pure JS)
  format: 'cjs',
  platform: 'node',
  target: 'node18',
  sourcemap: true,
  minify: false,
  logLevel: 'info',
};

if (watch) {
  esbuild.context(options).then(ctx => {
    ctx.watch();
    console.log('Watching for changes...');
  });
} else {
  esbuild.build(options).catch(() => process.exit(1));
}
