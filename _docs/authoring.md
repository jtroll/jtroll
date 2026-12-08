# Portfolio pages

Edit `_includes/site-footer.html` or `_includes/site-header.html` once to change every portfolio page. The outer layout, `_layouts/site.html`, adds both, the appearance picker, shared styles, and metadata. The historical archive and standalone demos have their own designs.

## Add an essay

Pages CMS lists the self-hosted essays in `writing/`. The CMS and ChatGPT edit the same files. Use a filename such as `writing/building-a-prototype.html` for a new essay so it appears in both editors. A new entry in the CMS gets its filename from its title. Preserve the filename when revising a published essay so its URL keeps working.

For an essay drafted in chat, agree on the title, summary, publication date and URL. Estimate the reading time from the finished draft. If there is a cover image, include its description and dimensions. Review the rendered draft, then publish the approved file to `main`. The date is display metadata. Saving a future date on `main` does not schedule publication. The repository is public, so keep private drafts in chat or a private workspace until publication.

```html
---
title: Building a prototype
published_on: '2026-12-07'
summary: What I learned from testing the first version.
minutes: 4
---

<p>Start the essay here.</p>
```

To add a hero and share image, set `image` to a root-relative asset path and supply `image_alt`, `image_width`, and `image_height`. When replacing a cover, update its dimensions and description together. Both existing essays have explicit permalinks. The CMS preserves metadata outside the form, including permalinks and curated related links.

The homepage features the two newest local essays and lists earlier ones underneath. The article layout recommends the next older local essay. For a curated external recommendation, set `next_external` to an entry ID in `_data/external_writing.yml`. That file preserves the earlier Medium links in the same Writing section. Links to self-hosted essays use → and links to external essays use ↗.

## Add a project page

Create a Markdown file under `projects/` with a `title` in its front matter. It automatically uses the `content-page` layout, which supplies a heading and reading column inside the shared site header and footer. Set `layout: site` explicitly for a fully custom body.
