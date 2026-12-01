# docs.numen-network.org

Guides for the Numen network, built with [Starlight](https://starlight.astro.build). English is the default language and every page has a Simplified Chinese twin under `src/content/docs/zh-cn/`.

```bash
pnpm install
pnpm dev
```

`pnpm build` writes the static site to `dist/` and fails on any broken internal link. The site deploys to Cloudflare as static assets through `wrangler.jsonc`.
