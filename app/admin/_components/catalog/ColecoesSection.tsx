'use client';

import { useState } from 'react';
import { ChevronRight, ExternalLink, Loader2, Plus } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { campaignState, pageHref, slugify } from './campaign';
import { CollectionDetail } from './CollectionDetail';
import { StatusMessage, Spinner } from './Message';
import { btnPrimary, field, iconBtn } from './ui';
import type { CatalogApi } from './useCatalog';

const brDate = (iso: string | null) => (iso ? iso.split('-').reverse().join('/') : '');

function period(startsOn: string | null, endsOn: string | null) {
	if (startsOn && endsOn) return `${brDate(startsOn)} a ${brDate(endsOn)}`;
	if (startsOn) return `A partir de ${brDate(startsOn)}`;

	return endsOn ? `Até ${brDate(endsOn)}` : 'Sem limite';
}

export function ColecoesSection({ api }: { api: CatalogApi }) {
	const { data, loading, pending, message } = api;
	const [selected, setSelected] = useState(''); // slug; vazio = lista
	const [creating, setCreating] = useState(false);
	const [newName, setNewName] = useState('');
	const [newSlug, setNewSlug] = useState('');

	const current = data.collections.find((c) => c.slug === selected);
	const countFor = (id: string) => data.products.filter((p) => p.links.some((l) => l.collectionId === id)).length;

	if (current) return <CollectionDetail key={current.id} api={api} collection={current} onBack={() => setSelected('')} />;

	const create = async (e: React.FormEvent) => {
		e.preventDefault();

		if (await api.call('POST', '/api/admin/catalog', { type: 'collection', name: newName, slug: newSlug }, 'Coleção criada.')) {
			setSelected(newSlug);
			setCreating(false);
			setNewName('');
			setNewSlug('');
		}
	};

	return (
		<div className="flex flex-col gap-5">
			<header className="flex flex-wrap items-start justify-between gap-3">
				<div>
					<h1 className="text-2xl font-semibold">Coleções</h1>
					<p className="text-sm text-stone-600">Cada coleção é uma página do catálogo.</p>
				</div>
				<div className="flex items-center gap-2">
					{pending > 0 && <Loader2 className="h-3.5 w-3.5 animate-spin text-stone-500" />}
					<button type="button" className={btnPrimary} onClick={() => setCreating(true)}>
						<Plus className="h-4 w-4" /> Nova coleção
					</button>
				</div>
			</header>

			<StatusMessage message={creating ? null : message} />

			{loading ? (
				<Spinner />
			) : data.collections.length === 0 ? (
				<p className="rounded-2xl border border-red-950/10 bg-white px-4 py-10 text-center text-sm text-stone-500">Nenhuma coleção ainda.</p>
			) : (
				<div className="overflow-x-auto rounded-2xl border border-red-950/10 bg-white">
					<table className="w-full min-w-[640px] border-collapse text-left text-sm">
						<thead>
							<tr className="border-b border-red-950/10 text-xs uppercase tracking-wider text-stone-500">
								<th className="px-4 py-3 font-medium">Coleção</th>
								<th className="px-4 py-3 font-medium">Situação</th>
								<th className="px-4 py-3 font-medium">Período</th>
								<th className="px-4 py-3 font-medium">Produtos</th>
								<th className="w-24 px-4 py-3" />
							</tr>
						</thead>
						<tbody>
							{data.collections.map((c) => (
								<tr key={c.id} onClick={() => setSelected(c.slug)} className="cursor-pointer border-b border-red-950/10 last:border-0 hover:bg-red-950/[0.03]">
									<td className="px-4 py-3">
										<button type="button" className="text-left font-medium text-red-950 hover:underline">{c.name}</button>
										<p className="text-xs text-stone-500"><code>{pageHref(c.slug)}</code></p>
									</td>
									<td className="px-4 py-3">
										<span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${campaignState(c).cls}`}>{campaignState(c).label}</span>
									</td>
									<td className="px-4 py-3 text-stone-600">{period(c.startsOn, c.endsOn)}</td>
									<td className="px-4 py-3 text-stone-600">{countFor(c.id)}</td>
									<td className="px-4 py-3">
										<div className="flex items-center justify-end gap-1">
											<a className={iconBtn} href={pageHref(c.slug)} target="_blank" rel="noopener noreferrer" aria-label={`Abrir página de ${c.name}`} title="Abrir página" onClick={(e) => e.stopPropagation()}>
												<ExternalLink className="h-4 w-4" />
											</a>
											<ChevronRight className="h-4 w-4 text-stone-400" />
										</div>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}

			<Dialog open={creating} onOpenChange={setCreating}>
				<DialogContent className="max-w-sm bg-white">
					<DialogTitle>Nova coleção</DialogTitle>
					<DialogDescription>A página fica em /{newSlug || 'endereço'}.</DialogDescription>
					<form className="flex flex-col gap-3" onSubmit={create}>
						<input aria-label="Nome" className={field} placeholder="Nome (ex.: Dia das Mães)" maxLength={60} value={newName} onChange={(e) => { setNewName(e.target.value); setNewSlug(slugify(e.target.value)); }} />
						<input aria-label="Endereço (slug)" className={field} placeholder="endereço" maxLength={40} value={newSlug} onChange={(e) => setNewSlug(slugify(e.target.value))} />
						<StatusMessage message={message?.type === 'error' ? message : null} />
						<button type="submit" disabled={!newName.trim() || !newSlug || pending > 0} className={`${btnPrimary} self-end`}>Criar</button>
					</form>
				</DialogContent>
			</Dialog>
		</div>
	);
}
