import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { docsLoader, i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';

export const collections = {
	docs: defineCollection({ loader: docsLoader(), schema: docsSchema() }),
	i18n: defineCollection({
		loader: i18nLoader(),
		schema: i18nSchema({
			extend: z.object({
				'languageSelect.search': z.string().min(1),
				'languageSelect.current': z.string().min(1),
				'languageSelect.empty': z.string().min(1),
				'languageSelect.close': z.string().min(1),
			}),
		}),
	}),
};
