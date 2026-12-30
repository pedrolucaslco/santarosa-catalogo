import type { ReactNode } from 'react';
import type { Banner } from '@/lib/catalog/types';

/** Cor de texto escura ou clara conforme o fundo. */
function isDark(hex: string): boolean {
	const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

	return 0.299 * r + 0.587 * g + 0.114 * b < 140;
}

interface Props {
	banner: Banner | null;
	/** Título usado quando o banner não tem um próprio. */
	name: string;
	/** Banner padrão da página, exibido enquanto nada for personalizado no admin. */
	children: ReactNode;
}

export function CollectionBanner({ banner, name, children }: Props) {
	if (!banner || !(banner.title || banner.description || banner.color || banner.imageUrl)) return <>{children}</>;

	if (banner.imageUrl) {
		return (
			<section className="overflow-hidden rounded-lg shadow-sm">
				{/* A arte aparece inteira, na proporção em que foi enviada. */}
				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img src={banner.imageUrl} alt={banner.title || name} className="h-auto w-full" />
			</section>
		);
	}

	const color = banner.color || '#EBE7DE';
	const dark = isDark(color);

	return (
		<section style={{ backgroundColor: color }} className={`flex min-h-56 flex-col items-center justify-center gap-3 rounded-lg p-8 text-center shadow-sm ${dark ? 'text-white' : 'text-[#875F53]'}`}>
			{/* eslint-disable-next-line @next/next/no-img-element */}
			<img src="/logo-h.svg" alt="Santa Rosa" className={`h-auto w-56 sm:w-72 ${dark ? 'brightness-0 invert' : ''}`} />
			<h1 className="break-words text-2xl font-semibold sm:text-3xl">{banner.title || name}</h1>
			{banner.description && (
				<p className="max-w-xl whitespace-pre-line break-words text-base font-light italic [font-family:var(--font-playfair)]">{banner.description}</p>
			)}
		</section>
	);
}
