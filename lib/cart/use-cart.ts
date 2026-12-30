'use client';

import { useEffect, useMemo, useState } from 'react';
import { CartEntry, CartLine, CartProduct, CartSource, MAX_QTY, findProduct, toCartProduct } from '.';

function read(storageKey: string): CartEntry[] {
	try {
		const data = JSON.parse(localStorage.getItem(storageKey) ?? '[]');

		return Array.isArray(data)
			? data.filter((e) => typeof e?.key === 'string' && typeof e?.label === 'string' && e.qty > 0)
			: [];
	} catch {
		return [];
	}
}

/** Carrinho de uma campanha (um por página, para não misturar preços). */
export function useCart(campaign: string, products: CartSource[]) {
	const storageKey = `santarosa:cart:${campaign}`;
	const [entries, setEntries] = useState<CartEntry[] | null>(null); // null = ainda não leu
	const [removed, setRemoved] = useState<string[]>([]);
	const catalog = useMemo(() => products.map(toCartProduct), [products]);

	useEffect(() => setEntries(read(storageKey)), [storageKey]);

	useEffect(() => {
		if (!entries) return;

		try {
			localStorage.setItem(storageKey, JSON.stringify(entries));
		} catch {
			// Navegador sem armazenamento: o carrinho vale só enquanto a página estiver aberta.
		}
	}, [storageKey, entries]);

	// Tira do carrinho o que saiu do catálogo. Catálogo vazio não apaga nada.
	useEffect(() => {
		if (!entries || catalog.length === 0) return;

		const gone = entries.filter((e) => !findProduct(catalog, e));
		if (gone.length === 0) return;

		setRemoved(gone.map((e) => e.label));
		setEntries(entries.filter((e) => !gone.includes(e)));
	}, [catalog, entries]);

	const lines: CartLine[] = (entries ?? []).flatMap((e) => {
		const product = findProduct(catalog, e);

		return product ? [{ ...product, qty: e.qty }] : [];
	});

	const setQty = (product: CartProduct, qty: number) => {
		setEntries((current) => {
			const list = current ?? [];
			const index = list.findIndex((e) => e.key === product.key || e.label === product.label);
			const entry = { key: product.key, label: product.label, qty: Math.min(qty, MAX_QTY) };

			if (qty <= 0) return list.filter((_, i) => i !== index);
			if (index < 0) return [...list, entry];

			return list.map((e, i) => (i === index ? entry : e));
		});
	};

	const qtyOf = (product: CartSource) => {
		const { key } = toCartProduct(product);

		return lines.find((l) => l.key === key)?.qty ?? 0;
	};

	return {
		lines,
		removed,
		qtyOf,
		setQty,
		add: (product: CartSource) => setQty(toCartProduct(product), qtyOf(product) + 1),
		clear: () => setEntries([]),
		dismissRemoved: () => setRemoved([]),
	};
}

export type Cart = ReturnType<typeof useCart>;
