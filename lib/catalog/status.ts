import { toBanner, type BannerRow } from './banner';
import { eq, select } from './db';
import type { Banner } from './types';

export type CampaignStatus = 'running' | 'closed' | 'scheduled';

export interface CollectionStatus {
	status: CampaignStatus;
	title: string;
	message: string;
	/** "AAAA-MM-DD" ou null */
	startsOn: string | null;
	endsOn: string | null;
}

/** Hoje em "AAAA-MM-DD", no fuso de Brasília/Natal (não depende do relógio do visitante). */
export function todayBR(now = new Date()): string {
	return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

const br = (iso: string) => iso.split('-').reverse().join('/');

export function computeStatus(c: { active: boolean; starts_on: string | null; ends_on: string | null }, today = todayBR()): CollectionStatus {
	const base = { startsOn: c.starts_on, endsOn: c.ends_on };

	if (!c.active || (c.ends_on && today > c.ends_on)) {
		return { ...base, status: 'closed', title: 'Campanha Encerrada', message: 'Agradecemos pelas suas compras!' };
	}

	if (c.starts_on && today < c.starts_on) {
		return { ...base, status: 'scheduled', title: 'Em breve', message: `A campanha começa em ${br(c.starts_on)}.` };
	}

	return { ...base, status: 'running', title: 'Sistema On-line', message: 'Serviço em funcionamento.' };
}

/** Status público de uma coleção pelo slug, ou null se ela não existir. */
export async function getCollectionStatus(slug: string): Promise<(CollectionStatus & { banner: Banner }) | null> {
	const [row] = await select<BannerRow & { active: boolean; starts_on: string | null; ends_on: string | null }>(
		`catalog_collections?slug=${eq(slug)}&select=*&limit=1`
	);

	return row ? { ...computeStatus(row), banner: toBanner(row) } : null;
}
