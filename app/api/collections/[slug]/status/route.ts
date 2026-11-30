import { NextResponse } from 'next/server';
import { catalogConfigured } from '@/lib/catalog/db';
import { getCollectionStatus } from '@/lib/catalog/status';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Situação da campanha (no ar / encerrada / em breve) conforme ativação e datas definidas no admin.
export async function GET(_req: Request, { params }: { params: { slug: string } }) {
	if (!catalogConfigured()) return NextResponse.json({ error: 'Supabase não configurado.' }, { status: 503 });

	try {
		const status = await getCollectionStatus(params.slug);

		if (!status) return NextResponse.json({ error: 'Coleção não encontrada.' }, { status: 404 });

		return NextResponse.json(status, { headers: { 'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=60' } });
	} catch (error) {
		console.error('[catalog] erro ao ler status', error);

		return NextResponse.json({ error: 'Erro ao ler o status.' }, { status: 500 });
	}
}
