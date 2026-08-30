# Atlas da Fé

Static, SEO-first blog for maps, history and places connected to Christian life in the United States.

## Local build

The project uses Markdown files in `content/posts/` and generates the complete static site into `dist/`.

```text
Build command: node scripts/build.cjs
Output directory: dist
```

The repository is ready for Pages CMS. Connect the GitHub repository at `app.pagescms.org`; the `.pages.yml` file exposes the article fields and the `public/uploads` media folder.

## Cloudflare Pages

1. Create a GitHub repository and push this folder.
2. In Cloudflare Pages, connect the repository.
3. Use `node scripts/build.cjs` as the build command and `dist` as the output directory.
4. Add `SITE_URL` with the final HTTPS domain.
5. Connect the custom domain in Cloudflare Pages.
6. Add the site to Google Search Console after the first production deploy.

## Editorial workflow

1. Draft and review the article in ChatGPT.
2. Open the repository in Pages CMS.
3. Create an article with a unique slug, description, category, sources and original map.
4. Save. GitHub receives the Markdown file and Cloudflare Pages rebuilds the site.

Before monetization, connect a real newsletter provider, add the privacy/cookie wording required for the countries you target, and publish only maps and images that you created or licensed.
