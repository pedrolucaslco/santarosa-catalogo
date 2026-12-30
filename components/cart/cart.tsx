'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { BsWhatsapp } from 'react-icons/bs';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { originalOnError, thumbUrl } from '@/lib/catalog/thumb';
import { buildMessage, formatCents, totalCents } from '@/lib/cart';
import type { Cart as CartState } from '@/lib/cart/use-cart';

const THEMES = {
	light: {
		bar: 'bg-emerald-600 text-white hover:bg-emerald-700',
		panel: 'border-red-950/10 bg-white text-stone-950',
		title: 'text-red-950',
		muted: 'text-stone-500',
		divider: 'divide-stone-100 border-stone-100',
		control: 'border-stone-200 bg-white text-stone-900',
		send: 'bg-emerald-600 text-white hover:bg-emerald-700',
	},
	dark: {
		bar: 'bg-[#D3972F] text-[#171717] hover:bg-[#B07D24]',
		panel: 'border-white/10 bg-[#202020] text-white',
		title: 'text-[#DEB163]',
		muted: 'text-white/60',
		divider: 'divide-white/10 border-white/10',
		control: 'border-white/15 bg-[#262626] text-white placeholder:text-white/40',
		send: 'bg-[#D3972F] text-[#171717] hover:bg-[#B07D24]',
	},
};

interface CartProps {
	cart: CartState;
	whatsapp: string;
	/** Primeira linha da mensagem. */
	intro: string;
	theme?: keyof typeof THEMES;
}

/** Barra flutuante com o resumo e o painel do carrinho. */
export function Cart({ cart, whatsapp, intro, theme = 'light' }: CartProps) {
	const [open, setOpen] = useState(false);
	const [customer, setCustomer] = useState('');
	const [note, setNote] = useState('');
	const t = THEMES[theme];
	const { lines, removed } = cart;
	const count = lines.reduce((sum, l) => sum + l.qty, 0);
	const total = formatCents(totalCents(lines));
	const href = `https://wa.me/${whatsapp}?text=${encodeURIComponent(buildMessage(intro, lines, customer, note))}`;

	if (count === 0 && removed.length === 0 && !open) return null;

	return (
		<Dialog open={open} onOpenChange={(value) => { setOpen(value); if (!value) cart.dismissRemoved(); }}>
			<DialogTrigger asChild>
				<button type="button" className={`fixed bottom-4 left-4 right-20 z-50 mx-auto flex h-11 max-w-md items-center justify-between gap-2 rounded-full px-4 text-sm font-semibold shadow-lg ${t.bar}`}>
					<span className="flex items-center gap-2">
						<ShoppingBag className="h-4 w-4" />
						Ver carrinho ({count})
					</span>
					<span>{total}</span>
				</button>
			</DialogTrigger>

			<DialogContent className={`flex max-h-[85dvh] w-[calc(100%-1.5rem)] flex-col gap-3 rounded-lg p-4 ${t.panel}`}>
				<DialogTitle className={t.title}>Seu carrinho</DialogTitle>
				<DialogDescription className={t.muted}>
					Confira os itens e envie o pedido. Entrega e pagamento são combinados na conversa.
				</DialogDescription>

				{removed.length > 0 && (
					<p role="status" className="rounded-md bg-amber-100 p-2 text-xs text-amber-900">
						Saiu do catálogo e foi removido: {removed.join(', ')}.
					</p>
				)}

				<div className="min-h-0 flex-1 overflow-y-auto">
					{lines.length === 0 ? (
						<p className={`py-6 text-center text-sm ${t.muted}`}>Seu carrinho está vazio.</p>
					) : (
						<ul className={`divide-y ${t.divider}`}>
							{lines.map((line) => (
								<li key={line.key} className="flex gap-3 py-3">
									<Image src={thumbUrl(line.image)} onError={originalOnError(line.image)} alt="" width={64} height={64} unoptimized className="h-16 w-16 shrink-0 rounded-md object-cover" />
									<div className="flex min-w-0 flex-1 flex-col gap-1">
										<p className="break-words text-sm font-semibold leading-snug">{line.label}</p>
										<p className={`text-sm ${t.muted}`}>{line.cents ? formatCents(line.cents) : 'Preço a consultar'}</p>
										<div className="flex items-center gap-2">
											<button type="button" aria-label={`Diminuir ${line.label}`} disabled={line.qty <= 1} onClick={() => cart.setQty(line, line.qty - 1)} className={`rounded-md border p-1.5 disabled:opacity-40 ${t.control}`}>
												<Minus className="h-3.5 w-3.5" />
											</button>
											<span className="w-6 text-center text-sm font-semibold">{line.qty}</span>
											<button type="button" aria-label={`Aumentar ${line.label}`} onClick={() => cart.setQty(line, line.qty + 1)} className={`rounded-md border p-1.5 ${t.control}`}>
												<Plus className="h-3.5 w-3.5" />
											</button>
											<button type="button" aria-label={`Remover ${line.label}`} onClick={() => cart.setQty(line, 0)} className={`ml-auto p-1.5 ${t.muted}`}>
												<Trash2 className="h-4 w-4" />
											</button>
										</div>
									</div>
								</li>
							))}
						</ul>
					)}
				</div>

				{lines.length > 0 && (
					<div className={`flex flex-col gap-2 border-t pt-3 ${t.divider}`}>
						<Input aria-label="Seu nome" placeholder="Seu nome (opcional)" maxLength={80} value={customer} onChange={(e) => setCustomer(e.target.value)} className={t.control} />
						<Input aria-label="Observação" placeholder="Observação (opcional)" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} className={t.control} />
						<p className="flex justify-between text-base font-bold">
							<span>Total</span>
							<span className={t.title}>{total}</span>
						</p>
						<Button asChild className={`h-11 rounded-lg font-semibold ${t.send}`}>
							<a href={href} target="_blank" rel="noopener noreferrer">
								<BsWhatsapp className="mr-2 h-4 w-4 shrink-0" />
								Finalizar pelo WhatsApp
							</a>
						</Button>
						<button type="button" onClick={cart.clear} className={`text-xs underline ${t.muted}`}>Limpar carrinho</button>
					</div>
				)}
			</DialogContent>
		</Dialog>
	);
}
