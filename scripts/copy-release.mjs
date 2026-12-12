// Copies the store zip out of the build folder, which every `npm run build` wipes,
// into a releases folder next to it: `npm run release`.
import fs from 'node:fs';
import path from 'node:path';

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const outDir =
  process.platform === 'linux'
    ? '/mnt/c/Users/CTEscalo/Documents/Projects/linkpause/dist-chrome'
    : path.resolve('dist-chrome');
const zipName = `linkpause-${pkg.version}-chrome.zip`;
const source = path.join(outDir, zipName);
const releasesDir = path.join(path.dirname(outDir), 'releases');

if (!fs.existsSync(source)) {
  console.error(`Zip not found: ${source}. Run "npm run zip" first.`);
  process.exit(1);
}
fs.mkdirSync(releasesDir, { recursive: true });
const target = path.join(releasesDir, zipName);
fs.copyFileSync(source, target);
console.log(`Release zip: ${target}`);
