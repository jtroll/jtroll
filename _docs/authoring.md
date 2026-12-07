# Portfolio pages

Edit `_includes/site-footer.html` or `_includes/site-header.html` once to change every portfolio page. The outer layout, `_layouts/site.html`, adds both, the appearance picker, shared styles, and metadata. The historical archive and standalone demos have their own designs.

## Add an essay

Publish new essays on jtroll.com by creating a Markdown file such as `writing/building-a-prototype.md`. Its front matter and body are the source for the article, listing, and share preview.

```markdown
---
title: Building a prototype
published_on: '2026-12-07'
summary: What I learned from testing the first version.
minutes: 4
---

Start the essay here.
```

To add a hero and share image, set `image` to a root-relative asset path and supply `image_alt`, `image_width`, and `image_height`. To keep an existing address, set `permalink` explicitly. HTML bodies also work.

The homepage features the two newest local essays and lists earlier ones underneath. The article layout recommends the next older local essay. For a curated external recommendation, set `next_external` to an entry ID in `_data/external_writing.yml`. That file preserves the earlier Medium links in the same Writing section. Links to self-hosted essays use → and links to external essays use ↗.

## Add a project page

Create a Markdown file under `projects/` with a `title` in its front matter. It automatically uses the `content-page` layout, which supplies a heading and reading column inside the shared site header and footer. Set `layout: site` explicitly for a fully custom body.
