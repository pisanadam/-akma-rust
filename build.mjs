import * as esbuild from 'esbuild';
import fs from 'fs';

const r = await esbuild.build({
  entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife',
  write: false, target: 'es2019', legalComments: 'none',
});
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = fs.readFileSync('src/style.css', 'utf8');
let html = fs.readFileSync('src/index.html', 'utf8');
html = html.replace('/*CSS*/', () => css).replace('//JS', () => js);
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/index.html', html);
fs.mkdirSync('android/app/src/main/assets', { recursive: true });
fs.writeFileSync('android/app/src/main/assets/index.html', html);
console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
