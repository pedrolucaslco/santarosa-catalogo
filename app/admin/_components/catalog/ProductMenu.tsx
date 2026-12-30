'use client';

import * as Menu from '@radix-ui/react-dropdown-menu';
import { Copy, Eye, EyeOff, MoreVertical, Trash2 } from 'lucide-react';
import type { AdminProduct } from '@/lib/catalog/types';
import { btn } from './ui';

const item = 'flex cursor-pointer select-none items-center gap-2 rounded-md px-3 py-2 text-sm outline-none data-[highlighted]:bg-red-950/10';

/** Demais ações do card do produto. */
export function ProductMenu({ product, onToggle, onDuplicate, onRemove }: { product: AdminProduct; onToggle: () => void; onDuplicate: () => void; onRemove: () => void }) {
	return (
		<Menu.Root>
			<Menu.Trigger className={`${btn} px-2.5`} aria-label={`Mais ações de ${product.name}`} title="Mais ações">
				<MoreVertical className="h-4 w-4" />
			</Menu.Trigger>
			<Menu.Portal>
				<Menu.Content align="end" sideOffset={4} className="z-50 min-w-[180px] rounded-lg border border-red-950/15 bg-white p-1 text-red-950 shadow-lg">
					<Menu.Item className={item} onSelect={onToggle}>
						{product.active ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
						{product.active ? 'Ocultar' : 'Reativar'}
					</Menu.Item>
					<Menu.Item className={item} onSelect={onDuplicate}>
						<Copy className="h-4 w-4" /> Duplicar
					</Menu.Item>
					<Menu.Separator className="my-1 h-px bg-red-950/10" />
					<Menu.Item className={`${item} text-red-700`} onSelect={onRemove}>
						<Trash2 className="h-4 w-4" /> Excluir
					</Menu.Item>
				</Menu.Content>
			</Menu.Portal>
		</Menu.Root>
	);
}
