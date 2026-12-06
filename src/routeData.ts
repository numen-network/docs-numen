import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { getDocIds, hasLocalizedRoute } from './utils/localeRoutes';

export const onRequest = defineRouteMiddleware(async (context) => {
	const docIds = await getDocIds();
	const { head } = context.locals.starlightRoute;

	const keptAlternates = head.filter(({ tag, attrs }) => {
		if (tag !== 'link' || attrs?.rel !== 'alternate' || typeof attrs.href !== 'string') {
			return false;
		}
		const [locale, ...rest] = new URL(attrs.href).pathname.split('/').filter(Boolean);
		return Boolean(locale) && hasLocalizedRoute(docIds, locale, rest.join('/'));
	});

	const keepAlternates = new Set(keptAlternates.length > 1 ? keptAlternates : []);

	context.locals.starlightRoute.head = head.filter(
		(item) => !(item.tag === 'link' && item.attrs?.rel === 'alternate') || keepAlternates.has(item),
	);
});
