// Banner das coleções (servidor).
import { imageUrl } from './db';
import type { Banner } from './types';

export interface BannerRow {
	banner_title?: string | null;
	banner_description?: string | null;
	banner_color?: string | null;
	banner_image_path?: string | null;
}

export const toBanner = (row: BannerRow): Banner => ({
	title: row.banner_title ?? '',
	description: row.banner_description ?? '',
	color: row.banner_color ?? '',
	imageUrl: imageUrl(row.banner_image_path),
});
