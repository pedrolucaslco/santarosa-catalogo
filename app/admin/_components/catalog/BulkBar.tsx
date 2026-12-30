'use client';

import { useState } from 'react';
import { FolderInput, X } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { StatusMessage } from './Message';
import { btn, btnPrimary, field } from './ui';
import type { CatalogApi } from './useCatalog';

type Mode = 'set' | 'move' | 'remove';

const MODES: [Mode, string, string][] = [
	['set', 'Colocar na coleção', 'Quem já está nela só muda de categoria. As outras coleções continuam iguais.'],
	['move', 'Mover para a coleção', 'Sai de todas as outras coleções, e os preços específicos delas são descartados.'],
	['remove', 'Remover da coleção', 'O produto não é excluído, só deixa de aparecer nesta coleção.'],
];

export function BulkBar({ api, ids, hidden, onClear }: { api: CatalogApi; ids: string[]; hidden: number; onClear: () => void }) {
	const { data, pending, message, setMessage } = api;
	const [open, setOpen] = useState(false);
	const [mode, setMode] = useState<Mode>('set');
	const [collectionId, setCollectionId] = useState('');
	const [categoryId, setCategoryId] = useState('');

	const categories = data.categories.filter((c) => c.collectionId === collectionId);
	const count = `${ids.length} ${ids.length === 1 ? 'produto' : 'produtos'}`;

	const apply = async (e: React.FormEvent) => {
		e.preventDefault();

		const ok = await api.call('PATCH', '/api/admin/products', { bulk: { ids, mode, collectionId, categoryId: categoryId || null } }, `${count}: alteração aplicada.`);

		if (!ok) return;

		setOpen(false);
		onClear();
	};

	return (
		<>
			<div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-950/15 bg-white px-4 py-3 shadow-lg">
				<p className="text-sm" aria-live="polite">
					<strong>{ids.length}</strong> {ids.length === 1 ? 'selecionado' : 'selecionados'}
					{hidden > 0 && <span className="text-stone-500"> ({hidden} fora do filtro atual)</span>}
				</p>
				<div className="flex gap-2">
					<button type="button" className={btn} onClick={onClear}>
						<X className="h-4 w-4" /> Limpar
					</button>
					<button type="button" className={btnPrimary} onClick={() => { setMessage(null); setOpen(true); }}>
						<FolderInput className="h-4 w-4" /> Alterar coleção / categoria
					</button>
				</div>
			</div>

			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent className="max-w-md bg-white">
					<DialogTitle>Alterar {count}</DialogTitle>
					<DialogDescription>Escolha a ação, a coleção e a categoria.</DialogDescription>
					<form className="flex flex-col gap-3" onSubmit={apply}>
						<fieldset className="flex flex-col gap-2">
							{MODES.map(([id, label, hint]) => (
								<label key={id} className={`flex cursor-pointer gap-2 rounded-lg border p-2.5 ${mode === id ? 'border-red-950 bg-red-950/[0.03]' : 'border-red-950/15'}`}>
									<input type="radio" name="bulk-mode" className="mt-0.5 accent-red-950" checked={mode === id} onChange={() => setMode(id)} />
									<span>
										<span className="block text-sm font-medium">{label}</span>
										<span className="block text-xs text-stone-500">{hint}</span>
									</span>
								</label>
							))}
						</fieldset>
						<select aria-label="Coleção" className={field} value={collectionId} onChange={(e) => { setCollectionId(e.target.value); setCategoryId(''); }}>
							<option value="">Escolha a coleção</option>
							{data.collections.map((c) => (
								<option key={c.id} value={c.id}>{c.name}</option>
							))}
						</select>
						{mode !== 'remove' && (
							<select aria-label="Categoria" className={field} value={categoryId} disabled={!collectionId} onChange={(e) => setCategoryId(e.target.value)}>
								<option value="">Mais opções (sem categoria)</option>
								{categories.map((c) => (
									<option key={c.id} value={c.id}>{c.name}</option>
								))}
							</select>
						)}
						<StatusMessage message={message?.type === 'error' ? message : null} />
						<button type="submit" disabled={!collectionId || pending > 0} className={`${btnPrimary} self-end`}>
							{pending > 0 ? 'Aplicando…' : 'Aplicar'}
						</button>
					</form>
				</DialogContent>
			</Dialog>
		</>
	);
}
