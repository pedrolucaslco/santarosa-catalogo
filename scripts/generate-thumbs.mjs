// Gera as miniaturas das fotos que já estão no Supabase. Requer o ImageMagick (`magick`).
// Uso: node scripts/generate-thumbs.mjs          (só mostra o que falta)
//      node scripts/generate-thumbs.mjs --apply  (cria e envia; não altera as originais)
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const env = Object.fromEntries(
	readFileSync(new URL('../.env', import.meta.url), 'utf8')
		.split('\n')
		.map((line) => line.match(/^([A-Z_]+)=(.*)$/))
		.filter(Boolean)
		.map((m) => [m[1], m[2].trim().replace(/^["']|["']$/g, '')])
);
const base = `${env.SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object`;
const auth = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` };

async function list(prefix) {
	const files = [];

	for (let offset = 0; ; offset += 1000) {
		const response = await fetch(`${base}/list/products`, {
			method: 'POST',
			headers: { ...auth, 'Content-Type': 'application/json' },
			body: JSON.stringify({ prefix, limit: 1000, offset }),
		});

		if (!response.ok) throw new Error(`Listagem ${response.status}: ${await response.text()}`);

		const page = await response.json();
		files.push(...page.filter((f) => f.metadata));
		if (page.length < 1000) return files;
	}
}

const done = new Set((await list('thumbs')).map((f) => f.name));
const missing = (await list('')).filter((f) => !done.has(f.name));

console.log(`${missing.length} fotos sem miniatura.`);
if (!process.argv.includes('--apply')) process.exit(0);

let before = 0;
let after = 0;
let failed = 0;

for (const [i, file] of missing.entries()) {
	try {
		const source = await fetch(`${base}/authenticated/products/${encodeURIComponent(file.name)}`, { headers: auth });

		if (!source.ok) throw new Error(`download ${source.status}`);

		const original = Buffer.from(await source.arrayBuffer());
		const thumb = execFileSync('magick', ['-[0]', '-auto-orient', '-resize', '500x500>', '-strip', '-quality', '75', 'webp:-'], { input: original, maxBuffer: 20 * 1024 * 1024 });
		const response = await fetch(`${base}/products/thumbs/${encodeURIComponent(file.name)}`, {
			method: 'POST',
			headers: { ...auth, 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable' },
			body: thumb,
		});

		if (!response.ok) throw new Error(`envio ${response.status}: ${await response.text()}`);

		before += original.length;
		after += thumb.length;
	} catch (error) {
		failed++;
		console.error(file.name, error.message);
	}

	if ((i + 1) % 50 === 0) console.log(`${i + 1}/${missing.length}`);
}

console.log(`Originais ${(before / 1e6).toFixed(1)} MB -> miniaturas ${(after / 1e6).toFixed(1)} MB. Falhas: ${failed}.`);
