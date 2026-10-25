# Upload Book 01 proof PDFs and artwork to GitHub

The `coloring-books` branch and these destination folders exist. The artwork PDFs/PNGs cannot be sent as binary attachments through the currently connected GitHub text-file tools, so they need to be uploaded once from your device.

## Easiest option — GitHub website

1. Download `Primalbound_Coloring_Books_GitHub_Upload_Book1_PROOFS.zip` from the ChatGPT conversation.
2. On a desktop, **extract** the ZIP (do not upload the ZIP and expect GitHub to unpack it).
3. Sign into your GitHub account.
4. Open [Book 01 on the dedicated branch](https://github.com/Goofylagaming/primalbound/tree/coloring-books/Coloring-Books/Book-01-Adventures).
5. Confirm the branch selector at the top says **`coloring-books`**, not `main`.
6. Open `Digital/`. Choose **Add file → Upload files** and upload the two PDF files from the extracted `Digital/` folder. Commit changes to **`coloring-books`**.
7. Repeat for `Paperback/` (one PDF), `Covers/` (one PNG), and `Previews/` (one JPG).
8. Open each committed PDF on GitHub and use **Download**. The repo is private, so only signed-in people with access can download.
9. Leave the `main` branch unchanged; do not open or merge a PR for the proof-art branch.

The files are each under 25 MB and suitable for GitHub's usual browser uploader. The combined ZIP is NOT needed in the repository once its constituent files are uploaded.

## Resulting target layout

```text
Coloring-Books/
  Book-01-Adventures/
    Digital/
      Primalbound_Book1_Digital_24_Pages_NO_BLANKS_PROOF.pdf
      Primalbound_Book1_20_Colouring_Pages_Only_PROOF.pdf
    Paperback/
      Primalbound_Book1_KDP_44_Pages_SINGLE_SIDED_PROOF.pdf
    Covers/
      primalbound_dinosaur_adventure_cover.png
    Previews/
      Primalbound_Complete_20_Pages_Preview.jpg
    UPLOAD_MANIFEST.md
```

## Quality/publishing disclaimer

- These are **PROOF** editions, not ready to sell.
- Digital edition contains 24 pages and no blank interleaves.
- KDP-style paperback proof has 44 pages and intentional blank backs.
- Pages 11–20 were constructed from lower-fidelity panels, so inspect or replace them before publishing.
- The repo is for internal production, not your customer's public download link. Deliver digital orders through Etsy's buyer downloads and paperback orders via KDP.

## Later books

Use the same per-book layout under Books 02–05. Do not mix individual illustrations or PDFs between books.
