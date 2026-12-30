'use client';

import { useEffect, useState } from 'react';
import { ImageUp, Loader2, Trash2 } from 'lucide-react';
import { CollectionBanner } from '@/components/collection-banner';
import { optimizeImage } from '@/lib/catalog/optimize-image';
import type { AdminCollection } from '@/lib/catalog/types';
import { btn, btnPrimary, field } from './ui';
import type { CatalogApi } from './useCatalog';

const MAX_FILE_MB = 10;

export function BannerEditor({ api, collection, onDirty }: { api: CatalogApi; collection: AdminCollection; onDirty: (dirty: boolean) => void }) {
	const saved = collection.banner;
	const [title, setTitle] = useState(saved.title);
	const [description, setDescription] = useState(saved.description);
	const [color, setColor] = useState(saved.color);
	const [uploading, setUploading] = useState(false);
	const [error, setError] = useState('');

	const dirty = title.trim() !== saved.title || description.trim() !== saved.description || color !== saved.color;

	useEffect(() => onDirty(dirty), [dirty, onDirty]);

	const save = (changes: object, success: string) =>
		api.call('PATCH', '/api/admin/catalog', { type: 'collection', id: collection.id, ...changes }, success);

	const upload = async (file: File) => {
		setError('');
		setUploading(true);

		try {
			if (file.size > MAX_FILE_MB * 1024 * 1024) throw new Error(`Arquivo muito grande (máx. ${MAX_FILE_MB} MB).`);

			const body = new FormData();
			body.append('file', await optimizeImage(file, 1600));

			const send = () => fetch('/api/admin/upload', { method: 'POST', body });
			let response = await send();

			if (response.status === 401 && (await fetch('/api/admin/refresh', { method: 'POST' })).ok) response = await send();

			const json = await response.json().catch(() => null);

			if (!response.ok || !json?.ok) throw new Error(json?.error ?? 'Erro ao enviar a imagem.');

			await save({ bannerImagePath: json.path }, 'Imagem do banner salva.');
		} catch (e) {
			setError(e instanceof Error ? e.message : 'Erro ao enviar a imagem.');
		} finally {
			setUploading(false);
		}
	};

	const preview = { title: title.trim(), description: description.trim(), color, imageUrl: saved.imageUrl };

	return (
		<section className="rounded-2xl border border-red-950/10 bg-white p-4">
			<h3 className="text-base font-semibold">Banner da página</h3>

			<div className="mt-3 grid items-start gap-4 lg:grid-cols-2">
			<div className="flex min-w-0 flex-col gap-3">
				<div className="flex flex-col gap-2 rounded-lg bg-stone-50 p-3">
					<p className="text-sm font-medium">Imagem (opcional)</p>
					<ul className="list-inside list-disc text-xs text-stone-500">
						<li>Tamanho ideal: <b>1600 × 600 px</b> (proporção 8:3). A arte aparece inteira, sem cortes.</li>
						<li>No celular ela fica pequena: use letras grandes e pouco texto.</li>
						<li>JPG, PNG ou WebP de até {MAX_FILE_MB} MB (ideal: até 1 MB). É redimensionada e comprimida no envio; transparência vira fundo branco.</li>
						<li>Com imagem, o título, a descrição e a cor abaixo não aparecem.</li>
					</ul>
					<div className="flex flex-wrap gap-2">
						<label className={`${btn} cursor-pointer bg-white`}>
							{uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageUp className="h-4 w-4" />}
							{saved.imageUrl ? 'Trocar imagem' : 'Enviar imagem'}
							<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploading} onChange={(e) => {
								const file = e.target.files?.[0];

								e.target.value = '';
								if (file) void upload(file);
							}} />
						</label>
						{saved.imageUrl && (
							<button type="button" className={btn} onClick={() => void save({ bannerImagePath: null }, 'Imagem removida.')}>
								<Trash2 className="h-4 w-4" /> Remover imagem
							</button>
						)}
					</div>
					{error && <p role="alert" className="text-xs text-red-700">{error}</p>}
				</div>

				<form className="flex flex-col gap-2" onSubmit={(e) => {
					e.preventDefault();
					void save({ bannerTitle: title, bannerDescription: description, bannerColor: color }, 'Banner salvo.');
				}}>
					<input aria-label="Título do banner" className={field} placeholder={`Título (padrão: ${collection.name})`} maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} />
					<textarea aria-label="Descrição do banner" className={field} placeholder="Descrição" rows={2} maxLength={160} value={description} onChange={(e) => setDescription(e.target.value)} />
					<div className="flex flex-wrap items-center gap-2 text-sm">
						<label className="flex items-center gap-2">
							Cor de fundo
							<input type="color" className="h-9 w-14 cursor-pointer rounded border border-red-950/15" value={color || '#ebe7de'} onChange={(e) => setColor(e.target.value)} />
						</label>
						{color && <button type="button" className="text-xs underline" onClick={() => setColor('')}>usar cor padrão</button>}
						<button type="submit" disabled={!dirty} className={`${btnPrimary} ml-auto`}>Salvar</button>
					</div>
				</form>

			</div>

				<div className="min-w-0 lg:sticky lg:top-4">
					<p className="mb-1 text-xs text-stone-500">Prévia</p>
					<CollectionBanner banner={preview} name={collection.name}>
						<p className="rounded-lg border border-dashed border-red-950/15 p-4 text-center text-xs text-stone-500">Usando o banner padrão da página.</p>
					</CollectionBanner>
				</div>
			</div>
		</section>
	);
}
