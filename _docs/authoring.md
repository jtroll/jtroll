# Portfolio pages

Edit `_includes/site-footer.html` or `_includes/site-header.html` once to change every portfolio page. The outer layout, `_layouts/site.html`, adds both, the appearance picker, shared styles, and metadata. The historical archive and standalone demos have their own designs.

## Add an essay

Pages CMS lists the self-hosted essays in `writing/`. The CMS and ChatGPT edit the same files. Use a filename such as `writing/building-a-prototype.html` for a new essay so it appears in both editors. A new entry in the CMS gets its filename from its title. Preserve the filename when revising a published essay so its URL keeps working.

Every self-hosted essay needs a title, a one- or two-sentence summary for the Writing card, a publication date, a hero image, an estimated reading time in whole minutes, and the finished body. When drafting in chat, propose a short, stable URL from the title and estimate the reading time from the final text. Include meaningful alt text for an informative hero and record the image’s actual width and height. Review the rendered draft, then publish the approved file to `main`. The date is display metadata. Saving a future date on `main` does not schedule publication. The repository is public, so keep private drafts in chat or a private workspace until publication.

```html
---
title: Building a prototype
published_on: '2026-12-07'
summary: What I learned from testing the first version.
minutes: 4
image: /assets/building-a-prototype.png
image_alt: The paper prototype beside the first working version.
image_width: 1600
image_height: 900
---

<p>Start the essay here.</p>
```

Use the hero’s root-relative asset path for `image`. The same image appears on the essay, its featured Writing card, and its link preview. The summary supplies the default link description. When replacing a cover, update its dimensions and description together. Both existing essays have explicit permalinks. The CMS preserves metadata outside the form, including permalinks and curated related links.

The homepage features the two newest local essays and lists earlier ones underneath. The article layout recommends the next older local essay. For a curated external recommendation, set `next_external` to an entry ID in `_data/external_writing.yml`. That file preserves the earlier Medium links in the same Writing section. Links to self-hosted essays use → and links to external essays use ↗.

## Add a project page

Create a Markdown file under `projects/` with a `title` in its front matter. It automatically uses the `content-page` layout, which supplies a heading and reading column inside the shared site header and footer. Set `layout: site` explicitly for a fully custom body.
