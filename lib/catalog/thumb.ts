// Miniaturas das fotos (economia de tráfego no Supabase). Cada foto do bucket tem uma cópia
// menor em thumbs/<mesmo nome>.
import type { SyntheticEvent } from 'react';

export const THUMB_SIDE = 500;

/** URL da miniatura. Imagens fora do bucket (arquivos antigos em /public) ficam como estão. */
export const thumbUrl = (url: string) => url.replace('/object/public/products/', '/object/public/products/thumbs/');

/** Foto sem miniatura: carrega a original (uma única tentativa). */
export const originalOnError = (url: string) => (event: SyntheticEvent<HTMLImageElement>) => {
	const img = event.currentTarget;

	if (img.dataset.original || thumbUrl(url) === url) return;

	img.dataset.original = 'true';
	img.src = url;
};
