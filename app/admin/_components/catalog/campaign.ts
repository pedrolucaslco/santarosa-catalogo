// Situação e endereço das coleções (telas do admin).

const todayISO = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const brDate = (iso: string) => iso.split('-').reverse().join('/');

/** Situação resumida, no mesmo critério da API pública. */
export function campaignState(c: { active: boolean; startsOn: string | null; endsOn: string | null }) {
	const today = todayISO();

	if (!c.active) return { label: 'Desativada', cls: 'bg-stone-200 text-stone-600' };
	if (c.endsOn && today > c.endsOn) return { label: 'Encerrada', cls: 'bg-red-100 text-red-800' };
	if (c.startsOn && today < c.startsOn) return { label: `Começa em ${brDate(c.startsOn)}`, cls: 'bg-amber-100 text-amber-800' };

	return { label: c.endsOn ? `No ar até ${brDate(c.endsOn)}` : 'No ar', cls: 'bg-emerald-100 text-emerald-800' };
}

export const slugify = (s: string) =>
	s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const pageHref = (slug: string) => (slug === 'catalogo' ? '/' : `/${slug}`);
