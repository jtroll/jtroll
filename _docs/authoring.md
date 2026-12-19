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

## Publish a House Concept update

Start from current `main`. Export the encrypted viewer, full model, mobile model and `manifest.json` into a directory outside the website checkout. Use a fresh build ID for changed files. Skip the model builder’s old Git upload step.

Run `python3 houseconcept/_publish.py /path/to/export` from the repository. It checks the export, uploads missing encrypted files, then compares each public download to its source and checks browser access from jtroll.com. It replaces the local manifest only after the entire build passes. Retry the same command after an interruption.

- For automated uploads, install `vercel-blob==0.6.4` in the build environment and supply the `houseconcept-assets` store’s `BLOB_READ_WRITE_TOKEN` through the environment. Keep credentials out of the repository and chat.
- For a release from chat with dashboard access, upload just the encrypted `.bin` files to the `houseconcept` folder of `houseconcept-assets` in JT’s projects. Keep the exact filenames. Run the same command with the export to verify the upload and prepare the manifest. This path needs only Python.
- Use `--check` for a read-only comparison. A different file at an existing URL requires a fresh build ID.

Publish only the verified `houseconcept/manifest.json` to `main` for a model update. Check the build ID at `https://www.jtroll.com/houseconcept/manifest.json` after Pages deploys. Keep the preceding build in Vercel for rollback. To roll back, restore its verified manifest from Git and publish that file.

## Reader features

The Writing section and every local essay share the signup component. RSS at `/feed.xml` is always available. The email form appears only when the reader service reports a configured sender. The reader service is hosted separately at https://jt-essay-readers.jtroll2165.chatgpt.site with its own source and private database. Configure a domain-restricted sending key as secret `RESEND_API_KEY` and a verified address as `FROM_EMAIL` there. Never put secrets, recipient addresses or confirmation links in this repository.

On a Pages build and on a recurring schedule, “Deliver new essays” asks the service to check the deployed `/essays.json`. The service reads only the production feed. A new URL queues the full article for confirmed readers. Editing an existing essay does not send a second copy. Keep permalinks stable. Do not publish drafts or staging copies in Writing. The queue sends up to 15 messages per run with a shared daily limit of 100 including signup attempts. Check the GitHub Actions run, the service's outbox and Resend delivery status if delivery stalls. Check the provider receipt before retrying a job in review.

Likes and anonymous public highlights use a random per-essay browser key. The highlights panel filters your passages and those from other readers. Sharing a selected passage alone creates a link without saving it publicly. If the text at that location changes, the reader sees a notice instead of the wrong quote.
