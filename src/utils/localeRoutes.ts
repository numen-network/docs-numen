import { getCollection } from 'astro:content';

let docIdsPromise: Promise<Set<string>> | undefined;

export function getDocIds(): Promise<Set<string>> {
	docIdsPromise ??= getCollection(
		'docs',
		({ data }) => import.meta.env.MODE !== 'production' || data.draft === false,
	).then((entries) => new Set(entries.map((entry) => entry.id)));
	return docIdsPromise;
}

export function hasLocalizedRoute(docIds: Set<string>, locale: string, subpath: string): boolean {
	const id = subpath ? `${locale}/${subpath}` : locale;
	const fallbackId = subpath ? `en/${subpath}` : 'en';
	return docIds.has(id) || docIds.has(fallbackId);
}
