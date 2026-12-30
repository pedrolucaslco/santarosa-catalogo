'use client';

import { useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { AdminCollection } from '@/lib/catalog/types';
import { BannerEditor } from './BannerEditor';
import { campaignState, pageHref } from './campaign';
import { StatusMessage } from './Message';
import { btn, btnPrimary, field, fieldBase, iconBtn } from './ui';
import type { CatalogApi } from './useCatalog';

/** Input que salva ao sair do campo / Enter (como as células da roleta). */
function InlineText({ value, onCommit, label }: { value: string; onCommit: (v: string) => void; label: string }) {
	const [draft, setDraft] = useState(value);

	return (
		<input
			aria-label={label}
			className="w-full rounded-md border border-transparent bg-transparent px-2 py-1.5 text-sm text-red-950 hover:border-red-950/15 focus:border-red-950 focus:bg-white focus:outline-none"
			value={draft}
			maxLength={60}
			onChange={(e) => setDraft(e.target.value)}
			onBlur={() => {
				const v = draft.trim();

				if (!v) setDraft(value);
				else if (v !== value) onCommit(v);
			}}
			onKeyDown={(e) => {
				if (e.key === 'Enter') e.currentTarget.blur();
				if (e.key === 'Escape') {
					setDraft(value);
					e.currentTarget.blur();
				}
			}}
		/>
	);
}

const TABS = [['geral', 'Geral'], ['aparencia', 'Aparência'], ['secoes', 'Seções']] as const;

export function CollectionDetail({ api, collection: c, onBack }: { api: CatalogApi; collection: AdminCollection; onBack: () => void }) {
	const { data, message } = api;
	const [name, setName] = useState(c.name);
	const [active, setActive] = useState(c.active);
	const [startsOn, setStartsOn] = useState(c.startsOn ?? '');
	const [endsOn, setEndsOn] = useState(c.endsOn ?? '');
	const [newCategory, setNewCategory] = useState('');
	const [bannerDirty, setBannerDirty] = useState(false);

	const cats = data.categories.filter((cat) => cat.collectionId === c.id);
	const ids = cats.map((cat) => cat.id);
	const dirty = name.trim() !== c.name || active !== c.active || startsOn !== (c.startsOn ?? '') || endsOn !== (c.endsOn ?? '');
	const state = campaignState(c);

	const back = () => {
		if ((dirty || bannerDirty) && !window.confirm('Há alterações não salvas. Sair mesmo assim?')) return;

		onBack();
	};

	const move = (index: number, direction: -1 | 1) => {
		const order = [...ids];
		const target = index + direction;

		if (target < 0 || target >= order.length) return;

		[order[index], order[target]] = [order[target], order[index]];
		void api.call('PATCH', '/api/admin/catalog', { type: 'category', collectionId: c.id, order }, 'Ordem atualizada.');
	};

	return (
		<div className="flex flex-col gap-4">
			<button type="button" onClick={back} className="flex w-fit items-center gap-1.5 text-sm text-stone-600 hover:text-red-950">
				<ArrowLeft className="h-4 w-4" /> Coleções
			</button>

			<header className="flex flex-wrap items-center justify-between gap-3">
				<div className="flex min-w-0 flex-wrap items-center gap-3">
					<h1 className="break-words text-2xl font-semibold">{c.name}</h1>
					<span className={`rounded-full px-2.5 py-1 text-xs font-medium ${state.cls}`}>{state.label}</span>
				</div>
				<a className={btnPrimary} href={pageHref(c.slug)} target="_blank" rel="noopener noreferrer">
					<ExternalLink className="h-4 w-4" /> Abrir página
				</a>
			</header>

			<StatusMessage message={message} />

			{/* forceMount: trocar de aba não descarta o que foi digitado */}
			<Tabs defaultValue="geral">
				<TabsList className="h-auto w-full justify-start gap-1 rounded-none border-b border-red-950/10 bg-transparent p-0">
					{TABS.map(([id, label]) => (
						<TabsTrigger key={id} value={id} className="rounded-none border-b-2 border-transparent px-4 py-2 text-stone-500 data-[state=active]:border-red-950 data-[state=active]:bg-transparent data-[state=active]:text-red-950 data-[state=active]:shadow-none">
							{label}
						</TabsTrigger>
					))}
				</TabsList>

				<TabsContent value="geral" forceMount className="mt-4 flex max-w-2xl flex-col gap-4 data-[state=inactive]:hidden">
					<form className="flex flex-col gap-4 rounded-2xl border border-red-950/10 bg-white p-4" onSubmit={(e) => {
						e.preventDefault();
						void api.call('PATCH', '/api/admin/catalog', { type: 'collection', id: c.id, name, active, startsOn: startsOn || null, endsOn: endsOn || null }, 'Alterações salvas.');
					}}>
						<label className="flex flex-col gap-1 text-sm font-medium">
							Nome
							<input className={field} maxLength={60} required value={name} onChange={(e) => setName(e.target.value)} />
						</label>
						<p className="text-xs text-stone-500">Endereço da página: <code>{pageHref(c.slug)}</code></p>
						<label className="flex cursor-pointer items-center gap-2 text-sm">
							<input type="checkbox" checked={active} className="h-4 w-4 accent-[#875F53]" onChange={(e) => setActive(e.target.checked)} />
							Ativa
						</label>
						<div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-stone-600">
							<label className="flex items-center gap-2">
								Liberada de
								<input type="date" className={`${fieldBase} w-auto py-1.5`} value={startsOn} onChange={(e) => setStartsOn(e.target.value)} />
							</label>
							<label className="flex items-center gap-2">
								até
								<input type="date" className={`${fieldBase} w-auto py-1.5`} value={endsOn} onChange={(e) => setEndsOn(e.target.value)} />
							</label>
						</div>
						<p className="text-xs text-stone-500">Fora desse período (ou desativada) a página mostra “Campanha encerrada”. Vazio = sem limite.</p>
						<button type="submit" disabled={!dirty || !name.trim()} className={`${btnPrimary} self-end`}>Salvar</button>
					</form>

					<section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-white p-4">
						<div>
							<h3 className="text-base font-semibold">Excluir coleção</h3>
							<p className="text-xs text-stone-500">Os produtos continuam existindo, só saem dela.</p>
						</div>
						<button type="button" className={`${btn} text-red-800`} onClick={async () => {
							if (!window.confirm(`Excluir a coleção "${c.name}"? Os produtos continuam existindo, só saem dela.`)) return;
							if (await api.call('DELETE', '/api/admin/catalog', { type: 'collection', id: c.id }, 'Coleção excluída.')) onBack();
						}}>
							<Trash2 className="h-4 w-4" /> Excluir
						</button>
					</section>
				</TabsContent>

				<TabsContent value="aparencia" forceMount className="mt-4 data-[state=inactive]:hidden">
					<BannerEditor api={api} collection={c} onDirty={setBannerDirty} />
				</TabsContent>

				<TabsContent value="secoes" forceMount className="mt-4 max-w-2xl data-[state=inactive]:hidden">
					<section className="rounded-2xl border border-red-950/10 bg-white p-4">
						<p className="text-xs text-stone-500">Aparecem na página nesta ordem. Edite o nome direto no campo; as mudanças aqui são salvas na hora.</p>
<ul className="mt-3 flex flex-col">
				{cats.map((cat, index) => (
					<li key={cat.id} className="flex items-center gap-1 border-t border-red-950/10 py-1">
						<button type="button" disabled={index === 0} onClick={() => move(index, -1)} aria-label="Subir" className={iconBtn}><ArrowUp className="h-4 w-4" /></button>
						<button type="button" disabled={index === cats.length - 1} onClick={() => move(index, 1)} aria-label="Descer" className={iconBtn}><ArrowDown className="h-4 w-4" /></button>
						<div className="flex-1">
							<InlineText label="Nome da categoria" value={cat.name} onCommit={(name) => void api.call('PATCH', '/api/admin/catalog', { type: 'category', id: cat.id, name }, 'Salvo.')} />
						</div>
						<span className="shrink-0 text-xs text-stone-500">
							{data.products.filter((p) => p.links.some((l) => l.categoryId === cat.id)).length}
						</span>
						<button type="button" aria-label="Excluir categoria" className={iconBtn} onClick={() => {
							if (window.confirm(`Excluir a categoria "${cat.name}"? Os produtos ficam sem categoria.`)) void api.call('DELETE', '/api/admin/catalog', { type: 'category', id: cat.id }, 'Categoria excluída.');
						}}>
							<Trash2 className="h-4 w-4" />
						</button>
					</li>
				))}
				{cats.length === 0 && <li className="py-2 text-xs text-stone-500">Sem categorias — os produtos aparecem em “Mais opções”.</li>}
			</ul>

			<form className="mt-2 flex gap-2" onSubmit={async (e) => {
				e.preventDefault();
				const name = newCategory.trim();

				if (!name) return;
				if (await api.call('POST', '/api/admin/catalog', { type: 'category', collectionId: c.id, name }, 'Categoria criada.')) setNewCategory('');
			}}>
				<input className={field} placeholder="Nova categoria" maxLength={60} value={newCategory} onChange={(e) => setNewCategory(e.target.value)} />
				<button type="submit" className={btnPrimary}><Plus className="h-4 w-4" /> Adicionar</button>
			</form>
					</section>
				</TabsContent>
			</Tabs>
		</div>
	);
}
