// Regras do carrinho: o que é guardado, como os preços são somados e o texto enviado ao WhatsApp.

export interface CartSource {
	id: number | string;
	name: string;
	price: string;
	url: string;
	images?: string[];
	/** Só vem da API do Supabase; as APIs antigas (por arquivos) não enviam. */
	categoryPosition?: number;
	items?: { name: string; price: string }[];
}

export interface CartProduct {
	key: string;
	label: string;
	image: string;
	cents: number;
}

/** O que fica salvo no navegador. Preço e foto vêm sempre do catálogo atual. */
export interface CartEntry {
	key: string;
	label: string;
	qty: number;
}

export type CartLine = CartProduct & { qty: number };

export const MAX_QTY = 99;

/** "1.299,90" -> 129990 */
function toCents(price: string): number {
	const n = parseFloat(String(price ?? '').replace(/\./g, '').replace(',', '.'));

	return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

export function formatCents(cents: number): string {
	return 'R$ ' + (cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function toCartProduct(product: CartSource): CartProduct {
	const items = product.items ?? [];
	const fromDatabase = product.categoryPosition !== undefined;
	const names = items.map((i) => i.name).join(' + ');

	let label = product.name;
	if (items.length > 1) label = fromDatabase ? `${product.name} (${names})` : names;

	// No Supabase `price` já é o preço do kit; nos arquivos é só o do primeiro item.
	const cents = !fromDatabase && items.length > 1
		? items.reduce((sum, i) => sum + toCents(i.price), 0)
		: toCents(product.price);

	return {
		// O id das APIs antigas é a posição do arquivo, então muda quando entra produto novo.
		key: fromDatabase ? String(product.id) : label,
		label,
		image: product.images?.[0] ?? product.url,
		cents,
	};
}

export function findProduct(catalog: CartProduct[], entry: CartEntry): CartProduct | undefined {
	return catalog.find((p) => p.key === entry.key) ?? catalog.find((p) => p.label === entry.label);
}

export function totalCents(lines: CartLine[]): number {
	return lines.reduce((sum, l) => sum + l.cents * l.qty, 0);
}

export function buildMessage(intro: string, lines: CartLine[], customer: string, note: string): string {
	const rows = lines.map((l) => {
		if (!l.cents) return `${l.qty}x ${l.label} — preço a consultar`;

		const subtotal = l.qty > 1 ? ` (${formatCents(l.cents * l.qty)})` : '';

		return `${l.qty}x ${l.label} — ${formatCents(l.cents)}${subtotal}`;
	});

	const extra = [
		customer.trim() && `Nome: ${customer.trim()}`,
		note.trim() && `Observação: ${note.trim()}`,
	].filter(Boolean);

	return [intro, '', ...rows, '', `Total: ${formatCents(totalCents(lines))}`, ...extra].join('\n');
}
