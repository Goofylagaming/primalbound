# Primalbound Colouring Books

This is the **publishing workspace** for the Primalbound colouring-book series, kept on the `coloring-books` branch **separate from the game's `main` branch**.

> **IMPORTANT:** The current illustrations and PDFs are **publishing proofs**, not approved retail files. Do not list them for sale until the art, print layout, licensing and platform disclosures pass review.

## Books

| Book | Title | Current status |
|---|---|---|
| 01 | [Adventures](Book-01-Adventures/) | 20-page proof assembled; 11–20 need quality review or rebuilding |
| 02 | [Dino Levels](Book-02-Dino-Levels/) | **ON HOLD** until Book 1 reaches 10 verified profitable customer orders |
| 03 | [Homes & Homesteads](Book-03-Homes-Homesteads/) | **ON HOLD** |
| 04 | [Merchants & Outfitters](Book-04-Merchants-Outfitters/) | **ON HOLD** |
| 05 | [Companions & Creatures](Book-05-Companions-Creatures/) | **ON HOLD** |

## Current launch decision (31 October 2026)

**ONLY Book 01 is actively being prepared for commercial release.** Books 02–05, hoodies, T-shirts, stickers, sourced products, paid ads and stock purchases are paused. There is no permission to quietly launch them while the first book is still unverified.

**Unlock condition:** 10 *real*, *paid*, *fulfilled* orders for Book 1, preferably from 10 unrelated customers, with positive contribution for every order after actual platform/processing costs, refunds, discounts and other direct charges. This is **not** a general revenue target and no test purchases, free sampler claims, fake records or owner self-purchases count. At this revision there are 0 orders verified from a connected platform. Track private order references and margin outside GitHub; never commit customer information.

**Active release checklist:** [Book 1 launch and quality gates](https://github.com/Goofylagaming/primalbound/issues/119), alongside [30-day sales validation](Book-01-Adventures/Listing/30_DAY_SALES_VALIDATION_PLAN.md).

**Current asset blocker:** Source PDFs and artwork are not available as binary files in this repository. Existing proof names/manifests do not demonstrate that 20 unique, full-resolution pages have passed commercial QA. Use the HVS E-Commerce v0.3.3 local proof reviewer and full-size printed proofs, and verify final upload files before publishing a Fourthwall digital product.

## Publishing standard for every book

- **Etsy digital:** 8.5 x 11 in PDF, 20 consecutive colouring pages (no blank interleaves), optionally with front matter and a separate individual-page ZIP.
- **Amazon KDP paperback:** 8.5 x 11 in PDF, colouring pages printed on one side with intentionally blank backs. Confirm the final page count and KDP cover template.
- Export a print-quality cover, a preview/contact sheet and listing copy **separately** for each book.
- Keep source artwork, digital PDF, KDP PDF, covers and selling assets inside their **own numbered book folder**.
- Check the actual image resolution and printed-page quality; simply upscaling or adding 300 DPI metadata does not increase original detail.
- Do not add these proof PDFs to the game's live website, build scripts or downloadable game releases.

## Recommended per-book folder structure

```text
Book-01-Adventures/
  README.md
  Artwork/
  Covers/
  Digital/
  Paperback/
  Previews/
  Listing/
```

Git doesn't store empty folders. Folders are established by files committed within them.

## Book 01 target filenames for manual binary upload

Add these PDF files to the corresponding folder **on this branch only**:

```text
Book-01-Adventures/Digital/Primalbound_Book1_Digital_24_Pages_NO_BLANKS_PROOF.pdf
Book-01-Adventures/Digital/Primalbound_Book1_20_Colouring_Pages_Only_PROOF.pdf
Book-01-Adventures/Paperback/Primalbound_Book1_KDP_44_Pages_SINGLE_SIDED_PROOF.pdf
```

Other proof assets (cover, individual images, contact sheet) can follow in `Covers/`, `Artwork/`, and `Previews/`.

**Binary upload status:** the branch and documents were created through the GitHub connector. The original PDF/PNG binary attachments are not yet committed. Use GitHub's `Add file → Upload files` for files up to 25 MB (or git on a computer for larger files). Avoid uploading the large 38 MB proof pack through the web uploader.

## Release checklist

- [ ] All illustrated pages are full size and inspected
- [ ] Game species/objects/characters match current Primalbound designs
- [ ] Page order, margins and print quality checked
- [ ] Cover master and KDP cover wrap approved
- [ ] Digital no-blank and paperback single-sided layouts verified
- [ ] Rights and marketplace AI disclosures checked
- [ ] Etsy files, listing text and preview finalised
- [ ] KDP Print Previewer and printed proof approved

**No publishing is complete just because a proof was committed to GitHub.**
