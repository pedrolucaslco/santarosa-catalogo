'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Eye, EyeOff, Images, LayoutGrid, List, Loader2, Package, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { AdminProduct, ProductKind } from '@/lib/catalog/types';
import { originalOnError, thumbUrl } from '@/lib/catalog/thumb';
import { BulkBar } from './BulkBar';
import { StatusMessage, Spinner } from './Message';
import { ProductEditor } from './ProductEditor';
import { ProductMenu } from './ProductMenu';
import { btn, btnPrimary, field, fieldBase, iconBtn, money } from './ui';
import type { CatalogApi } from './useCatalog';

const PAGE = 100;

export function ProdutosSection({ api }: { api: CatalogApi }) {
	const { data, loading, pending, message } = api;
	const [search, setSearch] = useState('');
	const [collection, setCollection] = useState('all');
	const [category, setCategory] = useState('all'); // 'all' | 'more' (Mais opções) | id
	const [status, setStatus] = useState<'all' | 'active' | 'hidden'>('all');
	const [limit, setLimit] = useState(PAGE);
	const [view, setView] = useState<'grid' | 'list'>('grid');

	useEffect(() => {
		if (localStorage.getItem('admin-products-view') === 'list') setView('list');
	}, []);

	const changeView = (v: 'grid' | 'list') => {
		setView(v);
		localStorage.setItem('admin-products-view', v);
	};
	const [editing, setEditing] = useState<{ product: AdminProduct | null; kind: ProductKind } | null>(null);

	// Seleção para ações em lote (continua valendo ao trocar os filtros).
	const [selected, setSelected] = useState<Set<string>>(new Set());

	const select = (ids: string[], on: boolean) =>
		setSelected((current) => {
			const next = new Set(current);

			ids.forEach((id) => (on ? next.add(id) : next.delete(id)));

			return next;
		});

	// Depois de duplicar, abre a cópia no editor assim que ela chega na lista.
	const idsBeforeCopy = useRef<Set<string> | null>(null);

	useEffect(() => {
		const before = idsBeforeCopy.current;
		const copy = before && data.products.find((p) => !before.has(p.id));

		if (!copy) return;

		idsBeforeCopy.current = null;
		setEditing({ product: copy, kind: copy.kind });
	}, [data.products]);

	const duplicate = async (p: AdminProduct) => {
		if (idsBeforeCopy.current) return; // evita cópia repetida por clique duplo

		idsBeforeCopy.current = new Set(data.products.map((x) => x.id));

		const ok = await api.call('POST', '/api/admin/products', { duplicateOf: p.id }, 'Cópia criada. Ela está oculta até você reativar.');

		if (!ok) idsBeforeCopy.current = null;
	};

	const collectionName = (id: string) => data.collections.find((c) => c.id === id)?.name ?? '?';
	/** Sem categoria o produto aparece em "Mais opções" na página. */
	const categoryName = (id: string | null) => data.categories.find((c) => c.id === id)?.name ?? 'Mais opções';

	const filtered = useMemo(() => {
		const q = search.trim().toLowerCase();

		return data.products.filter((p) => {
			if (q && !p.name.toLowerCase().includes(q) && !p.notes.toLowerCase().includes(q)) return false;
			if (status === 'active' && !p.active) return false;
			if (status === 'hidden' && p.active) return false;
			if (collection === 'none') return p.links.length === 0;
			if (collection === 'all' && category === 'all') return true;

			// Coleção e categoria precisam bater no mesmo vínculo.
			return p.links.some(
				(l) =>
					(collection === 'all' || l.collectionId === collection) &&
					(category === 'all' || (category === 'more' ? !l.categoryId : l.categoryId === category))
			);
		});
	}, [data.products, search, collection, category, status]);

	// Só conta o que ainda existe (um produto excluído sai da seleção).
	const selectedIds = data.products.filter((p) => selected.has(p.id)).map((p) => p.id);
	const hiddenSelected = selectedIds.length - filtered.filter((p) => selected.has(p.id)).length;
	const allSelected = filtered.length > 0 && filtered.every((p) => selected.has(p.id));

	const selectAll = (
		<input
			type="checkbox"
			className="h-4 w-4 accent-red-950"
			checked={allSelected}
			onChange={(e) => select(filtered.map((p) => p.id), e.target.checked)}
		/>
	);

	const toInput = (p: AdminProduct, active: boolean) => ({
		kind: p.kind,
		name: p.name,
		notes: p.notes,
		price: p.price,
		priceFrom: p.priceFrom,
		active,
		images: p.images.map((i) => i.path),
		items: p.items,
		links: p.links,
	});

	const toggle = (p: AdminProduct) =>
		void api.call('PATCH', '/api/admin/products', { id: p.id, product: toInput(p, !p.active) }, p.active ? 'Produto ocultado.' : 'Produto reativado.');

	const remove = (p: AdminProduct) => {
		if (!window.confirm(`Excluir "${p.name}"? Isso apaga o produto e a foto. Para só esconder, use o olho.`)) return;

		void api.call('DELETE', '/api/admin/products', { id: p.id }, 'Produto excluído.');
	};

	return (
		<div className="flex flex-col gap-5">
			<header className="flex flex-wrap items-start justify-between gap-3">
				<div>
					<h1 className="text-2xl font-semibold">Produtos</h1>
					<p className="text-sm text-stone-600">Produtos e kits de todas as coleções. {data.products.length} no total.</p>
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<span className="flex items-center gap-1.5 text-xs text-stone-500" aria-live="polite">
						{pending > 0 && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
					</span>
					<button type="button" onClick={() => setEditing({ product: null, kind: 'kit' })} className={btn}>
						<Package className="h-4 w-4" /> Novo kit
					</button>
					<button type="button" onClick={() => setEditing({ product: null, kind: 'product' })} className={btnPrimary}>
						<Plus className="h-4 w-4" /> Novo produto
					</button>
				</div>
			</header>

			<div className="flex flex-wrap gap-2">
				<div className="relative min-w-[220px] flex-1">
					<Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
					<input className={`${field} pl-9`} placeholder="Buscar por nome ou observação" value={search} onChange={(e) => { setSearch(e.target.value); setLimit(PAGE); }} />
				</div>
				<select aria-label="Coleção" className={`${fieldBase} w-auto`} value={collection} onChange={(e) => { setCollection(e.target.value); setCategory('all'); setLimit(PAGE); }}>
					<option value="all">Todas as coleções</option>
					{data.collections.map((c) => (
						<option key={c.id} value={c.id}>{c.name}</option>
					))}
					<option value="none">Sem coleção</option>
				</select>
				<select aria-label="Categoria" className={`${fieldBase} w-auto max-w-[240px]`} value={category} disabled={collection === 'none'} onChange={(e) => { setCategory(e.target.value); setLimit(PAGE); }}>
					<option value="all">Todas as categorias</option>
					<option value="more">Mais opções (sem categoria)</option>
					{data.collections
						.filter((c) => collection === 'all' || c.id === collection)
						.map((c) => {
							const options = data.categories
								.filter((x) => x.collectionId === c.id)
								.map((x) => <option key={x.id} value={x.id}>{x.name}</option>);

							if (collection !== 'all') return options;

							return options.length > 0 && <optgroup key={c.id} label={c.name}>{options}</optgroup>;
						})}
				</select>
				<select aria-label="Situação" className={`${fieldBase} w-auto`} value={status} onChange={(e) => { setStatus(e.target.value as typeof status); setLimit(PAGE); }}>
					<option value="all">Todos</option>
					<option value="active">Ativos</option>
					<option value="hidden">Ocultos</option>
				</select>
				<div className="flex overflow-hidden rounded-lg border border-red-950/15" role="group" aria-label="Visualização">
					{([['grid', LayoutGrid, 'Grade'], ['list', List, 'Lista']] as const).map(([id, Icon, label]) => (
						<button
							key={id}
							type="button"
							aria-pressed={view === id}
							aria-label={label}
							title={label}
							onClick={() => changeView(id)}
							className={`px-3 ${view === id ? 'bg-[#875F53]/20 text-[#875F53]' : 'text-stone-500 hover:bg-red-950/5'}`}
						>
							<Icon className="h-4 w-4" />
						</button>
					))}
				</div>
			</div>

			<StatusMessage message={editing ? null : message} />

			{loading ? (
				<Spinner />
			) : data.products.length === 0 ? (
				<p className="rounded-2xl border border-red-950/10 bg-white px-4 py-10 text-center text-sm text-stone-600">
					Nenhum produto ainda. Rode <code>node scripts/import-products.mjs --apply</code> para importar as pastas atuais, ou crie um produto.
				</p>
			) : view === 'grid' ? (
				<div className="flex flex-col gap-4">
					{filtered.length > 0 && (
						<label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-stone-600">
							{selectAll} Selecionar todos ({filtered.length})
						</label>
					)}
					<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
						{filtered.slice(0, limit).map((p) => (
							<article key={p.id} className={`group flex flex-col overflow-hidden rounded-2xl border border-red-950/10 bg-white ${selected.has(p.id) ? 'ring-2 ring-red-950' : ''} ${p.active ? '' : 'opacity-50'}`}>
								<div className="relative bg-stone-50">
									<label className="absolute left-2 top-2 z-10 flex cursor-pointer rounded-md bg-white/90 p-1.5 shadow-sm">
										<input type="checkbox" className="h-4 w-4 accent-red-950" aria-label={`Selecionar ${p.name}`} checked={selected.has(p.id)} onChange={(e) => select([p.id], e.target.checked)} />
									</label>
									{p.imageUrl ? (
										// eslint-disable-next-line @next/next/no-img-element
										<img src={thumbUrl(p.imageUrl)} onError={originalOnError(p.imageUrl)} alt="" loading="lazy" className="aspect-square w-full object-cover" />
									) : (
										<div className="flex aspect-square items-center justify-center text-stone-400"><Package className="h-8 w-8" /></div>
									)}
									{p.kind === 'kit' && <span className="absolute left-11 top-2.5 rounded-full bg-red-950 px-2 py-0.5 text-[11px] font-medium text-white">kit · {p.items.length}</span>}
									{p.images.length > 1 && <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px]"><Images className="h-3 w-3" />{p.images.length}</span>}
									{!p.active && <span className="absolute right-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px]">oculto</span>}
								</div>
								<div className="flex flex-1 flex-col gap-1.5 p-3">
									<ul className="flex flex-col text-[11px] leading-4 text-stone-500" aria-label="Está em">
										{p.links.length === 0 && <li className="text-stone-400">Sem coleção</li>}
										{p.links.map((l) => {
											const label = `${collectionName(l.collectionId)} · ${categoryName(l.categoryId)}`;

											return (
												<li key={l.collectionId} title={l.active ? label : `${label} (oculto aqui)`} className={`break-words ${l.active ? '' : 'text-stone-400 line-through'}`}>
													{label}
												</li>
											);
										})}
									</ul>
									<p className="line-clamp-2 text-sm font-medium leading-snug" title={p.name}>{p.name}</p>
									{p.notes && <p className="line-clamp-1 text-xs text-stone-500" title={p.notes}>{p.notes}</p>}
									<div className="mt-auto flex items-baseline gap-2 pt-1">
										<span className="text-sm font-semibold text-[#875F53]">{p.price === null ? 'soma dos itens' : money(p.price)}</span>
										{p.priceFrom !== null && <span className="text-xs text-stone-500 line-through">{money(p.priceFrom)}</span>}
									</div>
								</div>
								<footer className="flex gap-2 border-t border-red-950/10 p-2">
									<button type="button" className={`${btn} flex-1 justify-center bg-[#875F53]/10 font-medium`} onClick={() => setEditing({ product: p, kind: p.kind })}>
										<Pencil className="h-4 w-4" /> Editar
									</button>
									<ProductMenu product={p} onToggle={() => toggle(p)} onDuplicate={() => void duplicate(p)} onRemove={() => remove(p)} />
								</footer>
							</article>
						))}
					</div>
					{filtered.length === 0 && <p className="px-4 py-8 text-center text-sm text-stone-500">Nenhum produto com esses filtros.</p>}
					{filtered.length > limit && (
						<div className="text-center">
							<button type="button" className={btn} onClick={() => setLimit((n) => n + PAGE)}>
								Mostrar mais ({filtered.length - limit} restantes)
							</button>
						</div>
					)}
				</div>
			) : (
				<div className="overflow-x-auto rounded-2xl border border-red-950/10 bg-white">
					<table className="w-full min-w-[820px] border-collapse text-left text-sm">
						<thead>
							<tr className="border-b border-red-950/10 text-xs uppercase tracking-wider text-stone-500">
								<th className="w-10 px-3 py-3"><label className="flex cursor-pointer" title="Selecionar todos">{selectAll}<span className="sr-only">Selecionar todos</span></label></th>
								<th className="w-16 px-3 py-3 font-medium" />
								<th className="px-3 py-3 font-medium">Produto</th>
								<th className="w-36 px-3 py-3 font-medium">Preço</th>
								<th className="px-3 py-3 font-medium">Coleções</th>
								<th className="w-40 px-3 py-3" />
							</tr>
						</thead>
						<tbody>
							{filtered.slice(0, limit).map((p) => (
								<tr key={p.id} className={`border-b border-red-950/10 last:border-0 hover:bg-red-950/[0.03] ${p.active ? '' : 'opacity-50'}`}>
									<td className="px-3 py-2">
										<input type="checkbox" className="h-4 w-4 accent-red-950" aria-label={`Selecionar ${p.name}`} checked={selected.has(p.id)} onChange={(e) => select([p.id], e.target.checked)} />
									</td>
									<td className="px-3 py-2">
										<div className="h-12 w-12 overflow-hidden rounded-lg bg-stone-50">
											{p.imageUrl && (
												// eslint-disable-next-line @next/next/no-img-element
												<img src={thumbUrl(p.imageUrl)} onError={originalOnError(p.imageUrl)} alt="" loading="lazy" className="h-full w-full object-cover" />
											)}
										</div>
									</td>
									<td className="px-3 py-2">
										<p className="font-medium">
											{p.name}
											{p.kind === 'kit' && <span className="ml-2 rounded-full bg-[#875F53]/20 px-2 py-0.5 text-[11px] text-[#875F53]">kit · {p.items.length} itens</span>}
										</p>
										{p.notes && <p className="text-xs text-stone-500">{p.notes}</p>}
									</td>
									<td className="px-3 py-2">
										{p.priceFrom !== null && <p className="text-xs text-stone-500 line-through">{money(p.priceFrom)}</p>}
										<p>{p.price === null ? 'soma dos itens' : money(p.price)}</p>
									</td>
									<td className="px-3 py-2">
										<div className="flex flex-wrap gap-1">
											{p.links.length === 0 && <span className="text-xs text-stone-400">Sem coleção</span>}
											{p.links.map((l) => (
												<span key={l.collectionId} className={`rounded-full border px-2 py-0.5 text-[11px] ${l.active ? 'border-red-950/15 text-stone-600' : 'border-red-950/10 text-stone-400 line-through'}`}>
													{collectionName(l.collectionId)}
													{` · ${categoryName(l.categoryId)}`}
													{l.price !== null ? ` · ${money(l.price)}` : ''}
												</span>
											))}
										</div>
									</td>
									<td className="px-3 py-2">
										<div className="flex justify-end">
											<button type="button" className={iconBtn} aria-label={p.active ? 'Ocultar' : 'Reativar'} title={p.active ? 'Ocultar' : 'Reativar'} onClick={() => toggle(p)}>
												{p.active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
											</button>
											<button type="button" className={iconBtn} aria-label="Editar" title="Editar" onClick={() => setEditing({ product: p, kind: p.kind })}>
												<Pencil className="h-4 w-4" />
											</button>
											<button type="button" className={iconBtn} aria-label="Duplicar" title="Duplicar" onClick={() => void duplicate(p)}>
												<Copy className="h-4 w-4" />
											</button>
											<button type="button" className={iconBtn} aria-label="Excluir" title="Excluir" onClick={() => remove(p)}>
												<Trash2 className="h-4 w-4" />
											</button>
										</div>
									</td>
								</tr>
							))}
						</tbody>
					</table>
					{filtered.length === 0 && <p className="px-4 py-8 text-center text-sm text-stone-500">Nenhum produto com esses filtros.</p>}
					{filtered.length > limit && (
						<div className="border-t border-red-950/10 p-3 text-center">
							<button type="button" className={btn} onClick={() => setLimit((n) => n + PAGE)}>
								Mostrar mais ({filtered.length - limit} restantes)
							</button>
						</div>
					)}
				</div>
			)}

			{selectedIds.length > 0 && <BulkBar api={api} ids={selectedIds} hidden={hiddenSelected} onClear={() => setSelected(new Set())} />}

			{editing && <ProductEditor api={api} product={editing.product} kind={editing.kind} onClose={() => setEditing(null)} />}
		</div>
	);
}
