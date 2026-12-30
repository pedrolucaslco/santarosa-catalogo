import { notFound, redirect } from 'next/navigation';
import { CollectionCatalog } from '@/components/collection-catalog';
import { toBanner, type BannerRow } from '@/lib/catalog/banner';
import { catalogConfigured, eq, select } from '@/lib/catalog/db';
import { getCollectionProducts } from '@/lib/catalog/public';
import { computeStatus } from '@/lib/catalog/status';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Página pública das coleções criadas no admin. Rotas próprias (/black, /liquida) têm prioridade sobre esta.
export default async function CollectionPage({ params: { slug } }: { params: { slug: string } }) {
	if (slug === 'catalogo') redirect('/'); // o catálogo principal é a home
	if (!/^[a-z0-9-]+$/.test(slug) || !catalogConfigured()) notFound();

	const [collection] = await select<BannerRow & { name: string; active: boolean; starts_on: string | null; ends_on: string | null }>(
		`catalog_collections?slug=${eq(slug)}&select=*&limit=1`
	);

	if (!collection) notFound();

	const status = computeStatus(collection);

	if (status.status !== 'running') {
		return (
			<main className="flex min-h-screen w-full flex-col items-center justify-center bg-[#f8f3f1] px-6 text-center">
				<h1 className="text-2xl font-bold text-red-950">{status.title}</h1>
				<p className="mt-2 text-base font-medium text-stone-600">{status.message}</p>
			</main>
		);
	}

	const products = (await getCollectionProducts(slug)) ?? [];

	return <CollectionCatalog slug={slug} name={collection.name} banner={toBanner(collection)} products={products} />;
}
