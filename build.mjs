import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const { SITE_URL, VERCEL_PROJECT_PRODUCTION_URL, VERCEL_URL, VERCEL_ENV } = process.env;
const domain = SITE_URL || (VERCEL_ENV === 'preview' ? VERCEL_URL : VERCEL_PROJECT_PRODUCTION_URL) || VERCEL_URL || VERCEL_PROJECT_PRODUCTION_URL;
if (!domain) throw Error('Habilite as variáveis de sistema da Vercel ou informe o domínio em SITE_URL.');
const origin = new URL(/^https?:\/\//i.test(domain) ? domain : 'https://' + domain).origin;
if (!origin.startsWith('https://')) throw Error('Use HTTPS para a URL da página.');
const image = 'cota-facil-santa-cruz-do-sul.jpg';
const hash = createHash('sha256').update(await readFile(image)).digest('hex').slice(0,10);
const file = 'cota-facil-' + hash + '.jpg';
const page = await readFile('index.html','utf8');
const html = page
  .replaceAll('content="/' + image + '"', 'content="' + origin + '/' + file + '"')
  .replace('<meta property="og:type"', '<meta property="og:url" content="' + origin + '/">\n<meta property="og:type"');
if (!html.includes('property="og:image" content="' + origin + '/' + file + '"')) throw Error('Verifique as tags de compartilhamento.');
await mkdir('dist', {recursive:true});
await copyFile(image, 'dist/' + file);
// Mantenha a página inicial leve para quem abre o link e para os leitores de prévias.
const assets = new Map();
const compact = html.replace(/data:(image\/webp|font\/woff2);base64,([a-zA-Z0-9+/=]+)/g, (_,mime,base64) => {
  const data = Buffer.from(base64, 'base64');
  const name = createHash('sha256').update(data).digest('hex').slice(0,14) + '.' + mime.split('/')[1];
  assets.set(name,data);
  return name;
});
for (const [name,data] of assets) await writeFile('dist/' + name, data);
await writeFile('dist/index.html', compact);
console.log('Prévia de compartilhamento configurada para ' + origin + '/');
