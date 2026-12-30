'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ChevronUp, Search, ShoppingBag } from 'lucide-react';
import { Cart } from '@/components/cart/cart';
import { CollectionBanner } from '@/components/collection-banner';
import { ProductGallery } from '@/components/product-gallery';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useCart } from '@/lib/cart/use-cart';
import type { Banner, PublicProduct } from '@/lib/catalog/types';

const WHATSAPP = '558488094714';

export function CollectionCatalog({ slug, name, banner, products }: { slug: string; name: string; banner: Banner; products: PublicProduct[] }) {
	const [search, setSearch] = useState('');
	const cart = useCart(slug, products);
	const term = search.trim().toLowerCase();

	const found = products.filter((p) =>
		p.items.map((i) => `${i.name} ${i.notes} ${i.price}`).concat(p.name).join(' ').toLowerCase().includes(term)
	);

	const byCategory = new Map<string, PublicProduct[]>();
	for (const product of found) {
		const category = product.category || 'Mais opções';

		byCategory.set(category, [...(byCategory.get(category) ?? []), product]);
	}

	const groups = Array.from(byCategory).sort(
		([a, x], [b, y]) => x[0].categoryPosition - y[0].categoryPosition || a.localeCompare(b)
	);

	return (
		<main className="min-h-screen w-full bg-[#f8f3f1] pb-24 text-stone-950">
			<Cart cart={cart} whatsapp={WHATSAPP} intro={`Olá! Gostaria de fazer um pedido da coleção ${name}:`} />

			<div className="fixed bottom-4 right-4 z-50">
				<Button size="icon" aria-label="Voltar ao topo" className="size-11 rounded-full bg-red-950 shadow-lg hover:bg-red-900" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
					<ChevronUp className="h-5 w-5" />
				</Button>
			</div>

			<header className="sticky top-0 z-40 border-b border-red-950/10 bg-[#f8f3f1]/95 px-4 py-3 backdrop-blur md:px-8 lg:px-16">
				<div className="relative mx-auto w-full max-w-7xl">
					<Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
					<Input type="search" aria-label="Buscar semijoia" placeholder="Buscar semijoia" value={search} onChange={(e) => setSearch(e.target.value)}
						className="h-11 w-full rounded-full border-stone-200 bg-white pl-10 pr-4 text-base shadow-sm focus-visible:ring-red-950" />
				</div>
			</header>

			<div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 pt-4 md:px-8 lg:px-16">
				<CollectionBanner banner={banner} name={name}>
					<section className="flex flex-col items-center gap-3 rounded-lg bg-[#EBE7DE] p-8 text-center shadow-sm">
						<Image src="/logo-h.svg" alt="Santa Rosa" width={400} height={90} className="h-auto w-64 sm:w-80" priority unoptimized />
						<div className="h-px w-20 bg-[#875F53]/20" />
						<h1 className="text-2xl font-semibold text-[#875F53]">{name}</h1>
						<p className="text-base font-light italic text-[#875F53] [font-family:var(--font-playfair)]">
							Banhadas a ouro 18K, hipoalergênicas e com garantia
						</p>
					</section>
				</CollectionBanner>

				{groups.map(([category, list]) => (
					<section key={category} className="flex flex-col gap-3">
						<h2 className="sticky top-[69px] z-30 -mx-4 border-y border-red-950/10 bg-[#f8f3f1]/95 px-4 py-3 text-lg font-semibold text-red-950 backdrop-blur md:mx-0 md:rounded-lg md:border md:bg-white/95">
							{category.replace(/^\d+\.\s*/, '')}
						</h2>
						<div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
							{list.map((product) => (
								<Card key={product.id} className="flex min-w-0 flex-col overflow-hidden rounded-lg border-red-950/10 bg-white shadow-sm">
									<div className="bg-stone-100">
										<ProductGallery images={product.images.length ? product.images : [product.url]} alt={product.name} />
									</div>
									<CardContent className="flex flex-grow flex-col divide-y divide-stone-100 p-3">
										{product.items.map((item, index) => (
											<div key={index} className="flex min-w-0 flex-col gap-1 py-2 first:pt-0 last:pb-0">
												<h3 className="break-words text-sm font-semibold leading-snug text-stone-900">{item.name}</h3>
												{item.notes ? <p className="text-xs leading-snug text-stone-500">{item.notes}</p> : null}
												{item.isDePor ? <p className="text-sm text-stone-500 line-through">De: R${item.priceFrom}</p> : null}
												<p className="text-lg font-bold leading-tight text-red-950">R${item.price}</p>
											</div>
										))}
									</CardContent>
									<CardFooter className="p-3 pt-0">
										<Button className="h-10 w-full rounded-lg bg-emerald-600 text-sm font-semibold hover:bg-emerald-700" onClick={() => cart.add(product)}>
											<ShoppingBag className="mr-2 h-4 w-4 shrink-0" />
											{cart.qtyOf(product) ? `Adicionar (${cart.qtyOf(product)})` : 'Adicionar'}
										</Button>
									</CardFooter>
								</Card>
							))}
						</div>
					</section>
				))}

				{groups.length === 0 && (
					<p className="rounded-lg bg-white px-4 py-10 text-center text-sm text-stone-500 shadow-sm">
						{term ? 'Nenhum produto encontrado.' : 'Esta coleção ainda não tem produtos.'}
					</p>
				)}
			</div>

			<p className="py-8 text-center text-sm text-stone-500">© 2025 Santa Rosa Acessórios</p>
		</main>
	);
}
