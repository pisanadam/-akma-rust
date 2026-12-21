// Testler için sıkıştırılmamış derleme: modülleri window.__Y altında açar
import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') + '/';
const r = await esbuild.build({
  stdin: { contents: `
import * as items from './src/items.js'; import * as ents from './src/entities.js'; import * as loot from './src/loot.js';
import * as animals from './src/animals.js'; import * as building from './src/building.js'; import * as power from './src/power.js';
import * as icons from './src/icons.js'; import * as monuments from './src/monuments.js';
import * as profile from './src/profile.js'; import * as skins from './src/skins.js'; import * as progress from './src/progress.js'; import * as audio from './src/audio.js'; import * as saves from './src/saves.js'; import * as explosives from './src/explosives.js';
window.__Y = { ...profile, ...skins, ...progress, ...audio, ...saves, ...explosives, ...items, ...ents, ...loot, ...animals, ...building, ...power, ...icons, ...monuments };
import './src/main.js';`, resolveDir: R, sourcefile: 'test.js' },
  bundle: true, minify: false, format: 'iife', write: false, target: 'es2019', legalComments: 'none',
});
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
let html = fs.readFileSync(R + 'src/index.html', 'utf8');
html = html.replace('/*CSS*/', () => fs.readFileSync(R + 'src/style.css', 'utf8')).replace('//JS', () => js);
fs.mkdirSync(R + 'tests/out', { recursive: true });
fs.writeFileSync(R + 'tests/out/test.html', html);
console.log('test.html ok');
