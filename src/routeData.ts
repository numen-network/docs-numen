import { defineRouteMiddleware } from '@astrojs/starlight/route-data';

export const onRequest = defineRouteMiddleware((context) => {
	if (context.locals.starlightRoute.id === '404') {
		context.locals.starlightRoute.head = context.locals.starlightRoute.head.filter(
			({ tag, attrs }) => !(tag === 'link' && attrs?.rel === 'alternate'),
		);
	}
});
