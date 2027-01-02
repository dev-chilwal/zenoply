# New Tools Research — candidate backlog

Research run 2026-08-03, four parallel angles: competitor catalog sweep (13 sites
fetched), client-side library feasibility (npm registry + bundlephobia, verified
same day), search-demand analysis (Google Autocomplete API queried live + SERP
proxies — **no fabricated volumes**; autocomplete presence is a floor, not a
magnitude), and dev/text/convert gap analysis (incl. it-tools' 80-tool registry).

Constraint unchanged: static export, everything client-side, no uploads, no paid
APIs, permissive licenses, heavy assets lazy-loaded + self-hosted.

## Headline findings

1. **FreeFormatter.com is shutting down** (farewell notice live as of Aug 2026).
   Its staples — XML formatter, string escapers (JSON/Java/XML/CSV), cron tools,
   HMAC, regex tester — are high-intent keywords about to lose their dominant
   result. Cheapest keyword-inheritance opportunity found.
2. **The "constraint-modifier long-tail" is the structural win.** Autocomplete
   shows 10+ size-target variants per seed ("compress pdf to 100kb/200kb/500kb",
   "image compress to 50kb", "resize image to 20kb"); the SERPs are tiny sites
   (pi7.org, 11zon.com, EMDs). Maps 1:1 onto tools Zenoply already has —
   programmatic pages over one template. Largely India-driven (form upload caps).
3. **India exam photo/signature resizer — verdict upgraded.** PDF-IMAGE-ROADMAP
   called this "feasible, unproven demand, incumbent entrenched" (ExamMint).
   New evidence: deep autocomplete ladders ("signature resize for ssc cgl",
   "signature resize 300x80 online", "photo resize for indian passport free")
   and a SERP of exclusively tiny Indian sites. Highest winnability of any
   candidate in the study. Demand signal is autocomplete+SERP proxy, still not
   absolute volume.
4. **LLM token counter is the newest open dev niche** — model-specific
   autocomplete ladder (claude/openai/gemini/deepseek), current rankers are
   GitHub Pages micro-sites. Rising 2025–26; absolute volume unknown.
5. **Head terms stay unwinnable** — password generator (password-manager brands),
   diff checker (diffchecker.com), regex tester (regex101), age calculator
   (calculator.net), typing/speed test, invoice generator head. Only niche
   variants are worth building; don't chase these as primary bets.

## Tier A — build next (high demand × small effort × clean licenses)

| Tool | Demand evidence | Implementation | Effort |
|---|---|---|---|
| ~~Exam photo + signature resizer (India)~~ **SHIPPED 14 Aug 2026** (`/image/exam-photo-resizer`) | Autocomplete ladders, tiny-site SERP — highest winnability found | Zero new deps — existing Canvas stack. The distinguishing requirement is the one every compressor ignores: exam forms set a **minimum** file size as well as a maximum, so the search targets a *band*. It probes full quality first (the opposite of `CompressImageToSize`, which probes the floor) because exam dimensions are small, making a full-quality encode cheap and usually already under the ceiling — and the largest fitting encode is also the one most likely to clear the floor; the same log-space interpolation then refines under the ceiling. Which end binds flips with pixel count, and that drove the design: at IBPS's 200×230 (46,000 px) a 20–50 KB band is only a 2.7:1–6.7:1 ask, so files land *under* the floor (measured 14,055 B at q=1.0 on a soft source), whereas SSC's 413×531 at the same band buys 1.87 bits/px and binds on the ceiling (49,579 B, 96.8% of budget, 7 passes). Under-floor is fixed by **enlarging the pixel dimensions** — legitimate because portals word dimensions as "preferred" while enforcing the KB range (IBPS says exactly that) — verified taking a soft 200×230 to 241×278 / 23,565 B in band. **Byte-padding deliberately not implemented**: it is what the incumbent Indian resizer sites do, and it produces a file claiming to hold information it does not; the shortfall is reported instead. Signature presets switch to contain-fit with white padding plus an optional luma-threshold background clean (which shrinks the file, so it needs the enlarge path more often). Presets only where published specs agree — bank figures verified against IBPS's official scanning/uploading PDF (photo 200×230 20–50 KB, signature 140×60 10–20 KB, LTI 140×60 20–50 KB); SSC, NTA and UPSC included with their sources named; handwritten-declaration omitted because the official doc's single dimension bullet covers three documents and is ambiguous. Every field is user-overridable and the UI says to confirm against the current notification | M |
| ~~EXIF viewer + remover~~ **SHIPPED 4 Aug 2026** (`/image/exif-viewer`) | Both in top-10 autocomplete; small-site SERP; perfect privacy-positioning fit | Built with `exifr` (MIT) for parsing, lazily imported. `piexifjs` proved unnecessary — the strip is a zero-dep container walk in `components/tools/stripMeta.js` covering JPEG segments, PNG chunks and WebP RIFF chunks, lossless for all three. WebP needs a shim: exifr does not speak RIFF, so the EXIF chunk's raw TIFF payload is passed to it directly | S |
| ~~QR code generator~~ **SHIPPED 5 Aug 2026** (`/dev/qr-code-generator`) | UPI QR base 670M→780M YoY; winnable angle: "qr code generator free no expiration" (×2 in autocomplete) — client-side static QRs literally never expire | Built on `uqr` (MIT, zero-dep, lazy-imported). Six payload types incl. Wi-Fi (with `;,:\"` escaping) and UPI. One run-length SVG path shared by the preview, the SVG download and the canvas PNG, so all three are the same geometry; PNG scale snaps to whole pixels per module. Warns on inverted colours, sub-3:1 contrast and a quiet zone under 4 modules. Verified by re-decoding every payload type × all four ECC levels with jsQR | S |
| ~~HEIC to JPG/PNG~~ **SHIPPED 15 Aug 2026** (`/image/heic-to-jpg`) | Top suggestion for bare "heic"; 4 competitors carry it; no giant owns the free-converter tail | Built on `heic-to` 1.5.2 (LGPL-3.0), **not bundled**: `scripts/copy-heic-assets.mjs` copies it to `public/heic/` next to its licence text and `components/tools/heic.js` loads it with a `webpackIgnore`d dynamic import. That is the licence requirement (a separate, replaceable shared library) and it also keeps 3 MB of base64-inlined wasm out of the webpack graph — upstream inlines the wasm, so there is **no separate .wasm to copy**, contrary to the plan above. The **CSP build** is the one shipped: its libheif is compiled with `DYNAMIC_EXECUTION=0`, so no eval in the decode path, same API and 1 KB smaller. Nothing is fetched until a file is actually converted. Verified in a real browser against the exact shipped bytes (sha256 match): a 64x48 HEIC decodes to PNG within **0.02/255** mean RGB of macOS's own decode of the same file and to JPG within 1.1/255 — the residual is JPEG quantisation, the decode is right. libheif **applies the `irot` flag**, confirmed by patching a fixture to `irot=1` and getting 48x64 back from a 64x48 file, so portrait iPhone photos land upright with no extra work; that is the bug that gives free HEIC converters their sideways-photo reputation. WebP output and the garbage-input path checked too. Batch conversion is **sequential** — a decoded 12 MP photo is ~50 MB of raw pixels — and the decoder loads before the loop so a network failure is not misreported as a bad photo. Canvas output carries no EXIF, which is a privacy win worth stating and is cross-linked to the EXIF tool | M |
| ~~Compress-to-size variants~~ **BOTH SHIPPED** — image 10 Aug 2026 (`/image/compress-image-to-size`), PDF 11 Aug 2026 (`/pdf/compress-pdf-to-size`) | 10+ autocomplete variants each for PDF and image | Zero new deps — `browser-image-compression` proved unnecessary, canvas `toBlob` does the whole job. Shipped **one page with a target input plus presets** (20/50/100/200/500 KB, 1 MB) rather than programmatic per-KB pages: same keyword coverage from the guide, no thin-content risk. The search is the interesting part — encoding costs the same at every quality and scales with pixel count, so it spends as few encodes as possible: two probes to bracket the answer, then guesses interpolated in **log-size space** (file size grows roughly geometrically with quality) rather than blind bisection, stopping once a result lands within 5% under budget. When even quality 0.05 is too big it shrinks the canvas by `sqrt(budget/floor)` clamped to 0.5–0.9 per round and searches again, up to 8 rounds. Files already under target are returned untouched — re-encoding an already-small JPG only loses detail and at a generous target can come out *larger*. Verified on the production build against a 2.42 MB 2400x1800 source: 50 KB → 51,065 B (99.7% of budget, no resize), 20 KB → 19,304 B with auto-resize to 1604x1203, WebP 50 KB → 51,082 B, and an unreachable 2 KB target with resizing off reports the shortfall and still offers the smallest result. **PDF variant (11 Aug)** reuses the same log-space search but over a whole document at one shared quality. Pages are rasterised once through the shared pdf.js loader and cached so the search never re-renders; the render scale adapts to page count to hold the cache inside a pixel budget (REF_MAX 1.6 = 115 DPI — rendering higher only makes probes costlier, since a document that could pay for more pixels is already under its limit and never rasterised), with a hard ceiling that names a too-long document instead of failing. Two PDF-specific wins: rounds that already dropped resolution bracket against q=0.6 instead of the ceiling, because a round that shrank until the *lowest* quality fits proves the highest cannot — that alone took a 100 KB run from 62 to 22 encode passes; and the container's structural overhead is measured from a real build rather than trusted from an estimate, so the file genuinely fits. Page boxes are written from the document's own point sizes, not the raster dimensions, so a page stays A4 at any DPI (verified: MediaBox `0 0 595 842` preserved — note `CompressPdf` gets this wrong and emits pages scaled by its render factor). Verified on the production build against synthetic 3-page/2.78 MB and 10-page/9.25 MB scans: every reachable target landed 97.8–99.3% of budget and never over (100 KB → 101,375 B in 7 passes, 200 KB → 203,459 B in 5, 500 KB/10pp → 501,513 B in 3, 30 KB → 30,030 B in 9). Structural overhead measured at ~329 bytes/page (3pp 1,606 B, 10pp 3,911 B) | S–M |
| ~~CGPA ↔ percentage calculator~~ **SHIPPED 6 Aug 2026** (`/convert/cgpa-to-percentage`) | Rich ladder incl. per-university formulas (VTU, GTU, SPPU, Mumbai) + "cgpa to gpa 4.0" | Pure math, zero new deps. Three modes: CGPA→%, %→CGPA, and grades→CGPA (credit-weighted, so the same engine serves SGPA and semester-weighted CGPA). Shipped only the three conversion rules that are actually documented — CBSE/CISCE ×9.5, standard 10-point ×10, VTU (CGPA−0.75)×10 — with a **custom multiplier** for everything else rather than hard-coding GTU/SPPU/Mumbai formulas that could not be verified; each preset names its formula in the dropdown label so the user can check it against their marksheet. All three round-trip exactly. 4.0-scale readout suppressed unless the CGPA is on a 10-point scale, since a custom multiplier may describe a 4-point one | S |
| ~~Number to Words — Indian rupees / cheque variant~~ **SHIPPED 7 Aug 2026** (`/convert/rupees-in-words`) | "number to words indian rupees / hindi / indian format" ladder | Zero new deps. Indian lakh/crore grouping done by recursing on the crore count, which is what makes 10^9 read "one hundred crore" and 10^12 "one lakh crore" instead of inventing scale words; international short scale behind a toggle. Three wordings per amount (cheque line / lower-case invoice line / bare number). Paise rounded on the digit string, not via floats, so 99.999 carries to One Hundred exactly. Conversion sits in a plain `rupeesWords.js` module so it is testable in node — verified against a table of known cases. **Hindi/Devanagari output deliberately not shipped**: 1–99 are all irregular words, and a hand-built table risks being confidently wrong — revisit only with a verifiable source | S |
| ~~LLM token counter~~ **SHIPPED 9 Aug 2026** (`/dev/token-counter`) | Model-specific ladder, micro-site SERP, rising | Built on `gpt-tokenizer` (MIT), **pinned to 3.4.0** because the per-token view uses `bytePairEncodingCoreProcessor.tryDecodeToken` — an internal — with a documented fallback. One encoding imported at a time so the 0.5–2.2 MB BPE tables each land in their own lazy chunk (o200k 2.1 MB, cl100k 960 KB, p50k/r50k 512 KB) and never touch the shared bundle. Shipped one page with an encoding selector rather than per-model pages: the encoding is the durable fact, model names churn. The chip view is 1:1 with the ids via one `TextDecoder` fed token by token — `decodeGenerator` merges tokens (24 in, 21 out on a ZWJ emoji) and `decode()` carries streaming state between calls, so neither is safe to count. Claude/Gemini/Llama/Mistral/DeepSeek are labelled "estimate only" with the characters÷4 basis named, the o200k count shown as a reference, and a pointer to each vendor's counting endpoint. Context window and price-per-1M are inputs, not baked-in tables, so neither goes stale. `<\|endoftext\|>` counts as the literal tokens it spells (`encode()` throws on it by default). Verified against node and against tiktoken's documented `[83, 1609, 5963, 374, 2294, 0]` | S–M |

## Tier B — market-standard PDF gaps (4+ competitors carry them; reuse existing stack)

| Tool | Competitors | Implementation | Effort |
|---|---|---|---|
| ~~Protect PDF (add password)~~ **SHIPPED 16 Aug 2026** (`/pdf/protect-pdf`) | 7 — glaring gap: we have Unlock but not Lock | Zero new deps — reuses the `@neslinesli93/qpdf-wasm` asset the password gate already self-hosts. Uses the **modern flag form** `--encrypt --user-password=X --owner-password=Y --bits=256 --`, not the positional `--encrypt user owner 256 --` above, so a password starting with `-` cannot be parsed as an option (verified: `--bits=40` as the literal password still yields AESv3). The same password is set as **both** user and owner, deliberately: PDF's owner password only gates permission flags, which are advisory bits any reader may ignore and any tool can strip — including our own Unlock PDF — and qpdf **hard-refuses** the empty-owner alternative at 256-bit ("insecure as it can be opened without a password") unless `--allow-insecure` is passed. So permission checkboxes were **not shipped** rather than shipped as decoration; the tool copy and guide both say why. UI is dropzone + password + confirm + reveal toggle + length-weighted strength hint + an unrecoverable-password warning; `autoComplete="new-password"` so browsers don't offer to save a one-off document password. Deliberately does **not** import pdf-lib (qpdf does the whole job) so no second PDF library enters the route chunk for a cosmetic page count. Free bonus from the gate: dropping an already-encrypted PDF prompts for the old password on intake, making this a change-the-password flow in one pass. Verified in a real browser against the deployed `qpdf.wasm` with the Emscripten glue **sha256-pinned to node_modules before it was executed**: encrypt rc 0, R = 6, AESv3 for stream/string/file; locked file refuses even `--show-npages`; wrong password rejected with the exact "invalid password" string the gate's regex keys on; page count and page text identical through `--qdf` round trip; non-ASCII (Devanagari + emoji) and leading-dash passwords round-trip. Output then fed through the **live** Unlock PDF gate end to end: detected, wrong password refused, correct password accepted | S |
| ~~Crop PDF~~ **SHIPPED 22 Aug 2026** (`/pdf/crop-pdf`) | 6 | Zero new deps — pdf-lib for the boxes, the shared pdf.js loader for the drag-select preview, reusing the existing `.crop-stage` / `.crop-box` styles and pointer-capture drag from `CropImage`. Cropped **in place**: only the page boxes are rewritten and no drawing instruction is touched, which is at once why text stays vector-sharp, why links/bookmarks/form fields/comments survive unmoved (their coordinates are absolute page-space and the origin does not move), why it is instant on a long document, and why the file size barely moves. **Both** CropBox and MediaBox are written — CropBox alone is what the spec calls a crop, but print pipelines lay out from the MediaBox and would ignore it, so the trim would appear to silently fail on the one machine that mattered; Bleed/Trim/Art are clipped into the new page rather than dropped. Geometry sits in `components/tools/pdfCrop.js` so it runs in node (the `rupeesWords.js` pattern). Three things had to be right: the drag box is in **display** space (origin top-left, y down, after /Rotate) while the boxes are unrotated page space, so on a /Rotate 90 page trimming the displayed top trims the stored *left* — /Rotate is left untouched; a PDF rect is "any two diagonally opposite corners" so a legal MediaBox may be written upper-left first and pdf-lib's `asRectangle()` returns a **negative width**, which every box is normalised against first (pdf.js normalises internally, which is exactly why such a file renders fine while the maths around it does not — note `pdfResize.js` still carries this latent issue); and the MediaBox origin is not always (0,0) and the CropBox may already be smaller, so the crop is taken against CropBox-clipped-to-MediaBox. The crop is carried as **fractions of the displayed page**, not absolute points: that is what the drag produces, it keeps "top" meaning top on a page whose /Rotate differs from its neighbours, and it cannot go degenerate on a mixed-size document the way a fixed 20 mm trim can (which would have to be silently clamped into some other crop than the one drawn). Auto-trim measures where the ink stops, and the interesting part is the noise rule: ink alone is not enough because one speck of scanner dust holds the whole margin open, so a pixel counts only once its 3x3 neighbourhood holds 3 inked pixels. That connectedness test deliberately replaced a per-row/per-column count, which **reports a page blank when its only content is a 1px vertical hairline** — every row holds a single inked pixel and none clears an axis threshold. Blank pages return null and are skipped rather than read as full-bleed; long documents are sampled evenly and the number sampled is reported rather than silently capped. Verified: **178 node assertions** (geometry, all four rotations, offset origins, reversed rects, despeckle incl. the hairline and speck/pair/trio cut-offs, Bleed/Trim/Art clipping, partial-range crops) plus **672 cross-checks against real pdf.js 4.10.38** — `displayToPage` matches `convertToPdfPoint` at 25 points across 11 page configurations, the cropped viewport equals the size the UI promised, /Rotate and links survive. Then in a **real browser** against pdf.js hash-pinned to `node_modules` and zenoply's **own deployed worker**: render → `getImageData` → auto-trim landed within **1.27pt (one raster pixel)** of analytic truth on both an unrotated and a /Rotate 90 page, where ignoring rotation would have been **357.7pt** wrong. The hidden-tab rAF stall reproduced live and the shipped MessageChannel scheduler in `pdfjs.js` fixed it — that workaround is load-bearing for this tool. The copy and guide both say a crop **hides rather than deletes**, verified in both directions: pdf.js drops the off-crop glyphs when extracting text (so a crop can pass a text-extraction check and look redacted), while the content stream still holds every word and restoring the page box returns them. Dev-server verification of the React component itself was not possible (blocked in scheduled runs); checked on the live site after deploy | M |
| ~~PDF form filler + flatten~~ **SHIPPED 23 Aug 2026** (`/pdf/fill-pdf-form`) | 4 | Zero new deps — pdf-lib only, no pdf.js, so this is node-verifiable end to end. Logic lives in `components/tools/pdfForm.js` (the `rupeesWords.js` pattern) — **107 assertions**, including cross-checks against real pdf.js 4.10.38. `form.flatten()` was **not** usable as-is; three pdf-lib behaviours are load-bearing. (1) `flatten()` and `removeField()` both resolve a widget's appearance ref, which throws "Unexpected N type: undefined" for any widget with no /AP /N — and `PDFSignature.needsAppearancesUpdate()` returns **false**, so nothing ever generates one. An ordinary form ending in a signature box therefore cannot be flattened at all by stock pdf-lib (asserted in the suite: pdf-lib's own `flatten()` throws on the fixture this tool handles). Every bare widget is given an empty form XObject first. (2) `removeField()` un-links annotations by their **appearance** ref rather than the widget ref, so on a form whose fields and widgets are separate objects — radio groups always, and most real forms — flatten deletes the widget objects but leaves dangling references in `/Annots`; those are pruned and the emptied AcroForm dropped, so a flattened file is genuinely non-interactive rather than merely field-less. (3) Appearances are redrawn with a WinAnsi Helvetica, so Devanagari, CJK, emoji **and the rupee sign U+20B9** throw at save with a message naming only the codepoint. Appearances are therefore generated **one field at a time**, so a single bad value cannot sink the document: the value is still written, `NeedAppearances` is set so a real reader draws it, and only *flattening* is refused — flattening would bake in an appearance that does not exist and lose the answer. The UI warns per field while typing, naming the exact characters, using pdf-lib's own encoder rather than a hand-rolled WinAnsi table, with pdf-lib's `cleanText()` pre-strip set (tab, the newline family, NEL/LS/PS) excluded — those never reach the font and reporting them would flag every multiline field. Read-only fields are shown with their value but never written; signature fields are listed and left alone rather than faked, since no browser tool holds your certificate; XFA forms are detected by name, as their fields are not in the AcroForm at all. Labels prefer `/TU` — the tooltip, which on a well-made form holds the real question while `/T` holds a database key. Loaded with `updateMetadata:false`, so filling does not re-stamp Producer/ModDate (asserted). Verified: flattened values are painted into the page — pdf.js extracts them from **page text**, where the same file unflattened yields none but reports them as **field values** — page count, read-only values and pre-existing values all preserved, no dangling refs, and the drop-and-download-untouched path round-trips every field kind unchanged. Live browser verification of the React component was **not** possible (dev servers are blocked in scheduled runs); the component compiles into the production build and its initial render is in the static HTML, and it uses no pdf.js — only pdf-lib plus the existing wasm password gate | M |
| ~~Extract images from PDF~~ **SHIPPED 24 Aug 2026** (`/pdf/extract-images-from-pdf`) | 4 | Zero new deps — `fflate` proved unnecessary. Every file this packs is already compressed (PNG carries a deflate stream, JPEG its own entropy coding), so a **store-only ZIP writer** in `components/tools/zip.js` (~90 lines incl. a CRC-32 table) does the whole job and runs in node, which is where it is tested. The plan above was pdf.js → canvas → PNG for everything; the shipped tool does better than that. **"Original" hands back the photographer’s own JPEG byte for byte** — most PDFs store an embedded photo as the untouched source file, so pdf-lib reads the raw stream and it is handed over with no decode/re-encode round trip at all (asserted: sha256 of the extracted bytes equals the source .jpg). That is only safe when the stored bytes would open correctly alone, so a pass-through requires `/Filter` to be exactly `/DCTDecode`, no `/Decode`, `/SMask`, `/Mask` or `/DecodeParms` (which may carry ColorTransform, deciding whether three components are YCbCr or already RGB), a grey/RGB colour space (Device, Cal, or ICCBased with matching `/N`), **and** the JPEG’s own SOF header agreeing on the component count — a 1-component JPEG under an Indexed space is palette indices, not grey. CMYK, indexed, inverted and soft-masked images fall through to pdf.js, which understands all of it. Three pdf.js behaviours are load-bearing. (1) **Dedup must key on the PDF object reference, not the pdf.js object id**: the second page to draw a shared image gets a *different* id (`g_d0_img_p1_1` vs `img_p0_1`) routed through `commonObjs`, but both resolve to the same `ref` string (`"4R"`, from `dict.objId = ref.toString()` — a string in the browser too, not a cloned Ref object). Keying on the id saves a logo once per page. (2) **Pages are never `cleanup()`ed during the sweep**: for a shared image the worker asks the *main thread* to `CopyLocalImage` out of an earlier page’s store, and a cleared store makes that lookup fail — at which point nothing ever resolves the callback, so the resolve is also given a timeout rather than being allowed to hang. (3) `objs.get()` can resolve to **null** for an image that failed to decode. Masks (`paintImageMaskXObject*`, `paintSolidColorImageMask`) and pdf.js’s inlined postage-stamp images are counted but not extracted — they are one-colour stencils and dither tiles, not photographs — and the count is what lets the empty state say “this PDF’s graphics are vector art” instead of just “nothing found”. Canvas detail: `putImageData` **overwrites alpha rather than blending**, so a white rectangle painted underneath is simply erased; JPG output composites onto white in JS (`flattenOntoWhite`) instead. Verified: **109 node assertions** (66 pure + 43 against real pdf.js 4.10.38, incl. a hand-built PDF wrapped around known sample bytes so every pixel of the RGB and 1-bit conversions is checked against what went in, row padding included), the zip validated with Info-ZIP `unzip` and Python `zipfile` (sha256-identical entries, UTF-8 names, timestamps) — real `unzip` caught a genuine bug, an EOCD reporting the central directory 12 bytes too long because `pos` had already advanced into the record. Canvas encoding verified in a **real browser** (dev servers are blocked in scheduled runs): PNG round-trips opaque pixels bit for bit and alpha exactly, JPG composites to within 1/255, and the **ImageBitmap** path browsers take for JPEGs gives identical pixels to the raw-data path. Measured across all 256 alpha values, the single inexactness is the colour *under* a partly transparent pixel, which canvas stores premultiplied (error ≈ 255/2a) — the copy says so rather than claiming PNG is exact everywhere. **Follow-up worth considering:** a hand-rolled PNG encoder over `CompressionStream("deflate")` would remove even that, and the CRC-32 it needs already exists in `zip.js` |
| ~~Resize/scale PDF pages (A4↔Letter)~~ **SHIPPED 21 Aug 2026** (`/pdf/resize-pdf-pages`) | 4 | Zero new deps — pdf-lib only, no pdf.js. Built **in place**, not with the `embedPage` + `drawPage` plan above: re-drawing a page as a form XObject flattens it, so links, form fields, comments and outlines are all lost — the one thing worth having over the incumbents. Keeping the page costs three things pdf-lib will not do for you, and all three are load-bearing. `setSize()` **only follows the CropBox when it already equals the MediaBox**, so a cropped page would keep its old, now-wrong crop (both boxes are written explicitly; Bleed/Trim/Art squared up when present). The **MediaBox origin is not always (0,0)** and content coordinates are relative to it, so it is subtracted out or the page lands offset — verified against a `[9 9 621 801]` fixture. And `scaleAnnotations()` scales annotation rects about the origin but **cannot translate them**, so centring the content would strand every link; the full affine transform is applied to Rect/QuadPoints/Vertices/L/CL/InkList instead, with RD scaled only because it holds inset differences rather than points. **/Rotate is left untouched** and handled by swapping the *stored* box: a page displayed landscape because it carries /Rotate 90 is stored portrait, so the target is swapped back before writing, and fitting happens entirely in unrotated space — valid because rotation is rigid and cannot change how much of the box the content fills. Orientation defaults to keep-each-page's, so a landscape chart in a portrait report becomes landscape A4 rather than being turned on its side. Operator order is asserted, not assumed: `scaleContent` wraps first and `translateContent` wraps that, giving `[translate][scale][original]`, so the effective transform is translate(scale(p)). Geometry sits in `components/tools/pdfResize.js` so it runs in node (the `rupeesWords.js` pattern) — **428 assertions**: 101 pure-geometry, 102 round-trips against **real pdf.js** text-item transforms, viewport sizes after /Rotate, annotation rects and the content-stream operators, and 225 against genuine third-party PDFs (macOS 26.6.2 and Mac OS X 10.13.4 Quartz) confirming every glyph lands at scale*src + offset, text is preserved and nothing falls outside the page, plus blank-page and degenerate-CropBox cases. Then verified **end to end on the production build in a real browser**: four documents resized through the shipped bundle, the exact output bytes carried back into node and re-checked (27 more assertions) — A6→A4 lands at exactly 2x, and file size moves <1%, which is the tool's own copy point that resizing is not compressing | M |
| ~~PDF to PNG~~ **ALREADY COVERED — do not build** | 3 | Checked against the code on 20 Aug 2026: `PdfToJpg` already ships a JPG/PNG `Segmented` toggle and writes `page-N.png`, so a separate tool would be a functional duplicate of a live tool, not a new capability. The only thing a `/pdf/pdf-to-png` page would add is the URL, and a second page whose tool is identical is a thin-content risk rather than a free keyword. If the "pdf to png" query is worth chasing later, the honest way is a guide or a section on the existing tool page, not a cloned tool | — |
| ~~PDF to Text (.txt)~~ **SHIPPED 20 Aug 2026** (`/pdf/pdf-to-text`) | 2 | Zero new deps. Not a repackaging of PDF to Word but a split of it: the text-recovery logic moved out of `PdfToWord` into `components/tools/pdfText.js`, so both tools read a page identically and the rules run in node (the `rupeesWords.js` pattern). The differentiator over every download-only converter is that the text lands in an **editable box on the page** — the actual intent behind "pdf to text" is usually to copy, not to acquire a file — plus a page range and optional page markers, neither of which PDF to Word has. Two behaviours are worth recording. Real pdf.js does not hand back clean items: it emits **empty-string items** at line starts and, between two separately-positioned words, **its own zero-height `" "` item** — so the height fallback (`transform[3]` when `height` is 0) and the already-ends-in-space check are load-bearing, and without them "Invoice Total" comes out doubled or joined. And a page yielding no text must not leave a hole: `assembleText()` collapses runs of 3+ newlines, while the page marker still records that the page exists, which is how a reader tells "this page held no text" from "this page is missing". The .txt carries a **UTF-8 BOM** so Notepad on Windows stops falling back to the system code page on accents and non-Latin scripts. Verified: 22 node assertions over synthetic items — incl. explicit **parity with the pre-refactor `PdfToWord` code paths**, so the split cannot have changed Word output — plus 7 over **genuine pdf.js 4.10.38 text items** for a real 3-page PDF (wrapped paragraph + address block, positioned-word pair, deliberately blank page 3), generated and extracted in a real browser against **our own deployed worker**, sha256-matched to `node_modules`. Items were carried back into node so the assertions ran against the file on disk rather than a retyped copy | S |
| ~~PDF metadata viewer/editor/remover~~ **SHIPPED 19 Aug 2026** (`/pdf/pdf-metadata`) | 2 | Zero new deps — pdf-lib only. Two non-obvious behaviours shaped it. **pdf-lib re-stamps its own Producer and a fresh ModDate on every save** unless loaded with `updateMetadata:false`, so the naive build of this tool hands back a file carrying brand new metadata — and advertising the remover. **Deleting a `/Metadata` entry only unlinks the object**: the XMP packet stays in the saved bytes and `strings file.pdf` still prints it, verified (the author name survived a delete-only strip). Each block is therefore overwritten with an empty stream *before* its reference is dropped. Scope is the 8 info-dictionary fields plus the three places no reader displays — document XMP, per-page XMP and PieceInfo. The **edit** path also drops XMP rather than rewriting it, because some readers prefer XMP over the info dictionary and a stale packet would override the field the user just set; serialising correct XMP was judged worse than removing it. Keywords round-trip exactly via a single-element array (`setKeywords` joins on space); an untouched date keeps its seconds rather than being truncated by the minute-resolution `datetime-local` input; clearing a box deletes the key instead of writing an empty string. Logic sits in `components/tools/pdfMeta.js` so it runs in node (the `rupeesWords.js` pattern) — **41 assertions** over a synthetic fixture (document XMP + per-page XMP + PieceInfo), a **real macOS Quartz PDF** whose Producer names the OS version and build, the edit path (non-ASCII, exact keywords, cleared field, date-seconds) and a bare PDF: no source string survives the clean, no pdf-lib stamp, page count and content preserved. Live browser verification was **not** possible (dev servers are blocked in scheduled runs) — the tool uses no pdf.js, only pdf-lib plus the existing wasm password gate | S |

## Tier C — dev/text/convert pair completions (all S, mostly zero-dep)

Cheapest wins first — each completes an existing cluster and cross-links:

- ~~**JSON to YAML**~~ **SHIPPED 26 Aug 2026** (`/convert/json-to-yaml`) — zero
  new deps; `js-yaml` was **not** used, and the plan's `dump()` would have been
  wrong twice over. (1) **`JSON.parse` is lossy for exactly the values people
  check.** It rounds `12345678901234567890` to `12345678901234567000` and
  rewrites `1.50` as `1.5` — a config file's IDs and version pins. So
  `components/tools/jsonYaml.js` hand-rolls a JSON parser that keeps every
  number as its **original literal text** and only ever re-emits that text. The
  one deliberate rewrite is exponents: `1e5` is written `1.0e+5`, because the
  YAML 1.1 resolver's float regex demands both a `.` in the mantissa **and** a
  signed exponent, so a bare `1e5` loads as a *string* under Psych/PyYAML while
  being a float under 1.2. (2) **YAML types unquoted scalars by shape**, so
  `isPlainSafe` quotes the **union** of the 1.1 and 1.2 resolvers rather than
  either alone — `NO` (Norway), `yes`/`no`/`on`/`off`/`y`/`n`, `1_000`, `017`,
  `0x1F`, `0b101`, `1:30`, `.inf`, `2026-08-25`, `<<` — because you rarely know
  which loader reads the file at the other end. Keys get a *stricter* rule
  still (any bare `:` quotes the key), since a re-typed key is as damaging as a
  re-typed value. Multi-line strings become **literal block scalars** with the
  right chomping indicator, falling back to double-quoted — exact, because
  YAML's double-quoted style is a superset of a JSON string — where a block
  cannot be faithful: a space-led or empty first line (indentation would be
  mis-detected), a trailing space on any line (silently dropped), 2+ trailing
  newlines (depends on blank lines at the end of the block surviving), or any
  tab. Nested sequences pad the dash to the child column (`-   - 1` at a
  4-space indent), which a naive `- ` emitter gets wrong for any indent != 2.
  Duplicate keys resolve last-wins (matching `JSON.parse`) and the **count is
  surfaced in the UI** rather than silently dropped, since YAML cannot express
  a duplicate key at all. Verified by round-tripping **45 cases through Ruby's
  Psych 5.3.1** — a real YAML 1.1 loader — at *both* 2- and 4-space indents,
  with the loaded tree walked so any non-JSON-native result (Date, Integer key,
  Symbol, Infinity) becomes a marker string: without that, a date-typed value
  would serialise straight back to the string it started as and the test would
  pass while the bug shipped. Then driven end to end in a **real browser
  against the production build** (`next build` + static serve of `out/`, since
  dev servers are blocked in scheduled runs) — conversion, both indents, the
  error path, the duplicate notice and literal preservation all checked on the
  shipped bundle, console clean. PyYAML was not installed on the host; Psych is
  the same YAML 1.1 schema and was used instead
- ~~**HTML Beautifier**~~ **SHIPPED 4 Sep 2026** (`/dev/html-beautifier`) — zero
  new deps; `js-beautify` was **not** used. Parser and emitter are hand-rolled
  in `components/tools/htmlFormat.js` (the `xmlFormat.js` pattern) so they run
  in node, which is where they are tested, and so the whitespace contract could
  be chosen rather than inherited. The contract: **the output differs from the
  input only in whitespace, and only where CSS does not render it.** That is
  stronger than what a beautifier normally promises, and it is the tool's whole
  point, because HTML is the format where pretty-printing is not free: **a
  newline collapses to a space, not to nothing.** Splitting
  `<span>a</span><span>b</span>` across two lines renders "a b" instead of
  "ab" — a one-space layout shift that breaks a pill row or an icon sitting
  flush against its label, shows up in a diff as pure whitespace, and is what
  essentially every other beautifier does. So a line is only ever broken next to
  a **block-level** boundary, where the whitespace-processing model drops it;
  anything holding text or inline tags stays on one line with its character data
  copied byte for byte. Four more things drove the design. (1) **Every token is
  emitted as a raw source slice**, so attribute order, quoting (double, single
  or none), bare booleans and tag-name case survive untouched and no tag is ever
  added or removed — lower-casing `<MyComponent>` breaks a Vue build and adding
  a `</li>` changes what a framework parses. Optional end tags (a bare `<li>`,
  `<p>`, `<tr>`, `<td>`) are resolved for *indentation only*, and the count is
  reported rather than filled in. (2) **An unknown tag is `display: inline`**,
  which is what a browser does with a custom element, so web components are
  inline by default; the override is a checkbox, off by default, and is the one
  option that can change rendering. (3) `<svg>` is **block-like inside and
  inline outside** — it is a replaced inline box in HTML flow, so its insides
  are laid out freely while a break beside it is not taken unless it is alone in
  its parent. (4) **Script and style are shifted, never rewritten**, and the
  shift is skipped when the block holds a template literal or a
  backslash-continued string, where a line's leading spaces are part of a value;
  `pre`/`textarea` are verbatim, with no newline after `<pre>` (the parser eats
  it), and an inline `style="white-space: pre"` is honoured. Verified against
  **parse5**, the reference HTML5 tree builder, installed outside the project so
  nothing enters the bundle. Four invariants per document: non-whitespace bytes
  identical, parse5 tree identical after whitespace normalisation, the rendered
  text of every block box identical under an **independently written** model of
  CSS whitespace processing, and idempotence. **627 checks over 46 documents x
  12 option combinations**, plus **700 over the site's own 175 built pages**,
  plus negative controls proving each invariant fires — then the whole suite
  re-run against a **terser-minified build**, so the bytes that ship are the
  bytes tested. The invariants earned their keep, catching three real bugs: an
  implicitly-closed element's source range ran past the tag that closed it and
  emitted that tag twice; `<svg>` was classified block-level when it is inline
  in HTML flow; and a whitespace-only line was left where an omitted end tag
  would have gone. A fourth finding was a design one — a `trimText` switch
  copied over from the XML formatter was **removed**, because in HTML the
  whitespace at a block element's content edges is never rendered, so making the
  trim optional bought nothing and made formatting non-idempotent. Browser
  verification was **not** possible this run: dev servers and browser navigation
  are both blocked in scheduled runs, so the minified-bundle suite stands in
  for it
- ~~**XML to JSON**~~ **SHIPPED 6 Sep 2026** (`/convert/xml-to-json`) — zero
  new deps; `fast-xml-parser` was **not** needed, because `xmlFormat.js`
  already parses XML into a tree with attributes, CDATA and entities intact, so
  the converter is an emitter over that tree. Logic lives in
  `components/tools/xmlJson.js` (the `jsonYaml.js` pattern) so it runs in node,
  which is where it is tested. There is no canonical XML→JSON mapping — XML has
  attributes, ordered mixed content, comments and namespaces and JSON has none
  of them — so every design decision here is about making a loss **loud rather
  than silent**, and each one is surfaced in the UI as a warning. Four things
  drove it. (1) **Entities must be decoded, which is the one thing
  `xmlFormat.js` deliberately does not do** — JSON has no entity syntax, so
  leaving `&amp;` in a string is simply wrong. Decoding means enforcing what a
  parser enforces: a numeric reference outside XML's legal Char range (`&#0;`,
  `&#xD800;`, `&#xFFFE;`) is an **error, not a character**, and an undeclared
  named entity — `&nbsp;` is the usual one, it is HTML's, not XML's — is
  reported and left literal rather than guessed at from HTML's table. (2)
  **Attribute-value normalisation and line-ending normalisation are real and
  are usually skipped.** A parser turns a literal tab or newline inside an
  attribute value into a space and CRLF into LF everywhere *before* the
  application sees the value, while `&#9;` and `&#13;` survive — a converter
  that ignores this disagrees with every XML parser on any document containing
  either. (3) **A repeated element is an array and a single one is not**, which
  is the bug that outlives the conversion: the output *shape* is decided by the
  data rather than the schema, so `items.item.map()` breaks on the first record
  whose list holds one entry. It cannot be fixed silently (both shapes are what
  people ask for), so it is an option — "Always arrays" — and, whenever
  repeat-counting actually decided a key's shape, a warning. (4) **Values stay
  strings unless asked otherwise**, and type conversion only emits a number when
  `String(Number(s)) === s`, so `007`, `1.50`, `+1` and anything past 2^53 stay
  text where a `parseFloat` converter damages all four. Attributes get a `@`
  prefix by default because an attribute and a child element may legally share a
  name (`<book id="1"><id>2</id></book>`), and with an empty prefix the
  collision is *reported* rather than silently resolved. Namespace stripping
  also drops the now-meaningless `xmlns` declarations and reports names that
  collide once their prefixes are gone. **Verified in three layers.** 336 node
  assertions on the source, of which **234 are cross-checks against expat** via
  `python3` — an independently written mapper consuming expat's event stream,
  over 26 documents × 9 option sets, compared key-order-sensitively, so expat
  rather than a second copy of the same guess decides what the entities,
  attribute values and line endings resolve to. Four deliberate defects
  (dropping attribute normalisation, CRLF folding, whitespace-run dropping, the
  CDATA trim guard) each fail 8–12 assertions, so the suite demonstrably has
  teeth. Then **638 assertions against the shipped minified bytes**, pulled out
  of the built chunk with a webpack-runtime shim and driven through the *real*
  component with stubbed hooks — so the path exercised is state → options →
  conversion → OutputBox, not a re-import of the source — of which 624 compare
  against expat. Finally the same shipped bytes run in a **real browser engine**
  over all 624 cases with zero mismatches and zero throws. Worth recording for
  future runs: `preview_start` is now blocked outright in scheduled runs (not
  just `next dev`), so the static-server route noted below no longer works;
  the browser check was done by inlining the two chunk modules into a
  standalone page opened over `file://`. Two constraints there — the pane
  converts the file to a `data:` URL, which is an **opaque origin and therefore
  not a secure context, so `crypto.subtle` is undefined** (compare per-case
  hashes with a plain JS function instead), and anything over roughly half a
  megabyte fails to open at all. **JSON to XML shipped 7 Sep 2026**
  (`/convert/json-to-xml`), closing the pair — see the bullet below
- ~~**XML Formatter**~~ **SHIPPED 27 Aug 2026** (`/dev/xml-formatter`) — zero
  new deps; `xml-formatter` was **not** used. The parser and emitter are
  hand-rolled in `components/tools/xmlFormat.js` (the `jsonYaml.js` pattern) so
  they run in node, which is where they are tested, and so the whitespace
  contract could be chosen rather than inherited. That contract is the whole
  tool: **character data is never altered, only markup is normalised.** It is
  what makes an element holding real text — mixed content, `<p>Hello
  <b>world</b>!</p>` — stay on **one line**, because indenting its children
  turns the string `Hello ` into a newline plus indentation. That is not a
  hypothetical: it is what every child-per-line beautifier does, it renders
  wrong in a browser and fails a signature check, and it is invisible until
  something downstream complains. Only elements whose content is entirely other
  elements are indented. Whitespace **around** a text value is the boundary
  case — trimming `<name>\n  Bob\n</name>` to `<name>Bob</name>` is what
  everyone wants *and* is strictly an edit — so it is a switch (default on)
  that `xml:space="preserve"` overrides in both directions, and entities are
  passed through as written rather than decoded (re-encoding `&#233;` would
  change the bytes of a document that may be signed). Doubles as a validator:
  mismatched/unclosed tags, the bare `&`, `<` in an attribute value, unquoted
  or duplicated attributes, text outside the root, unterminated comment/CDATA,
  `--` inside a comment and a misplaced XML declaration, each with a line and
  column. **Verified with 350 node assertions.** The strong ones are the
  cross-checks: 15 real-world documents (RSS, POM, SOAP, SVG, XHTML, sitemap,
  Android layout, DOCTYPE with an internal subset, Devanagari) formatted in 5
  option combinations, each output re-parsed by **expat** via `python3` and its
  canonicalised parse tree compared against the input's — so any change to
  character data fails the test — and re-validated with **xmllint**; plus
  idempotence and `beautify(minify(x)) === beautify(x)` on every document, and
  **verdict agreement with xmllint on 27 malformed and 27 well-formed
  documents**, which is what caught three real divergences: a whitespace-only
  element emitting `<a>\n</a>`, `<!DOCTYPE a <a/>` being accepted because the
  scan for `>` found the root element's, and an over-strict reserved-target
  rule that would have rejected `<?xmlfoo?>` (libxml2 warns and accepts). The
  one deliberate divergence — a multi-root **fragment** is a warning here and
  an error to a real parser, since people paste fragments — is asserted in both
  directions so it cannot drift. Then driven end to end in a real browser
  against the **production build** (dev servers are blocked in scheduled runs):
  all three indents, both modes, both switches, the error path and the fragment
  warning, console clean, no mobile overflow
- ~~**String escapers**~~ **SHIPPED 30 Aug 2026** (`/dev/string-escaper`) — zero
  new deps, and shipped as **eight** targets rather than the four planned:
  JSON, JavaScript/TypeScript, HTML, XML, CSV, SQL, regular expressions and
  POSIX shell, with an Unescape direction on the six that reverse cleanly. All
  rules live in `components/tools/escapeString.js` (the `jsonYaml.js` pattern)
  so they run in node — which is the point, because each one is tested against
  the **real consumer** of its format rather than a second implementation of
  the same guess: `JSON.parse` for JSON (output is byte-identical to
  `JSON.stringify`, incl. ES2019 well-formed escaping of unpaired surrogates),
  `new Function()` for all three JS quote styles, python's `html.entities` name
  by name plus full-string agreement with `html.unescape`, **expat** parsing the
  XML back in both text and attribute position, python's `csv` module reading
  every field, **sqlite3 actually executing `SELECT '<escaped>'`** and returning
  the value, and **bash** passing the quoted argument through `printf`
  unchanged. **1247 assertions**, then the shipped bundle driven end to end in a
  real browser against the production build (dev servers are blocked in
  scheduled runs): all eight formats, every option, both directions, console
  clean, no mobile overflow. Four things the cross-checks forced, none of them
  obvious. (1) **XML normalises a literal carriage return to a line feed**
  before the application sees it, and inside an attribute value turns tab and
  newline into spaces — so those must be written `&#13;`/`&#9;`/`&#10;` or they
  are silently lost; caught by the expat round-trip, which is exactly the class
  of bug a self-consistency test cannot find. (2) Escaping `-` as `\-` is a
  **SyntaxError outside a character class once the `u` or `v` flag is on**, so
  the regex escaper emits `\x2D`, legal in every position and every mode. (3)
  XML 1.0 cannot hold most control characters *at all* — `&#1;` is a parse
  error, not an escape — so they are reported and optionally stripped rather
  than emitted into a document that will not parse. (4) Regex and shell are
  **escape-only**: `\d`, `\b` and `\w` are character classes rather than
  escaped letters, and shell quoting has many equally valid spellings, so
  reversing either would be guessing. Output is built one code point at a time
  rather than by chained replaces, which makes the classic `&`-ordering bug
  (`<` → `&amp;lt;`) structurally impossible and handles astral characters and
  lone surrogates correctly. SQL ships with a prominent note that escaping is
  not a substitute for a parameterised query. **Prerequisite fix shipped in the
  same push:** the three inline `<script type="application/ld+json">` blocks
  serialised with a bare `JSON.stringify`, so the first literal `</script>` in
  any FAQ ended the block and spilled the rest of the graph into the page as
  visible text — this tool's own FAQ was the first content to trigger it.
  `jsonLdScript()` in `lib/seo.js` now escapes `<`, `>`, `&` and U+2028/U+2029
- ~~**Cron expression explainer**~~ **SHIPPED 1 Sep 2026**
  (`/dev/cron-expression-generator`) — zero new deps, and the plan's two
  libraries were used as *test oracles* rather than shipped: `cronstrue` and
  `cron-parser` were installed outside the project and the whole engine
  cross-checked against them, so nothing enters the bundle. Rules live in
  `components/tools/cronExpr.js` (the `jsonYaml.js` pattern) so they run in
  node, which is where they are tested. Three flavours, because "cron" is not
  one language: standard 5-field crontab, 6-field with seconds (node-cron,
  Spring), and Quartz/EventBridge at 6 or 7 fields with `L`, `LW`, `L-3`,
  `15W`, `6L` and `6#3`. The dialect is an input, not a guess — Quartz numbers
  the week from **1 = Sunday**, so the same digit means a different day than in
  a crontab, and it requires a `?` in exactly one day field. Four things drove
  the design. (1) **Day-of-month and day-of-week are OR'd, not AND'd**, and
  Vixie decides "restricted" by testing whether the field text *starts with*
  a `*` — so `*/2` is unrestricted and `1-31` is not, though they cover the
  same days. That literal test is reproduced, and the OR is flagged whenever it
  applies; it is the tool's headline, since `30 4 1,15 * 5` (crontab(5)'s own
  example) fires six times in September 2026, not zero. (2) The search runs on
  **wall-clock fields and converts only the answer**, which is the only way to
  notice a run landing in a skipped or repeated hour. (3) A step wider than its
  field matches one value, so `*/90` must **not** be described as "every 90
  minutes" — it is minute 0, hourly; describing it by its step would restate
  the user's mistake. (4) Expressions that can never fire (`0 0 30 2 *`) are
  detected analytically rather than by spinning to the horizon. **Verified:**
  9,576 comparisons against cron-parser over 9 zones × 14 start instants ×
  three dialects with **0 non-DST divergences**; 22 brute-force
  minute-by-minute scans of a whole year matching the skip-ahead search exactly
  (an independent implementation of the *search*, which is where the off-by-one
  bugs live); and 13 day-rule checks against dates derived by plain `Date`
  arithmetic rather than by asking the parser. The cross-check earned its keep
  — it caught `tzOffset` comparing offsets at sub-second instants, so the
  DST-transition binary search never converged and returned an arbitrary
  midpoint, and it caught `mon,wed,fri` being rejected because a loose
  `[LW#]` scan read the W in **WED** as a Quartz extension. The 53 remaining
  DST divergences are **two deliberate, documented choices**: a run skipped by
  a forward change is placed at the **transition instant** per crontab(5)
  ("jobs skipped by a forward change are run soon after it") rather than at the
  old offset the way cron-parser does, and a repeated local time is listed
  **once** with a note saying Linux cron does not re-run a fixed-time job there
  while wall-clock schedulers do — a stated limitation rather than a silent
  omission, since a pure wall-clock search structurally cannot emit the second
  pass. Then driven end to end in a real browser against the **production
  build** (dev servers are blocked in scheduled runs): all three flavours, both
  Explain and Build modes, every error path, `Intl.supportedValuesOf` giving
  418 zones, console clean, no mobile overflow
- ~~**HMAC generator**~~ **SHIPPED 8 Sep 2026** (`/dev/hmac-generator`) — zero
  new deps, but built as its own tool rather than bolted onto Hash Generator
  (separate URL for the "hmac sha256 generator" query), and **not** on
  `crypto.subtle.sign` as this bullet planned. Two things ruled the plan out.
  (1) **WebCrypto refuses a zero-length key** — `importKey` throws DataError
  "Zero-length key is not supported" — while RFC 2104 defines it and OpenSSL,
  Node, Python and Go all compute it. A tool whose job is to reproduce the
  signature some other stack produced cannot have a hole exactly where that
  stack has a value, so the ipad/opad construction is written out over the hash
  primitives. (2) That same path yields **HMAC-MD5**, which WebCrypto has no
  primitive for at all and which older payment, telecom and AWS SigV2
  integrations still sign with. Key handling per RFC 2104 (over-block-size key
  replaced by its own digest, shorter zero-padded) is therefore ours to get
  right, and is asserted directly.
  The differentiator is not the MAC but the **mismatch sweep**: given a
  signature you were sent, it tries every algorithm × every reading of the
  secret × the ways a body changes in transit (trailing newline gained or lost,
  CRLF, surrounding whitespace, the message itself read as hex/Base64 bytes) and
  names the combination that reproduces it. That targets the actual query
  behind the keyword — "my signature does not match" — and no competitor does
  it. Supporting decisions: the **key encoding is an explicit choice, never
  guessed**, since `2f8a1d4b` is 8 bytes as text and 4 as hex and the two are
  unrelated keys with no signal saying which; signatures are compared **as
  bytes**, so hex case, Base64 vs Base64url and stripped padding stop being
  four spurious mismatches; and the **digest length is surfaced as an
  algorithm fingerprint** (64 hex chars can only be SHA-256), which settles more
  reports than the sweep does. Prefix stripping for GitHub `sha256=` and Stripe
  `t=,v1=` needs a real guard, not a split on `=`: a 16-byte digest in Base64
  ends in `==`, so a naive `name=value` rule eats an HMAC-MD5 signature whole —
  the scheme name is capped at 20 chars and the character after `=` may not be
  `=`. Logic in `components/tools/hmac.js`. **Verified at three levels**: 3008
  node assertions against OpenSSL plus the RFC 4231 and RFC 2202 vectors, with
  six deliberate defects each failing 2–1253 of them (the first cut of the
  Base64-padding guard passed the suite, which is what forced the adversarial
  signature cases — digests that begin with a letter and hold no `+` or `/`);
  361 assertions in Chrome against **its own native `subtle.sign` HMAC** across
  288 key/message length combinations, re-confirming in-browser that it still
  refuses the zero-length key; and 542 assertions driven through the **shipped
  minified bundle**, located in the chunk by shape rather than by name, which
  also covers the sweep. ~~**CRC32 / file checksum**~~ **SHIPPED 13 Sep 2026**
  (`/dev/file-checksum`) — see the bullet below
- ~~**CRC32 / file checksum**~~ **SHIPPED 13 Sep 2026** (`/dev/file-checksum`) —
  zero new deps; neither `crc-32` nor `hash-wasm` was needed. Shipped as a
  **file** tool rather than a CRC32 box, because the query behind "checksum" is
  almost always "is this download the file they published" — and the existing
  `/dev/hash-generator` already covers text, so a text CRC page would have been
  a thin duplicate. Logic lives in `components/tools/checksum.js` (the
  `hmac.js` pattern) so it runs in node, which is where it is tested.
  The decision that shapes the whole file: **every algorithm is written out as
  an incremental state, including the three WebCrypto already has.**
  `crypto.subtle.digest` takes one ArrayBuffer and there is **no incremental
  WebCrypto API at all**, so the three-line build of this tool holds the entire
  file in memory — and the canonical use is a 4 GB ISO, where that either fails
  or thrashes the machine. Chunks of 4 MB from `blob.slice().arrayBuffer()` are
  fed into every selected state and dropped, so memory is flat at one chunk and
  the file is read **once** rather than once per algorithm. Three supporting
  calls. (1) **SHA-512 runs on hi/lo 32-bit halves, not BigInt** — BigInt is
  correct and unusable at this scale (80 rounds of allocation per 128-byte
  block); the carry test is `(lo>>>0) < (addend>>>0)`. (2) **The K and H tables
  are derived, not re-typed**: `floor(root(p) * 2^b)` is exactly the integer
  kth root of `p << b*k`, so BigInt reproduces the published constants with no
  transcription step across 80 64-bit values. MD5 is the exception — its rounds
  are copied verbatim from `hmac.js`, already verified against OpenSSL, rather
  than re-derived from `sin`, whose last bit is not guaranteed identical across
  engines. (3) **The bit length needs its high word**: past 512 MB the length
  field exceeds 32 bits, and `bitLen >>> 0` is ToUint32 (i.e. mod 2^32) which
  is right for the low word only — the defect run below shows this is the one
  bug no ordinary test file catches.
  The differentiator is the **compare box**, not the digest: it takes a bare
  digest, a coreutils `<hex>  name` line, the BSD `SHA256 (name) = <hex>` form,
  a Base64 digest (what S3 and Azure report in Content-MD5), or an entire
  SHA256SUMS file — matching each dropped file to the line filed under its
  name, because picking a row out of a twelve-release sums file by anything but
  its name yields a confident verdict about the wrong file. A **single** pasted
  checksum is used even when its name differs (people rename downloads) and the
  difference is reported. The algorithm is identified by **digest length alone**
  (every length here is unique), and comparison is on bytes, so uppercase hex
  and Base64 are not three spurious mismatches. Two files sharing a SHA-256 are
  reported as identical, which answers "are these the same download" with no
  published value at all. Deliberately does **not** use `PdfDropzone`: its qpdf
  password gate rewrites PDF bytes, and a checksum of rewritten bytes answers
  the wrong question. `zip.js` gained `crc32Update` with `crc32` defined in
  terms of it, so there is one CRC table and the two cannot drift.
  **Verified in two layers.** 3121 node assertions against `node:crypto` and
  `zlib.crc32` — the published empty/`abc`/`123456789` vectors, **every length
  0..600** (covering all block-boundary residues for both the 64- and 128-byte
  families several times over), nine streaming partitions, `hashBlob` over a
  real Blob, and a **600 MiB run** fed as repeated 1 MiB slices to push the bit
  length past 2^32. Seven deliberate defects each fail 4–2426 assertions, and
  the spread is the point: the forgotten high word fails **only 4**, all of them
  in the 600 MiB case, so without that one test it ships silently. Then **3059
  assertions against the shipped minified bundle**, collected out of the built
  chunk under a real (tiny) `__webpack_require__` so the shipped `zip.js` CRC
  table and `hmac.js` codecs are the ones exercised rather than stubs. Worth
  recording: webpack **scope-hoists `checksum.js` into the component**, and the
  minifier then **inlines `parseExpected`, `entryForFile` and `verdictFor`**
  into the JSX — only `ALGOS` and `hashBlob` survive as callable bindings, so
  they were located **by shape** (`let X=[{id:"CRC32"`, and the async function
  whose body reaches `arrayBuffer()`) and the factory body re-run with an
  appended `return`. Browser verification was not possible this run: dev servers
  and `preview_start` are both blocked in scheduled runs
- ~~**Sort lines / alphabetizer**~~ **SHIPPED 4 Sep 2026** (`/text/sort-lines`)
  — zero new deps. The tool's whole reason to exist is that the obvious
  implementation is wrong: `items.sort()` compares UTF-16 code units, so every
  ASCII capital sits below every lowercase letter (`Banana` before `apple`),
  `item10` files before `item9`, and an accented word lands past Z. That is
  what essentially every small online sorter ships, and it is not alphabetical
  order in any language. Alphabetical mode therefore goes through
  **`Intl.Collator`** — the platform's Unicode collation, the same table the OS
  sorts a folder with — with `numeric: true` for natural order and
  `sensitivity: "accent"` so case ties compare equal and, under a stable sort,
  keep input order. A **Language** select is exposed rather than hidden,
  because collation genuinely disagrees between languages: `Ängel/Bok/Zebra`
  sorts A-first under `en` and `de` but Ä-last under `sv`, and picking wrong is
  a silently wrong answer rather than an error. Code-point order survives as
  its **own named mode**, since reproducing a shell `sort` under `LC_ALL=C` or
  a binary `ORDER BY` is a real task — and that mode deliberately ignores the
  case and article options, because anything that quietly rewrote the key would
  defeat the point of asking for it. Three more decisions. (1) **Descending
  negates the comparator instead of reversing the array**: `Array.sort` is
  stable since ES2019, so negating keeps ties in input order, where reversing
  would flip them and two lines differing only in case would swap on a
  direction change. (2) **Options that decide what is *compared* never change
  what is *emitted*** — ignoring case, ignoring a leading `The` (files *The
  Godfather* under G), or reading a number out of a line all build a sort key
  only; the only content changes are trimming, dropping blanks and removing
  duplicates, and each is counted in the UI. Blank-dropping is not cosmetic:
  nearly every pasted list ends in a newline, which code-point order would
  otherwise place as an empty first row. (3) **Lines with no number are held
  out of number mode** and appended in input order rather than given a value of
  zero and scattered through the result. Comma mode exists because a list
  pasted out of a sentence or a spreadsheet cell arrives as `banana, apple,
  cherry`. Comparators live in `components/tools/sortText.js` — **not**
  `sortLines.js`, which resolves to `SortLines.jsx` on a case-insensitive
  filesystem and silently imports the wrong module (caught as a build warning
  plus an `__next_error__` page, which is worth remembering as the failure
  signature) — so they run in node, where **26 assertions** cover them. Also
  driven end to end in a **real browser against the production build**: every
  mode, both directions, comma mode, dedupe counts, the `en`/`sv` collation
  difference, console clean. The whitespace remover shipped 19 Sep and the HTML
  tag stripper 20 Sep, which closes this cluster

- ~~**Whitespace remover**~~ **SHIPPED 19 Sep 2026** (`/text/whitespace-remover`)
  — zero new deps. The tool exists because the obvious implementation is the
  wrong one: `replace(/ +/g, " ")` handles the case a user could have fixed by
  hand and does nothing to the case that sent them looking, since text out of
  Word, a PDF, a spreadsheet or a web page is padded with **no-break, figure,
  thin, narrow-no-break and ideographic spaces** rather than U+0020. A tool
  built on that search reports "no extra spaces found" over a visibly doubled
  gap, which is worse than no tool — it tells the user the problem is elsewhere.
  All sixteen Zs characters are normalised to U+0020 **before** anything
  collapses, and the findings are reported **by name** ("2 no-break spaces
  (U+00A0), 2 tabs"), because the diagnosis is the product: it is what explains
  the CSV column that would not parse.
  Three decisions beyond that. (1) **Zero-width characters are deleted, not
  spaced** — a ZWSP inside a word is a line-break hint, so mapping it to U+0020
  splits the word. (2) **ZWJ/ZWNJ are exempt and opt-in**, against what every
  "remove invisible characters" tool does: a family emoji is three emoji bound
  by U+200D, and in Devanagari and Perso-Arabic the pair decides ligature vs
  half-form, so the usual sweep corrupts Hindi, Arabic and Persian silently.
  (3) **Order is load-bearing** — line endings, then invisibles, then exotic
  normalisation, then the collapse; collapsing before deleting a ZWSP leaves the
  two spaces around it behind, which is the failure that looks like success.
  A lone tab collapses too (`[ \t]+`, not `[ \t]{2,}`), otherwise the findings
  report claims a removal it did not make. Tables and cleaning live in
  `components/tools/whitespace.js` so they run in node: **65 assertions** over
  the character classes, ordering, CRLF/U+2028, emoji and Devanagari
  preservation, stats arithmetic and idempotence. Then driven **in a real
  browser against the production build** — see the corrected verification note
  at the end of this file

- ~~**HTML tag stripper**~~ **SHIPPED 20 Sep 2026** (`/text/remove-html-tags`)
  — zero new deps; `components/tools/htmlStrip.js` reuses `htmlFormat.js`'s
  tokenizer and element tables (now exported) and `htmlEntities.js`'s decoder,
  so the three HTML tools cannot drift on what a tag, a raw-text block or an
  entity means. The tool exists because `replace(/<[^>]*>/g, "")` — which is
  the answer every search returns — is wrong four separate ways, and all four
  fire on the first real page. (1) **Script and style hold character data, not
  markup.** A regex deletes their tags and leaves the bundle and the style sheet
  in the output, which is why a stripped page routinely comes out *longer* than
  it went in; raw-text and not-rendered elements are dropped whole, as are
  `hidden` and inline `display: none` boxes. (2) **Deleting a tag deletes the
  boundary it stood for.** `<p>one</p><p>two</p>` regexes to `onetwo` and a
  table becomes one word — but inserting whitespace at every tag instead turns
  `<b>c</b>at` into `c at`, which is the same mistake in the other direction.
  Breaks follow CSS rather than tags: a block box gets a line (paragraph-level
  ones a blank line), a table cell gets a tab so a row still pastes into a
  spreadsheet as a row, an inline element gets nothing, and `<pre>` keeps its
  own spacing. (3) **`>` is legal inside an attribute value and inside a
  comment**, so `[^>]*` stops early on `<a title="a > b">` and leaks the rest.
  (4) **Order is load-bearing: tags first, entities second.** Decoding first
  turns an escaped `&lt;script&gt;` — text a browser shows literally, and what
  any page *about* HTML is full of — into a real tag the strip step then eats;
  and each chunk is decoded in its own context, so a kept `href` reads
  `?a=1&copy=2` the way a browser does rather than as a copyright sign. Three
  layout modes (readable / one line / every byte outside a tag left where it
  is), plus optional link URLs and image alt text; no-break spaces are folded
  and counted; the copy says plainly that a stripper is **not** a sanitiser and
  points at DOMPurify, since that is the most common reason people arrive and
  the one case where the answer is "do not". Verified against **Chrome's own
  `innerText`** as an independent oracle — 30 fixtures written into an iframe
  with no stylesheet, compared on whitespace-separated token sequence (which
  catches a missing break *and* a spurious one, where a whitespace-stripped
  comparison catches only the first): **0 mismatches, 26/29 byte-identical**,
  the three differences being deliberate (a blank line between consecutive
  headings and around a nested list, and the double space Chrome keeps where an
  `<img>` was removed). Then driven end to end in a real browser against the
  production build — every layout mode, both keep options, the notes, the
  mobile viewport — console clean; and a real 40KB built page strips to 5.6KB
  of text in 3ms with no script, CSS or entity leakage

- ~~**JSON to XML**~~ **SHIPPED 7 Sep 2026** (`/convert/json-to-xml`) — zero new
  deps, and it needed neither a parser nor an escaper library: `jsonYaml.js`
  already parses JSON losslessly and `xmlFormat.js` already carries the XML Name
  production, so this is an emitter over both. Logic lives in
  `components/tools/jsonXml.js` (the `xmlJson.js` pattern) so it runs in node,
  which is where it is tested. This is the **harder direction** — XML constrains
  what JSON does not — and five things drove it. (1) **A JSON key is not an XML
  name.** `"first name"`, `"2024"` and `""` are all legal keys and none is a
  legal element name, so renaming is unavoidable and every rename is listed. The
  case that matters more is two **sibling** keys sanitising to the same name:
  read back that is a two-item array rather than two fields, so it is reported
  separately — and collision detection is **scoped to siblings**, since the same
  name under two different parents is not a collision at all and a document-wide
  map generates false positives. Two *attributes* that collide are worse than a
  shape change — a duplicate attribute name is a **well-formedness error** — so
  there the later one is dropped rather than emitted. (2) **Numbers are
  re-emitted as their original text**, which is why `parseJson` is used instead
  of `JSON.parse`: the quick build rounds anything past 2^53 and rewrites `1.50`
  as `1.5`, damaging exactly the IDs, version pins and money people paste in.
  (3) **The escape set is not the obvious one.** `>` is escaped everywhere, not
  for symmetry but because `]]>` is a hard parse error in content (confirmed
  against both expat and xmllint); a carriage return is written `&#13;` and a
  tab or newline inside an attribute `&#9;`/`&#10;`, because line-ending and
  attribute-value normalisation turn the literal characters into line feeds and
  spaces *before* the application sees them — the same lesson `escapeString.js`
  learned, and the loss only appears on the far side of a parser. Characters XML
  1.0 cannot hold at all (most control codes, unpaired surrogates) are refused
  with a message naming the character, and stripped only on request.
  (4) **Indentation is not free** — a newline beside character data becomes part
  of that data — so only an element whose content is entirely child elements is
  broken across lines, the same contract as `xmlFormat.js`. (5) **An array
  nested directly inside another must be wrapped, not expanded again**, or two
  levels of nesting silently flatten into one; empty arrays produce nothing and
  nulls get a three-way choice (empty tag, `xsi:nil` with the declaration added
  **once** to the root, or omitted), each reported. **Verified in two layers.**
  562 node assertions, of which 175 documents (25 inputs × 7 option sets) go
  through both **xmllint** and **expat**, with an independently written
  expat-based mapper — not a second copy of the emitter's assumptions — deciding
  what the escapes and normalisation resolve to, plus a round trip through the
  site's own XML to JSON, itself expat-verified. Six deliberate defects each
  fail 12–253 assertions, so the suite demonstrably has teeth. Then **689
  assertions against the shipped minified bytes**: webpack scope-hoists
  `jsonXml.js` into the component, so the built bundle was driven through the
  *real* component with React's **hook dispatcher** stubbed
  (`ReactCurrentDispatcher.current`) — state → options → conversion → OutputBox
  — including byte-identity with the source output on all 175 documents and
  every option wired through. Worth recording for future runs: swapping the
  React *module's* exports is not enough, because the component reaches React
  through a wrapper and **two React copies are bundled**, so the dispatcher must
  be set on every internals object present. That technique replaces the
  `file://` workaround noted above and is cheaper. **HMAC shipped 8 Sep 2026, the HTML entity encoder 9 Sep 2026 and Roman
  numerals 11 Sep 2026; the cheapest remaining Tier C item is now CRC32/file
  checksum**
- ~~**HTML entity encoder/decoder**~~ **SHIPPED 9 Sep 2026**
  (`/dev/html-entity-encoder`) — zero new deps, and the DOM was **not** used.
  `components/tools/htmlEntities.js` hand-rolls both directions so they run in
  node, which is where they were tested, and so the two rules a
  `div.innerHTML` round-trip cannot express could be implemented at all. It
  imports the named table from `escapeString.js` rather than re-typing it, so
  the String Escaper and this tool cannot drift on what `&hellip;` means.
  **Overlap with the String Escaper's HTML mode is deliberate and shallow**:
  that tool escapes for eight targets, this one is about the entity system —
  named-entity *encoding* (the escaper only ever emits numeric above ASCII),
  the semicolon-less legacy set, and a searchable table, which is its own
  search intent. Four things drove it. (1) **Decoding has to follow the
  tokenizer, not a regex.** 106 names are valid without their closing
  semicolon — exactly the 96 Latin-1 names, `amp`/`lt`/`gt`/`quot` and six
  all-caps aliases, derived from the code points rather than re-typed, and
  notably *not* `apos` — which is why `?a=1&copy=2` renders as `?a=1©=2`.
  (2) **That consumption is context-dependent**, and it is the tool's headline
  feature: inside an attribute value a semicolon-less name followed by `=` or
  an alphanumeric is not consumed at all, which is the entire reason a query
  string survives in an `href` and mangles itself as page text. Verified
  against Chrome's own parser. (3) **Where the table is a subset, refuse
  rather than guess.** A reference closing with a semicolon but naming
  something outside the table is passed through and reported; a longest-prefix
  fallback would answer `&notin;` with `¬in;`, which is confidently wrong
  where "I do not know this one" is correct. (4) The differential run exposed
  a real gap in the *existing* table: `escapeString.js` was missing **38 of
  HTML 4.01's symbol names** (`&rArr;`, `&isin;`, `&sube;`, `&oplus;`,
  `&lang;`, `&there4;` …), so the String Escaper had been silently passing
  those through since it shipped. Fixed here, with `lang`/`rang` following
  HTML5's U+27E8/U+27E9 rather than HTML 4.01's U+2329/U+232A, because that is
  what browsers resolve them to. Also decodes the Windows-1252 replacement
  table (`&#151;` is an em dash), detects double encoding and offers repeated
  decoding, and names invisible characters with their code points. Verified by
  42 assertions in node plus **419 inputs diffed against python's
  `html.unescape`** with a single divergence — `&#1114111;`, a noncharacter,
  which python drops and we emit; a real browser emits it too, so ours matches
  the WHATWG spec and python does not. Driven end to end on the production
  build (`next build` + static serve of `out/`), console clean
- ~~**Number base converter**~~ **SHIPPED 5 Sep 2026** (`/convert/base-converter`)
  — zero new deps. The whole reason it exists is that the one-line build of it
  is wrong: `parseInt(text, from).toString(to)` routes every value through an
  IEEE-754 double, which is exact for whole numbers only to 2^53, so
  `parseInt("FFFFFFFFFFFFFFFF", 16).toString(2)` answers with a **1 followed by
  64 zeros** where the answer is 64 ones — every bit wrong and one digit too
  long, because the value was rounded up to the next power of two on the way in.
  That range is most of what people actually paste into a base converter (64-bit
  hashes, snowflake IDs, checksums, 128-bit UUIDs), so the integer path is
  BigInt end to end. Fractions are exact rational arithmetic, not floats:
  `(0.1).toString(2)` prints a *terminating* 55-digit number, which is the
  expansion of the nearest double rather than of a tenth, and a tenth has no
  terminating binary form at all — here a fraction is a reduced BigInt
  numerator/denominator expanded by repeated multiplication, with a **repeated
  remainder** (not an iteration count) marking where the cycle starts, so 0.1
  renders `0.0(0011)`. Three smaller calls: a base prefix that disagrees with
  the selected base is an **error rather than a silent override** (`0x1F` at
  base 10 and at base 16 are both defensible readings, and guessing produces a
  wrong answer that looks right); two's complement is offered at 8/16/32/64 bits
  for negative whole numbers with an out-of-range width **reported rather than
  wrapped**; and the `0x` prefix stays lowercase while the digits uppercase,
  since every language prints `0xFF`. Logic lives in
  `components/tools/baseConvert.js` (the `sortText.js` pattern) — **538
  assertions** against Python's arbitrary-precision ints and exact `Fraction`
  arithmetic, each checked by a *different derivation* than the one that
  produced it: integer part vs Python's own int-to-base rendering, the printed
  text **read back as a Fraction** and required to equal the input exactly
  (closed form `(bc-b)/(B^(|b|+|c|) - B^|b|)` for a repeating expansion),
  termination vs the number-theoretic rule, and cycle length vs the
  multiplicative order of the base mod the denominator's base-coprime part. The
  same module then produced **byte-identical output in a real browser**
  (matching SHA-256 over all 538 cases) — dev servers are blocked in scheduled
  runs, so the component is covered by a clean static prerender instead.
  **Text ↔ binary SHIPPED 23 Sep 2026** (`/convert/text-to-binary`) — zero new
  deps. Always through UTF-8 (the charCodeAt build prints é as its Latin-1 byte
  11101001, which no UTF-8 decoder reads back, and emoji as surrogate halves);
  also writes/reads hex and decimal bytes. Decoder takes spaced, comma'd or
  run-together bytes, 0b/0x/\x prefixes and 7-bit ASCII (a run divisible by 7
  but not 8; a 56-bit run takes the 7-bit reading only if it alone is all
  printable), and on invalid UTF-8 names the first bad byte and shows a Latin-1
  reading. Logic in `textBinary.js`: 38k+ node assertions vs Python's UTF-8
  encoder, round trips across every format/separator, and a hand-rolled
  first-invalid-offset checked against the strict TextDecoder over 20k random
  byte strings. Driven end to end on the production build (static serve of
  `out/`), desktop and mobile, console clean
- **Markdown → HTML** — ~~**SHIPPED 22 Sep 2026**~~ (`/convert/markdown-to-html`).
  One new dep: `marked` 18.0.14 (MIT, zero deps of its own), pinned and lazily
  imported into its own 44 KB chunk so no other tool page pays for it.
  `dompurify` was **not** added: the preview runs in an `<iframe sandbox="">`,
  which blocks scripts and same-origin access outright, and that is a stronger
  guarantee than sanitising a copy — it also means the preview shows the raw
  HTML exactly as a browser renders it rather than a cleaned version of it.
  Hand-rolling the parser was considered and rejected: CommonMark has 650+
  spec cases and shipping a subtly wrong Markdown parser is worse than a
  well-tested MIT dependency. Everything *around* the parse is in
  `components/tools/markdownHtml.js` so it runs in node, which is where it is
  tested, and that is where the tool earns its keep. Four decisions.
  (1) **The output is indented through the site's own beautifier**, which only
  moves whitespace a browser does not render — marked writes a table across
  many lines and runs a raw HTML block straight into the paragraph after it,
  which is the unindented state nearly every online converter ships. (2)
  **Heading ids match GitHub's exactly**, and are slugged from the *rendered*
  text rather than the raw Markdown, so `# A [link](x)` gives `link` and not
  `linkurl`. GitHub does not collapse runs of spaces and does not trim, so
  neither does this; the one divergence is a heading with no slug-able
  characters, where GitHub emits `id=""` and this emits `section`. Matching
  matters because a README's own cross-references already use that rule. (3)
  **Raw HTML can be kept, escaped or removed**, and the two untrusted modes
  also disable `javascript:`-style link and image URLs written in plain
  Markdown syntax — `[click](javascript:alert(1))` is a valid Markdown link
  and never passes through the raw-HTML branch, so a converter that only
  strips tags leaves it live. Risky raw HTML is named in a warning, because an
  unescaped `<script>` *mentioned in prose* opens a raw-text element and
  swallows the rest of the document; that is not hypothetical, it is what
  `ZENOPLY-GROWTH-ROADMAP.md` itself does, and it is how the verification
  suite found it. (4) **marked mis-decodes the Windows-1252 numeric
  references**: it resolves `&#151;` with `String.fromCharCode` to U+0097, the
  C1 control the reference literally names, which renders as nothing — every
  browser, and HTML5 itself, map 0x80-0x9F to the Windows-1252 character, so
  `&#151;` is an em dash. Text pasted out of Word is full of them. Repaired
  using the table already in `htmlEntities.js` (now exported), and reported.
  Only decoded inline text can hold a raw C1 character: a code block keeps the
  reference escaped and a raw HTML block hands it to the browser intact.
  **Verified in three layers**: 26 whole-document cross-checks against
  `commonmark` 0.31.2 — the reference implementation — compared as parse5
  trees rather than strings, which required modelling raw-text elements
  correctly (inside a `<script>`, commonmark's `&quot;` and marked's `"` are
  different characters, and `<hr />` and `<hr>` are different bytes); the
  beautifier's byte / tree / idempotence invariants over 29 documents
  including the repo's own five markdown files; `github-slugger` 2.0.0 as the
  heading-id oracle, fed plain text extracted independently via commonmark +
  parse5; and negative controls proving each invariant can fail. 221
  assertions, then driven end to end in a real browser against the production
  build (`next build` + static serve of `out/`, since dev servers are blocked
  in scheduled runs), desktop and mobile — all six options, both views, the
  warnings, the sandboxed preview, console clean.
  ~~**HTML → Markdown**~~ **SHIPPED 24 Sep 2026** (`/convert/html-to-markdown`)
  — completes the pair, zero new deps: `turndown` was **not** used; an emitter
  over the tree `htmlFormat.js` already builds (the `xmlJson.js` reasoning),
  in `components/tools/htmlMarkdown.js` so it runs in node. The hard part of
  this direction is that **Markdown gives ordinary characters meaning by
  position**, so a tag-swapping converter silently rewrites text. Five
  decisions. (1) **Context escaping, not wholesale**: `_` only when not
  between two alphanumerics (snake_case stays clean), `*` bare only when
  flanked by spaces *inside* the same run (a space at a run edge may later be
  moved outside a `*` span — the fuzzer found `* ` + `*` fusing into `**`),
  line-start `#`/`>`/`-`/`+`/`=`/`1.` escaped per line after hard breaks, and
  entity-shaped `&` written `&amp;` rather than `\&` because marked decodes
  `\&copy;` inside image alt text. (2) **Emphasis is emitted as placeholders
  and checked against CommonMark's flanking rules** once the paragraph is
  assembled; where `**` would not parse (`<b>"Free"</b>forever`) it becomes
  `<strong>`, counted. No-break space counts as Unicode whitespace for this;
  an opener that is also right-flanking inside an open `*` span is refused
  (it would close the outer span — found by fuzzing); `**a**` + `**b**` seams
  are removed. (3) **Adjacent lists switch marker** (`-`→`*`, `.`→`)`) or
  Markdown merges them; adjacent `<code>`s are merged before fencing, since
  `` `a` `` + `` `b` `` fuses into an unclosable run. (4) **What Markdown cannot
  say is kept as HTML or flattened, and counted**: `<sup>`/`<u>`/`<kbd>`,
  iframes/video/SVG (aria-hidden icons dropped as decoration), merged-cell or
  multi-header tables (raw HTML block with blank lines stripped so the block
  does not end early), `<details>` in GitHub's tags-on-own-lines pattern.
  GFM tables promote a missing header row (reported), pad columns, keep
  align/text-align, escape `|` including inside code spans. (5) **Real-world
  input**: pasting formatted text takes the clipboard's `text/html`; Google
  Docs' `<span style="font-weight:700">` bold and `<b style="font-weight:
  normal">` wrapper are read from styles; "Main content only" converts just
  `<main>` or a lone `<article>`; a link wrapping a heading (blog cards) is
  pushed inside it. Deep nesting throws a readable error — the browser stack
  overflows earlier than node's, inside `parseHtml`'s own measuring pass, so
  the guard wraps the whole conversion (caught in the browser pass, not in
  node). **Verified** by rendering every result back to HTML with
  `commonmark` 0.31.2 (reference) and `marked` 18 and comparing normalised
  parse5 trees: 64 fixtures × GFM on/off (121/128 pass; the 7 are intended —
  javascript: links removed, invalid `<ul>`-in-`<ul>` attached to the prior
  item, link pushed inside a heading, GFM bare-URL autolinking), 768-run
  option sweep with no placeholder leaks, and **10,000+ fuzzed documents**
  over hostile tokens; the residual diffs were classified and are harness
  normalisation (a `<br>` moved outside an emphasis edge, merged adjacent
  `<em>`s), invisible block-edge whitespace, or **marked bugs** confirmed
  against the reference (`**` next to `~~` in punctuation-dense runs).
  Then driven end to end on the production build (`next build` + static
  serve of `out/`), desktop and 375px mobile: conversion, synthetic paste of
  Google-Docs-shaped clipboard HTML, GFM toggle, the nesting error, no
  horizontal overflow, console clean. 170 KB of HTML converts in ~30 ms
- ~~**Roman numerals**~~ **SHIPPED 11 Sep 2026** (`/convert/roman-numerals`) —
  zero new deps. Did not clone the Number to Words template in the end: the
  demand is mostly *dates* (tattoos, anniversaries, cornerstones), so the tool
  is three tabs and the third one writes a calendar date as three numerals with
  a choice of field order and separator. Two decisions worth reusing. **Reading
  is separated from judging**: the parser is deliberately lenient and
  canonicality is decided by re-encoding the value and comparing, so IIII
  returns 4 *and* is told to be non-standard — competitors either accept it
  silently or refuse it, and both throw away what the reader wants.
  Round-tripping is also the only definition of "standard form" that cannot
  drift from the encoder, because it is the encoder. **Subtraction is grouped,
  not pairwise**, so the attested inscriptional forms read correctly (XXC = 80,
  IIC = 98, where the letter-at-a-time rule gives 100 for both) while canonical
  numerals are unaffected. Above 3,999 a vinculum multiplies by 1,000 (4,000 is
  a barred IV, not MMMM), drawn with a CSS overline but copied as U+0305, which
  is the form that survives a paste. All 3,999,999 values round-trip to their
  canonical spelling, verified in node. **One trap for future runs: the helper
  is `romanConvert.js`, not `romanNumerals.js`** — the latter differs from
  `RomanNumerals.jsx` only by case, which collides on a case-insensitive
  filesystem and silently resolved the component import to the wrong module,
  leaving the page prerendering as a 404 stub with a clean build. Keep helper
  names distinct from their component, as `baseConvert.js` and `htmlEntities.js`
  already do
- ~~**Image ↔ Base64**~~ **SHIPPED 14 Sep 2026** (`/dev/image-to-base64`) — zero
  new deps. Filed under `dev` rather than `image` so it clusters with the
  Base64 encoder, which is where its audience already is. Three things drove
  the build. (1) **The 33% overhead is a disk figure and the entire topic is
  argued from it.** Base64 uses only 64 of 256 byte values, so a third of every
  byte is predictable and gzip takes most of it back: measured on `og.png`,
  79,049 B → 105,400 chars (+33.3%) on disk but 69,900 → 74,333 gzipped, **+6.3%
  over the wire**. So the tool measures gzip with `CompressionStream` per file
  and says plainly that the reason not to inline is caching — a data URI has no
  URL, no ETag and no cache entry, is re-sent inside every document carrying it,
  and lands in the render-blocking file. The inline budget is set at 4 KB, below
  the folklore figure, because that advice predates HTTP/2 making the saved
  request cheap. (2) **SVG should not be Base64 at all**, being the one image
  format that is already text. A percent-encoded data URI measured **846 B
  gzipped against 1,581 B** for the Base64 form of `og.svg` — 46% smaller — and
  stays editable in the stylesheet. Raw character count is a genuine toss-up
  (whitespace becomes `%20`), so both encodings are computed and the numbers
  shown rather than a claim made; the guarded minifier (prolog, comments,
  inter-tag whitespace, quote swap to single) is skipped entirely when the file
  has `<text>`/`<tspan>`/`xml:space`, where whitespace and quotes are rendered.
  The apostrophe is deliberately left unescaped — it is what the quote swap
  produces — so output is always wrapped in double quotes. (3) **The decode side
  is where every competitor breaks**: real strings arrive wrapped at 76 columns,
  in the URL-safe alphabet, unpadded, or still inside `url("…")`/`src="…"`.
  The subtle one is that the wrapper must be cut **before** non-alphabet
  stripping — in `<img src="…" alt="logo">` the trailing `alt="logo"` is itself
  Base64 characters, so strip-then-decode swallows `altlogo` into the payload
  and returns a corrupted file rather than an error (caught by the test suite,
  not by inspection). Format is sniffed from magic bytes, not the declared MIME,
  which a data URI routinely lies about. Encoding rules live in
  `components/tools/imageBase64.js`, React- and browser-global-free, covered by
  **51 node assertions** — agreement with node's own encoder at every padding
  remainder, a 3 MB file through the chunked encoder (the usual
  spread-into-`fromCharCode` idiom overflows the stack there, verified), byte-
  for-byte round trips, all ten signatures, and the malformed-input set — then
  driven end to end in a real browser against the production build (`next build`
  + static serve of `out/`), console clean
- ~~**JSON to TypeScript interface**~~ **SHIPPED 16 Sep 2026**
  (`/dev/json-to-typescript`) — zero new deps; `json-to-ts` was **not** used,
  and the lossless JSON parser in `jsonYaml.js` is reused instead, so a 20-digit
  ID and a version pin of `1.50` are read as their original digits rather than
  through `JSON.parse`. Generation lives in `components/tools/jsonTypes.js` (the
  `jsonYaml.js` pattern) so it runs in node, which is where it is tested — and
  the oracle is the **real TypeScript compiler** (5.6.3, installed outside the
  project): for every fixture, `const x: Root = <the original JSON>` must
  compile under `--strict`, so tsc rather than a second copy of the same
  guesswork decides whether a generated type is right. Three things drove the
  build. (1) **Every element of an array is read, not just the first.** A field
  that first appears in the second record vanishes entirely from a
  first-element type, and the property you needed becomes a compile error on
  valid data; object shapes **merge** rather than union, because a union of a
  dozen near-identical interfaces is useless. (2) **A missing key and a null
  value are two different facts and both survive.** Absent from some records is
  `name?: string`, present holding null is `name: string | null`, both is
  `name?: string | null` — collapsing them (which emitting `any`, or a bare `?`,
  does) throws away exactly the half `strictNullChecks` exists to catch. It is
  asserted in **both** directions, since only one of them is the obvious test:
  an optional-only field must *reject* `null`, and a nullable-only field must
  still be *required*. (3) **Interfaces are matched on a structural signature
  with keys sorted**, so field order never fragments a type, and names — being
  derived from keys rather than being keys — are PascalCased, singularised for
  arrays (`users` → `User[]`) and **pre-taken against the lib type names**,
  because `interface Object {}` merges with the standard library rather than
  shadowing it and breaks the file in a way the error message does not explain.
  Supporting decisions: non-identifier keys are quoted rather than renamed
  (renaming produces a type that no longer matches the data); an empty object
  becomes `Record<string, unknown>` rather than `{}`, which in TypeScript means
  any non-null value; integers past 2^53 are reported instead of silently typed
  `number`; and string literal unions are an **option, off by default**,
  inferred only on evidence of a closed set (3+ records, ≤12 distinct values,
  at least one repeat) — three rows with three values is no evidence of an enum,
  and a union guessed from a thin sample rejects valid data in week one.
  Singularisation is deliberately conservative (`status`, `alias`, `news`,
  `series` and short acronyms are left alone; a bare `-men` suffix is not
  matched, or `specimen` becomes `speciman`) because a wrong interface name is
  worse than an unsingularised one. **Verified:** 574 node assertions over 33
  fixtures × 7 option sets (245 tsc programs), plus a **1,050-program property
  fuzzer** over randomly shaped documents, plus **845 assertions against the
  shipped minified bytes** — webpack scope-hoists the module into the component,
  so there is no separate module to import: the built chunks are loaded with a
  webpack-runtime shim and the **real component** driven with stubbed hooks,
  its output compared byte-for-byte with the source and re-checked by tsc, error
  path included. Four **injected defects** (required-only properties,
  first-element-only array reads, unquoted keys, unparenthesised array unions)
  each fail the fuzzer immediately, so the suite demonstrably has teeth.
  **One trap worth recording for any future run that wants tsc as an oracle:**
  `lib.es2020.d.ts` and the `.full` variants are nothing but
  `/// <reference lib>` directives, which a minimal compiler host does not
  resolve — the program then has no `Array` and no `Record`, every assignment
  silently passes, and the oracle reports success while checking nothing. Use
  `lib.es5.d.ts`, which is standalone, and assert the lib actually loaded.
  Browser verification was **not** possible (dev servers and `preview_start`
  are blocked in scheduled runs); the shipped-bundle suite stands in for it, and
  the page's initial render is in the static HTML
- ~~**SVG to PNG/JPG**~~ **SHIPPED 13 Sep 2026** (`/image/svg-to-png`) — zero
  new deps; native SVG blob → canvas as planned, but the plan's hard part was
  not the canvas. **An SVG has no reliable intrinsic size, and `naturalWidth`
  is the wrong thing to ask.** Measured in a real browser: a file with only
  `viewBox="0 0 24 24"` reports **150×150**, because with no intrinsic size the
  CSS default object size of 300×150 is fitted to the ratio; a 2:1 viewBox
  reports 300×150; `width="10cm"` reports 378px; a file declaring nothing
  reports 300×150. So every converter that loads the file and asks how big it
  is rasterises a 24×24 icon off a 150px render — which is the blur users
  report. `components/tools/svgRaster.js` resolves the size from the source
  text instead, in priority order (both absolute lengths → one length plus the
  viewBox ratio → the viewBox's own units → 300×150), and the UI names which
  rule fired. Treating the viewBox units as "1×" is a deliberate departure from
  what a browser would do, and the right one: 24 is the number the author was
  thinking in.
  Three more things drove the build. (1) **Absolute CSS units** — px/pt/pc/in/
  cm/mm/Q are converted at 96dpi; %, em, ex, rem, vw and vh resolve against a
  context an `<img>` does not have, so they count as "no absolute size" rather
  than being guessed at. (2) **Rescaling needs a viewBox.** Without one the
  user coordinate system is pinned 1:1 to px, so rewriting width/height grows
  the canvas around an unchanged drawing — verified by checking that a green
  rect still fills the pixel at (120, 60) of a 4× export from a 100×50
  no-viewBox source. One is synthesised when absent. (3) **A missing `xmlns`
  makes the blob parse as generic XML and render nothing**, which is the state
  of any SVG copied out of an HTML page; it is added when absent, verified by
  converting a namespace-less file and reading the red fill back off the
  output. Rendering goes through an SVG rewritten to declare exactly the
  target size rather than letting `drawImage` resample a smaller raster, so an
  upscale is genuinely re-rasterised. `.svgz` is unpacked with
  `DecompressionStream` (zero deps). Canvas guard at 16,384px/side and 40 Mpx.
  `svgRaster.js` is pure string work so it runs in node — **118 assertions**
  covering unit parsing, viewBox parsing, root-tag scanning past comments,
  doctypes with internal subsets, PIs and `>` inside attribute values,
  splice-based attribute rewriting (values like `style='font-family:"Inter"'`
  cannot be re-emitted in double quotes), and a round-trip property: normalised
  output must always re-resolve to exactly the size requested, for 8 source
  shapes × 4 target sizes. **One bug the node tests could not reach and the
  browser pass caught:** dropping a second file while a result was on screen
  crashed the page, because `onFiles` nulls `source` while the result block
  still reads `source.name` — the invalidation `useEffect` runs a render too
  late. Fixed by clearing the result synchronously and gating the block on
  `source`. Worth remembering as a pattern: any "new input clears old output"
  effect has a render window where old output meets null input.
  **Remaining in this bullet's cluster: image↔Base64, JSON to TypeScript,
  Markdown↔HTML, age/date-difference.**
- ~~**Age calculator + date difference**~~ **SHIPPED 16 Sep 2026**
  (`/convert/age-calculator`) — zero new deps, and the plan's "pure Date math"
  was the one thing not to do. `new Date("2000-01-01")` is parsed as **UTC
  midnight** by the ISO branch of the spec, so `getDate()` returns the previous
  day for anyone west of Greenwich: an age tool built on Date disagrees with
  itself by region, which is the single most common defect in the incumbents.
  `components/tools/dateCalc.js` carries no Date at all except to read today off
  the local clock; dates are `{y,m,d}` records over Hinnant's `days_from_civil`
  integer day number, which is exact for the whole proleptic Gregorian calendar
  and makes the module node-testable — **167,755 assertions**, including a round
  trip of every day from 1800 to 2200 (also cross-checked against `Date.UTC`
  and `getUTCDay` at sampled dates) and a sweep of diffYMD invariants from six
  awkward start dates. Two further decisions. **Months are counted by
  anniversary, not by borrowing**: the usual implementation (and
  `java.time.Period`) subtracts day-of-month and borrows the preceding month's
  length, which is *not monotone* across a month end — for a 31 January birth it
  reports "28 days" on 28 February and jumps straight to "1 month 1 day" on
  1 March, so "1 month" is a figure that never appears. Defining the month count
  as the largest k with `addMonths(start, k) <= end` costs one comparison and is
  monotone by construction. **The short-month clamp is reported rather than
  applied silently**, since "one month after the 31st" has a convention and not
  an answer, and the same clamp is why adding a month twice (28 March) differs
  from adding two months (31 March). Three modes on one page — age as of any
  date, span between two dates, add/subtract days/weeks/months/years — and the
  span mode gives the gap, the count including both dates and a weekday/weekend
  split, because leave and notice periods mean different things by the same
  phrase. A 29 February birth is aged on 28 February with 1 March named as the
  alternative convention rather than hidden.

**11 Nov 2026:** backlog still empty; feature slot closed the 10 Nov Phase 4 remainder — Related guides are now assigned site-wide so no guide is left without an inbound guide link (10 of 11 orphans rescued; the lone Audio guide has no peer). Guide slot: "SIP vs FD: Which Is Better After Tax?" comparison. Still needs a GSC-driven research refill.
## Tier D — viable with caveats

- ~~**Favicon generator**~~ **SHIPPED 7 Oct 2026** (`/image/favicon-generator`) —
  zero new deps, as planned: `favicon.js` writes the ICO (6-byte ICONDIR + 16-byte
  entries + PNG payloads; 16/32/48) and the manifest/head snippet, and is node-
  testable; `buildZip` from `zip.js` packs the set. Apple touch icon is always
  flattened onto the background (iOS paints alpha black). Downscales halve in
  stages before the final draw. **Gotcha found in verification:** `ImageDropzone`
  decodes via `<img>` before the tool sees the file, so an SVG without `xmlns`
  (markup copied out of HTML) is rejected outright — the tool uses `PdfDropzone`
  and routes SVGs through `normalizeSvg` instead. Verified on the production
  build: ICO directory + decoded entry sizes, zip contents, fit-mode band rows,
  opaque Apple icon, viewBox-only SVG, 375px layout. Original note:
  hand-rolled ICO writer (~60 lines; modern ICO embeds
  PNG) + fflate zip of all sizes + manifest. No maintained browser encoder
  exists and none is needed. Caveat: realfavicongenerator/favicon.io are
  entrenched dev brands → low-medium winnability despite S–M effort.
- ~~**GIF maker (images → GIF)**~~ **SHIPPED 19 Oct 2026** (`/image/gif-maker`) —
  `gifenc` 1.0.3 (MIT, ~8 KB), lazy-loaded on first build; logic in
  `components/tools/gifFrames.js` (node-tested). Per-frame palettes, delay in
  centiseconds floored at 2 (browsers slow 0–1 cs to 10 cs), loop forever / N
  times (NETSCAPE count = N−1, "once" = no NETSCAPE block), contain or cover
  fit, background colour or 1-bit transparency (alpha ≥ 128 kept). **Findings:**
  (1) gifenc's quantizer bins at rgb565 and averages each bin, so even a flat
  frame with a few colours comes out shifted (pure blue decoded as 11,11,255) —
  frames with ≤ N distinct colours now get an exact palette, verified byte for
  byte through ffmpeg. (2) Disposal 2 alone is not enough for transparency:
  ffmpeg (and some viewers) clear to the opaque background colour unless the
  disposed frame itself declares a transparent index, so in transparent mode
  every frame gets disposal 2 *and* a transparent index (a slot is reserved).
  (3) ffmpeg needs `-fps_mode passthrough` to decode GIF frames 1:1. Size
  numbers for the guide measured on 12 grainy 480×360 frames: 830 KB at 256
  colours, 453 KB at 64, 230 KB at 240×180. Verified on the production build
  in Chrome via `ImageDecoder` (frame count, sizes, durations, repetitionCount,
  exact colours, transparent clear, cover fill), no overflow at 375px, console
  clean. Original note: `modern-gif` (MIT) also decodes → bonus GIF-splitter.
  Skip `gif.js` (dead since 2016).
- ~~**Image to SVG vectorizer**~~ **SHIPPED 23 Oct 2026** (`/image/image-to-svg`)
  — `imagetracerjs` 1.2.6 (Unlicense; every potrace derivative is GPL, still
  do not ship) in a module worker (19.6 KB chunk, loaded on first trace), but
  only for outline-finding and curve fitting. **Its own front end was the
  weak part:** grid-sampled palette + RGB k-means turned a clean navy/orange
  logo into one muddy `#6b483f`, and its rectilinear RGB distance sent the
  blended pixels of a navy/white edge to *orange*, leaving 105 one-to-five-
  pixel specks (108 shapes for a 4-shape logo). So `components/tools/
  vectorize.js` builds the palette with the Oklab k-means from `palette.js`,
  snaps pixels in Oklab, then **despeckles** — merges every 4-connected region
  under 24/8/3 px (Low/Medium/High) into the label it shares most edge with
  (blends still land nearest a third colour even in Oklab, so this is the step
  that matters; 1px lines survive as one long region) — and hands imagetracer
  exact colours with a fixed palette and one pass. **Own SVG emitter**, since
  imagetracer's rounds hole paths to whole pixels while outlines keep a
  decimal, and writes rgb fill+stroke+opacity per path: one hex-filled `<g>`
  per colour, largest first, alpha<128 dropped, original width/height with the
  traced grid as viewBox; hairline stroke in colour mode only. Alpha is
  binarised first. Trace size capped at 500/1000/1600px. Verified on the
  production build (static server): test logo 108 → 4 shapes, 8.7 → 3.9 KB;
  SVG redrawn at 800px differs from the source by >48 levels on 0.87% of
  pixels (edges only), no `<image>`; smoothing cut a grainy 3000×2000 JPG
  from 263 to 54 shapes in ~0.8s; no 375px overflow; console clean.
- ~~**Zip / unzip**~~ **Unzip SHIPPED 20 Oct 2026** (`/dev/unzip-files`) —
  zero new deps; `fflate` was not needed. `components/tools/unzip.js` reads the
  archive the way the format intends, from the back: one `Blob.slice` for the
  end record, one for the central directory, so a 70,000-entry Zip64 archive
  lists in ~0.8s and nothing is loaded whole. Each entry streams from its own
  slice through native `DecompressionStream("deflate-raw")` and a transform
  that checks CRC-32 **and** declared size (errors past it, so a bomb cannot
  inflate beyond its own claim). Handles Zip64 (locator + extra field),
  self-extractor stubs (offset shift detected by probing for the directory
  signature both ways), the Info-ZIP Unicode Path extra (trusted only while its
  CRC matches the header name), extended-timestamp mtime. **Finding:** macOS
  Info-ZIP writes UTF-8 names *without* the UTF-8 flag, so a spec-strict reader
  (Python's zipfile) shows `cafe` as CP437 mojibake; names that decode as strict
  UTF-8 are taken as UTF-8, else the CP437 table (verified against Python's
  codec for all 128 high bytes). **Gotcha:** `new Response(stream).arrayBuffer()`
  in Chrome turns any stream error into a bare "Failed to fetch", swallowing
  the CRC message — read with a plain reader instead. Encrypted / BZIP2 / LZMA
  / Deflate64 / split archives are named, not failed; RAR/7z/gzip/tar sniffed
  by magic. Extract-all uses `showDirectoryPicker` (Chromium desktop only),
  streams each entry to `createWritable`, writes into a folder named after the
  zip, removes a file whose CRC fails, flattens `..`/absolute/drive paths and
  replaces Windows-illegal characters and device names (CON → _CON). macOS
  `__MACOSX` / `.DS_Store` hidden by default. Node-tested (226 assertions)
  against Info-ZIP and Python zipfile fixtures, every extracted byte SHA-256
  matched. Verified on the production build (static server on `out/`): listing,
  download hash, text view, truncated / RAR / encrypted / bad-CRC / SFX / zip
  slip messages, extract-all through an OPFS-backed stub of the picker (same
  `FileSystemDirectoryHandle` API) including all 70,000 files, 375px layout,
  console clean. **Zip files (create) SHIPPED 21 Oct 2026** (`/dev/zip-files`) —
  zero new deps; a separate writer, `components/tools/zipWriter.js`
  (node-tested; `zip.js` stays the tiny stored-only writer the image tools
  use). Each file is read in 1 MB `Blob.slice`s through CRC-32 and native
  `CompressionStream("deflate-raw")`; compressed chunks are kept as Blob
  parts and the archive is a Blob stitched from headers and parts, so nothing
  is one big buffer. If Deflate does not shrink a file — and for known
  precompressed extensions (JPG/PNG/MP4/MP3/zip/docx…) without trying — it is
  written Stored with **the original File as the data part**, never copied.
  Made-by Unix with 0644/0755 modes plus the DOS directory bit; UTF-8 flag;
  DOS time (pre-1980 clamped to 1 Jan 1980) plus the 0x5455 extended
  timestamp in UTC. Folder intake by drop (`webkitGetAsEntry`, readEntries
  looped until empty, empty folders kept) or `webkitdirectory`; case-
  insensitive duplicate paths become `name (2).ext`; `.DS_Store` /
  `Thumbs.db` / `__MACOSX` / `._*` left out by default. Refuses >4 GB or
  >65,535 entries up front rather than writing Zip64. Verified: node output
  passes Python `zipfile.testzip()`, Info-ZIP `unzip -t` and `zipinfo`
  (modes, methods, dates), byte-exact SHA-256 round-trip through our own
  `readZip`; on the production build (static server on `out/`) every entry
  inflated and CRC-checked in-page, dedupe/junk/UTF-8/mtime confirmed,
  Store-only mode, drop intake, 375px no overflow, console clean.
- ~~**Color palette extractor**~~ **SHIPPED 11 Oct 2026**
  (`/image/color-palette-from-image`) — zero new deps; `extract-colors` was not
  needed. `components/tools/palette.js` (node-tested) bins pixels at 5 bits per
  channel keeping exact RGB sums, clusters in **Oklab** (RGB distance merges navy
  into black), seeds by Wu-style divisive splits at the **SSE-optimal cut** over
  all three axes, then Lloyd. **Finding:** a weighted-*median* split lands inside
  the biggest mass and never isolates a small accent, and sqrt(count) "balanced"
  weighting made it worse (noise spreads over many bins, so sqrt boosts noise).
  The shipped **Distinct** mode over-segments to ~3k clusters and greedily picks by
  (distance to nearest picked) × share^0.25, then reassigns every pixel so shares
  still total 100% — a 1% red umbrella survives at k=4 where Dominant folds it into
  the sand. Pixel picker reads the exact source pixel via a 1×1 drawImage, not the
  scaled preview. Verified on the production build: synthetic image's exact
  source colours and shares recovered, picker exact, transparent-image message,
  12 colours at 375px with no overflow, console clean.
- ~~**Rent receipt generator (India)**~~ **SHIPPED 19 Oct 2026**
  (`/finance/rent-receipt-generator`) — zero new deps (pdf-lib + the existing
  `rupeesWords.js`). Schedule and PDF writer in `components/tools/rentReceipts.js`
  (node-tested, 40 assertions). Any period up to 24 months, defaulting to the
  visitor's current April–March FY (set in an effect after mount so prerendered
  HTML and hydration agree); monthly / quarterly / one-for-the-period, a short
  final quarter gets its own receipt; dated on the rent day of the first month,
  clamped to month length (31 → 30 Apr). Three receipts per A4 page with dashed
  cut lines. PAN prompt once annual rent > ₹1,00,000 (CBDT Circ. 8/2013);
  revenue-stamp box defaults on for cash receipts > ₹5,000, user-overridable.
  **Gotcha:** the standard PDF fonts are WinAnsi only — `₹` is written as "Rs."
  and anything else outside the font's character set (Devanagari etc.) is
  reported by name instead of letting pdf-lib throw mid-save. Landlord line
  auto-shrinks to fit beside the stamp/signature. Verified on the production
  build (static server on `out/`): the guide's worked example reproduced exactly
  (12 receipts / 4 pages / ₹3,00,000, PAN prompt), downloaded PDF re-read with
  pdf-lib + pdftotext, quarterly/cash/day-31/Devanagari paths, 375px layout
  (a squeezed landlord column was found and fixed), console clean. Original
  note: ClearTax/NoBroker own the head; winnable tail only (revenue stamp, bulk
  12-month PDF). Fits finance cluster, Jan–Mar seasonal.
- ~~**Unit converter family**~~ **SHIPPED 22 Oct 2026** as a single page
  (`/convert/unit-converter`) — zero new deps; the programmatic page-per-pair
  play is still open. `components/tools/unitConvert.js` works on **exact BigInt
  fractions**: every unit is an exact decimal multiple of an SI unit (inch
  0.0254 m, pound 0.45359237 kg, US gallon 3.785411784 L = 231 in³; °F affine
  with b = 45967/180 K), so a terminating result is shown in full and marked
  exact (1 mi = 1.609344 km, 5′7″ = 170.18 cm, 98.6 °F = 37 °C) and only a
  genuinely repeating one is rounded to a chosen 4–15 significant figures and
  marked ≈. 8 categories (length, weight, temperature, volume with US and UK
  kept apart, area incl. cent/guntha — bigha omitted because it varies by
  state — speed, time, data with kB/MB/GB beside KiB/MiB/GiB). Height angle
  for India: a Feet + inches row under every length (rounded on total inches
  first so 152 cm is 5′0″, not 4 ft 12 in), `5'7"` / `5 ft 7 in` input, and a
  clarifier when the target is feet ("5.577 ft is 5 ft 6.9 in"). Node suite:
  45 worked values plus every unit pair in every category round-tripped
  exactly and checked against float to 1e-11. Verified on the production build
  (static server on `out/`): defaults, height input, 152 cm carry, temperature
  formula note, below-absolute-zero warning, data tab, error path, no 375px
  overflow, console clean. **Gotcha found there:** a BigInt rendered as a JSX
  child prints nothing (React drops it) — stringify before rendering.
  Original note: 4 competitors, pure math, huge long-tail (page per pair) but
  calculator.net/RapidTables entrenched — programmatic play, medium.
- **~~Pixelate/blur-region~~, ~~circle crop~~, ~~border~~, ~~grayscale~~, ~~Instagram grid
  splitter~~** — trivial Canvas one-offs from the TinyWow catalog; batch as filler.
  **All five now shipped.**
  - ~~**Instagram grid splitter**~~ **SHIPPED 15 Oct 2026** (`/image/split-image`) —
    zero new deps; geometry in `components/tools/gridSplit.js` (node-tested, 416
    assertions; not `splitImage.js` — case collision with the component). Any grid
    up to 10×10 with 1×3 carousel / 3×3 / 2×3 / 2×2 presets. **Whole image** cuts at
    `round(i·len/n)`, so remainders spread one pixel at a time (1000/3 →
    333/334/333) and neighbours share edges — no pixel lost or duplicated.
    **Square / 4:5 / 3:4** trim to the largest identical whole-pixel tile
    (`tw = floor(min(w/cols, (h/rows)·aw/ah))`) with a Keep slider along the trimmed
    axis; 3:4 because Instagram's profile grid moved to 3:4 thumbnails in early 2025,
    4:5 for the tallest feed/carousel slide. Optional **Instagram posting order**
    numbering (bottom-right tile = 1, since the newest post lands top left); names
    are `base-NN-rRcC.ext`, zero-padded so they sort in upload order. Preview dims
    the trimmed area and draws cut lines; the tile grid below mirrors the layout
    with `minmax(0,1fr)` tracks and each tile downloads on its own. ZIP via
    `buildZip` (stored), tiles encoded sequentially on one reused canvas. Verified
    on the production build (static server on `out/`) with a coordinate-encoded
    1000×600 source: 3×3 square → nine 200×200 tiles, every pixel matching its
    source coordinate, centred trim at x=200, posting-order names 09…01; Keep=0
    single-tile download starts at (0,0); whole-image 1×3 → 333/334/333 at x=0/333/667;
    10×10 at 375px with no overflow; console clean.
  - ~~**Add border**~~ **SHIPPED 14 Oct 2026** (`/image/add-border-to-image`) —
    zero new deps; geometry in `components/tools/borderLayout.js` (node-tested).
    Width as % of the **shorter side** (default 5%) or px, converted when the unit
    flips so the border does not jump; optional per-side widths (Polaroid-style
    deep bottom); "Make it square" pads the shorter side in the border colour so a
    landscape photo fits a square post uncropped (odd spare pixel to right/bottom);
    rounded outer corners as % of the output's short side, capped at 50%. Paint
    order: fill border colour → `clearRect` the picture's slot → draw picture at
    natural size (never resampled, so a transparent PNG stays transparent inside the
    frame) → `destination-in` rounded-rect mask last (one anti-aliased edge) → JPG
    only: `destination-over` white. Preview is the full-size layout through
    `setTransform`, so it is the download at reduced scale. Verified on the
    production build (static server on `out/`): 400×300 at 5% → 430×330; square →
    430×430 with exact edges at x=14/15, 414/415 and y=64/65 and the source's
    transparent 10×10 corner still alpha 0; per-side bottom 20% → 60px, 430×375;
    JPG corners white at 20% radius; %→px switch keeps 15/15/60/15; no 375px
    overflow; console clean.
  - ~~**Pixelate / blur region**~~ **SHIPPED 14 Oct 2026** (`/image/blur-image`) —
    zero new deps; pixel maths in `components/tools/blurRegions.js` (node-tested;
    not `blurImage.js` — case collision with the component). Three effects over
    any number of drawn rectangle/ellipse areas: Pixelate (exact **alpha-weighted**
    block means laid out from the area's corner, so a transparent pixel's hidden
    RGB cannot tint a block), Blur (Gaussian as three running-sum box passes each
    way on **premultiplied** planes, cost independent of radius; reads a 3x-radius
    margin of real surrounding pixels so the edge blends instead of seaming) and
    Solid box. Strength is a % of the shorter side, so the ≤1000px preview is the
    download at reduced scale. Drawing reuses the `crop-stage` / `sign-place`
    markup with **one** pointer capture on the stage for draw/move/resize; a stray
    click or a box shrunk under 4px is dropped. Copy steers sensitive text to the
    solid box, since pixelated/lightly blurred text can be matched back (Depix).
    Rect areas `clearRect` before compositing so a semi-transparent source never
    shows through; ellipses use a `destination-in` mask (anti-aliased, unlike
    `clip()`). Verified on the production build: drawn (100,100)-(140,140) area
    pixelated with 0 mismatches vs independent block means and 0 changed pixels
    outside; blur 1,598/1,600 changed inside, 0 outside; solid box 1,600/1,600
    black; ellipse leaves corners untouched; move/corner-resize maths exact;
    Delete removes the selected area; 12 MP whole-image blur (90px) downloads in
    ~1.2s at 4000x3000 as JPG for JPG input; no 375px overflow; console clean.
  - ~~**Circle crop**~~ **SHIPPED 12 Oct 2026** (`/image/circle-crop-image`) —
    zero new deps; reuses Crop Image's `crop-stage` pointer-capture drag with the
    box rounded (`border-radius: 50%` makes the 9999px box-shadow dim a circle).
    Grips sit on the circle at 45° rather than the square's corners so they stay
    on the picture at the edges; grip drags project onto the diagonal and anchor
    the opposite corner, the slider keeps the centre. Output is a square at the
    crop's own size or 1024–128px. **Render order matters:** image → border ring
    (overshooting the edge by 1px) → `destination-in` filled arc → optional
    `destination-over` corner fill. Masking last gives one anti-aliased outer
    edge; a ring stroked over an already-masked circle leaves a fringe of photo
    pixels at partial alpha. `clip()` is avoided because it is not anti-aliased
    in every browser. JPG offered only once corners have a fill. Verified on the
    production build: corners alpha 0, 960 partial-alpha edge pixels at 320px,
    0 of 1,181 edge pixels tinted by the photo with a 5% white border, JPG 512px
    with white corners, drag/resize maths exact, no 375px overflow, console clean.
  - ~~**Grayscale / black and white**~~ **SHIPPED 10 Oct 2026**
    (`/image/black-and-white-image`) — zero new deps; pure pixel maths in
    `components/tools/grayscale.js` (node-tested). Three conversions, because
    "grayscale" is not one formula: Natural = Rec. 709 weights in **linear
    light** (pure red → 127, the brightness it appears to have), Classic =
    Rec. 601 luma on encoded bytes (red → 76, what most apps do, so offered for
    matching), Average. **Gotcha:** a 4096-step linear→sRGB table was a byte off
    for ~1 in 50 colours (the curve is steep near black); encode is now a binary
    search over exact per-byte boundaries — 0 mismatches over 201k colours vs the
    Math.pow path. Pure B&W: Otsu auto-threshold (alpha<128 excluded; takes the
    **middle of a tie plateau**, else two clean tones cut hard against the dark
    one), manual slider, or serpentine Floyd–Steinberg. **Finding in browser
    verification:** error diffusion preserves mean tone whatever the cut (a
    gradient dithered at t=200 kept 12.5/37.5/62.5/87.5% white per quarter), so
    the threshold UI is hidden while dithering and brightness/contrast steer it.
    Auto cut comes from the preview and is reused at full size so the download
    matches the preview. Verified on the production build (static server on
    `out/`): pixel values match the guide's numbers, binary output with alpha
    kept, 12 MP JPG, no 375px overflow, console clean.
- ~~**Invoice generator (GST)**~~ **SHIPPED 24 Oct 2026** (`/finance/gst-invoice-generator`)
  — zero new deps; pdf-lib + the rent receipt text helpers (`wrapText`,
  `normaliseText`, `amountInWords`). Logic in `components/tools/gstInvoice.js`
  (node-tested). Rule 46 tax invoice on A4: GSTIN check (state code + Luhn
  mod-36 check character, verified against published GSTINs), state follows the
  GSTIN's first two digits, place of supply defaults to the buyer's state and is
  overridable (bill-to-ship-to keeps the buyer's state; B2C goods go where
  delivery ends — explained in the guide rather than automated). CGST + SGST
  (UTGST for 04/26/31/35/38) vs IGST; tax is computed **per rate group** on the
  summed taxable value with each half rounded separately, so CGST always equals
  SGST and the printed tax summary reconciles — consequence: CGST+SGST can be one
  paisa above IGST (₹29,999.50 at 18% → 2 × 2,699.96 vs 5,399.91). Paise
  integers throughout; qty to 3 dp. Invoice no. validated to Rule 46(b) (≤16,
  letters/digits/-/). Multi-page item table with "continued" header and page
  numbers; 40-line cap. Ship-to, reverse charge, round-off toggle, notes.
  Not an e-invoice (no IRN/QR) — said plainly in the UI and guide. Verified on
  the production build (static server on `out/`): figures match the guide in
  both intra and inter-state, PDF downloads, GSTIN mistype message, 375px
  stacked rows with no overflow, console clean. Original note: strong
  finance-cluster synergy, but invoice-generator.com/Zoho/Canva own the head;
  India-GST angle only. M.
- ~~**Audio trim**~~ **SHIPPED 25 Oct 2026** (`/audio/audio-cutter`, new Audio
  category) — zero new deps, and better than planned on the format question:
  MP3 export needed no encoder at all. An MP3 is a chain of self-describing
  Layer III frames, so `components/tools/audioCut.js` scans them (ID3v2 skip,
  two-frame sync confirmation, resync past junk, ID3v1 kept) and copies the
  frames covering the selection byte-for-byte — a **lossless** cut, snapped
  outward to 26 ms frame boundaries. The source's Xing/Info/VBRI frame is
  dropped (its counts describe the whole file) and a fresh silent Xing frame
  with the cut's frame/byte counts is written only when kept frames vary in
  bitrate. Everything else (and MP3 with fades) decodes via
  `OfflineAudioContext` **at the file's own rate** (read from the MP3/WAV
  header — `decodeAudioData` otherwise resamples to the context rate) and
  saves 16-bit WAV with linear fades. Verified: node tests vs ffmpeg fixtures
  (CBR+ID3, VBR+Xing, MPEG-2 mono; ffprobe durations match frame maths, no
  decode errors, VBR cut reports 6.5045 s via the new Xing frame), and on the
  production build in the Browser pane (same 66,647-byte VBR cut, 48 kHz WAV
  kept at 48 kHz, fades ramp from 0, M4A decodes, 375px no overflow, console
  clean). Gotcha: synthetic `left_click_drag` in the Browser pane did not land
  on the canvas (coordinate-frame mapping); dispatching real `PointerEvent`s
  via javascript_tool verified the drag logic instead.

## Skip list (with reasons)

- **potrace / esm-potrace-wasm** — GPL. **lamejs** — LGPL + dormant.
- **Password generator, diff checker, regex tester as primary bets** — real
  demand, but head SERPs owned by entrenched single-brand incumbents; build only
  as cheap cluster-fillers, expect little traffic.
- **IFSC lookup** — feasible as static RBI data but ~170k thin programmatic
  pages = thin-content risk for a young domain.
- **PAN/Aadhaar validators** — checksum is client-side feasible but search
  intent is navigational to govt portals.
- **Speech-to-text via Web Speech API** — Chrome proxies audio to Google
  servers; contradicts the privacy promise.
- **Internet speed test / typing test** — infra or engagement-product plays.
- **PDF to EPUB** — feasible but poor output on layout-heavy PDFs.
- **Redact PDF** — only safe as rasterize-and-flatten; true content-stream
  redaction is dangerous to get slightly wrong. Revisit deliberately, not as a
  quick win.
- Previously ruled out and still ruled out: background removal (AGPL + ~100MB),
  Office→PDF (LibreOffice server), HTML-to-image, ffmpeg.wasm video (except
  stream-copy trim).

## Suggested integration

**Tier A and Tier B are now fully shipped** (Tier A closed 16 Aug 2026, Tier B
closed 24 Aug 2026 with Extract Images from PDF; PDF to PNG was ruled out as a
duplicate rather than built). The daily-ship feature slot is now working
through **Tier C** — half-day pair completions that also generate guide topics.
JSON to YAML shipped 26 Aug, XML Formatter 27 Aug, the string escapers 30 Aug,
the cron expression explainer 1 Sep and the HTML Beautifier 4 Sep, which
**closes the FreeFormatter inheritance set** — XML formatter, string escapers,
cron tools and the HTML formatter are all now live, and that keyword pool is
the one actively losing its incumbent.
Sort Lines followed on 4 Sep, completing the Remove Duplicate Lines / Remove
Line Breaks cluster.
XML to JSON shipped 6 Sep on exactly that reasoning — `xmlFormat.js`'s tree
made it an emitter rather than a dependency. JSON to XML followed on 7 Sep and closed that pair — needing
neither the escaper nor the parser the note above predicted, since
`xmlFormat.js` already carries the Name production. HMAC shipped 8 Sep as its
own tool at `/dev/hmac-generator` rather than as a bolt-on, for the URL.
CRC32 shipped 13 Sep as `/dev/file-checksum` — a file tool rather than a text
CRC box, since `/dev/hash-generator` already covers text and the search intent
is download verification. The whitespace remover shipped 19 Sep and the HTML tag
stripper 20 Sep (see their bullets above), so **the cheapest remaining Tier C
items are now text↔binary and Markdown↔HTML** (Markdown → HTML shipped 22 Sep, text↔binary 23 Sep and HTML → Markdown 24 Sep, so **Tier C is now closed** and the feature slot moves to Tier D and the PDF-IMAGE-ROADMAP Tier 3–5 remainder — Rotate / Flip Image shipped 26 Sep as the first of those, Watermark Image 3 Oct and the Meme Generator 4 Oct, which closes PDF-IMAGE-ROADMAP Tier 3 — next up are Tier D here and the @jsquash Tier 4 conversions there); image↔Base64, JSON to TypeScript and
the age/date-difference calculators have all since shipped. SVG to PNG shipped 13 Sep as `/image/svg-to-png` — filed under image
rather than convert because it outputs a raster and sits next to the other
Canvas tools for internal linking.
**Verification in scheduled runs, corrected a fourth time (19 Sep):** the local
static server is back. `python3 -m http.server` over `out/` in the background,
then `preview_start` with that `http://localhost:PORT/...` URL, was **not**
refused this run — the page hydrated, `javascript_tool` drove the real component
through React's own `onChange`, and `read_console_messages` and the mobile
viewport check both worked. That is the cheapest full-stack check available and
should be tried first, since it exercises the shipped bundle *and* the React
wiring, which node tests cannot reach: it is what caught this run's two UI
defects (a findings filter that hid tabs, contradicting the guide, and an
ungrammatical "1 lines out"). If it is refused again, the two fallbacks below
still hold and remain stronger than a `file://` snapshot, whose scripts never
run at all:
1. **Evaluate against the live site's own origin.** Navigate a fresh tab to any
   existing `https://zenoply.com/...` page and drive `javascript_tool` there.
   That is a real secure context, so `crypto.subtle` and the rest of the
   platform are present, and the browser's own implementation is available as an
   independent reference to check yours against (here: `subtle.sign("HMAC")`
   over 288 key/message length combinations). Keep the payload small — send a
   self-contained snippet, not the whole module inlined, or the source comes
   back through the transcript twice.
2. **Drive the shipped minified bundle in node.** Read the chunk, run it under a
   four-line webpack shim (`self.webpackChunk_N_E.push` collecting factories),
   then re-invoke the target factory with `new Function` and a trailing
   `return {…}` of the identifiers you want. Two gotchas: the factory's *own*
   parameters are minified, so bind the names parsed out of its signature rather
   than `(module, exports, __webpack_require__)`; and locate the internals **by
   shape, not by name** (the async function that xors a key block with `54`, the
   one whose body holds `1732584193`), since the minifier renames them on every
   build. Stub the require with a Proxy so React imports do not have to resolve.
   This covers the real built bytes end to end, including the async paths.
**Status 26 Oct 2026:** Tier D is now fully shipped too (Audio trim closed it on
25 Oct) and PDF-IMAGE-ROADMAP Tiers 1–5 are complete, so this backlog is empty.
The daily feature slot moved to ROADMAP.md finance UX (CSV export of loan
schedules shipped 26 Oct; shareable result URLs remain deferred — see there).
Next research run should refill this file from GSC query data.
**28 Oct 2026:** ROADMAP.md shareable result URLs shipped, so the finance UX
list is also empty bar the literal donut chart; the next feature slot is the
same hook on the five non-currency calcs, then Phase 4 SEO polish, until a
research run refills this file.
**29 Oct 2026:** the hook shipped on HRA, Gratuity and Percentage. Income Tax
and In-Hand Salary remain (per-country subcomponents, larger job); after
that, Phase 4 SEO polish until a research run refills this file.
**31 Oct 2026:** Income Tax and In-Hand Salary links shipped (all 22
per-country models), so shareable URLs are on every calculator. Next feature
slot: Phase 4 SEO polish until a research run refills this file.
**31 Oct 2026 (later run):** Phase 4 first pass shipped (homepage title/H1/intro, category meta descriptions + OpenGraph, 24 over-long tool descriptions rewritten keyword-first). Further Phase 4 work should be GSC-driven; this file still needs a research refill.
Tier D and the PDF-IMAGE-ROADMAP Tier 3–5 remainder sit behind it. Before heavy
investment in any single bet (e.g. per-exam programmatic pages), sanity-check
with 2–3 weeks of GSC data once the first pages index.
**1 Nov 2026:** feature slot took the named Phase 4 remainder — keyword-led category hub H1s + current-tool intros. Further Phase 4 work should be GSC-driven; this file still needs a research refill.
**2 Nov 2026:** backlog still empty; feature slot took a Phase 4 gap found by checking the live site: no favicon existed, and no site-level JSON-LD. Shipped the favicon set + WebSite/Organization/CollectionPage schema. Also corrected the NPS Calculator for PFRDA's Dec 2025 exit rules (20% minimum annuity). This file still needs a GSC-driven research refill.
**4 Nov 2026:** backlog still empty; feature slot took ROADMAP.md's last open chart item — a `Donut` breakdown on Mortgage (all-in monthly) and India In-Hand Salary (CTC split). Guide slot: "SIP vs RD" comparison. This file still needs a GSC-driven research refill.
**5 Nov 2026 (later run):** backlog still empty; feature slot closed ROADMAP.md's last open cross-cutting item — tool pages now link back to every guide that links them (up to 3, ranked by link count), fixing 248 one-way links. Guide slot: "Prepay Your Home Loan or Invest in SIP?" comparison. This file still needs a GSC-driven research refill.
**6 Nov 2026:** backlog still empty; feature slot took a Phase 4 gap — 101 guide meta descriptions were over 160 chars, so guides got a short `metaDesc` and a `npm run check-meta` lint. Guide slot: "FD vs RD: Which Is Better?" comparison. This file still needs a GSC-driven research refill.
**7 Nov 2026:** backlog still empty; feature slot took a Phase 4 gap — 17 guide `<title>`s were over 60 characters, so guides got a short `metaTitle`, over-long tool titles drop the "Free Online Tool" suffix, and `npm run check-meta` lints title length. Guide slot: "CAGR vs Absolute Return" comparison. This file still needs a GSC-driven research refill.
**8 Nov 2026:** backlog still empty; feature slot took a Phase 4 gap — the 10 shortest live tool descriptions (98–124 chars) rewritten at 150–160 and `npm run check-meta` now enforces a 120-char floor. Guide slot: "Step-Up SIP vs Regular SIP" comparison. This file still needs a GSC-driven research refill.
**9 Nov 2026:** backlog still empty; feature slot took a Phase 4 gap — guide Article JSON-LD gained `datePublished` + `image` and og:article times (git-derived `published` on 3 revised guides, check-meta date lint). Guide slot: "Flat vs Reducing Interest Rate" comparison guide (EMI + Simple Interest calculators). Still needs a GSC-driven research refill.
**13 Nov 2026:** backlog still empty; feature slot took a Phase 4 gap — category hubs linked to zero guides, so each hub now lists its category's guides (all 140 linked from a hub). Guide slot: "Home Loan Tenure: 15, 20 or 30 Years" comparison (EMI + Loan Prepayment calculators). Still needs a GSC-driven research refill.
**14 Nov 2026:** backlog still empty; feature slot took a Phase 4 gap — homepage, hubs, /guides and /privacy now get their own canonical + OpenGraph via `pageMetadata()`. Guide slot: "How Much Money Do You Need to Retire in India?". (That run committed but did not push; pushed with 15 Nov.)
**15 Nov 2026:** backlog still empty; feature slot took a Phase 4 gap — the stale "Tool not found / 1,000 more on the way" 404 became a recovery page (categories with counts, popular tools, guides link) and tool schema got per-category `applicationCategory`. Guide slot: "How Much Home Loan Can I Get on My Salary?" (EMI + In-Hand Salary). Still needs a GSC-driven research refill.
**18 Nov 2026:** backlog still empty; feature slot took a Phase 4 quality gap found by auditing guide links — a quoted `javascript:` example rendered as a live link on the Markdown guide; fixed in `GuidePage` and `check-meta` now lints every guide link. Guide slot: "Rent vs Buy a House in India". Still needs a GSC-driven research refill.
**20 Nov 2026:** backlog still empty; feature slot took a Phase 4 gap — guides had no table block, so comparisons were lists of sentences. Added a `table` body block (GuidePage + CSS + check-meta shape lint) and converted the figures in four finance guides. Guide slot: "5,000 SIP for 10, 15 and 20 Years: How Much Will You Get?" (SIP Calculator). Next runs: convert the remaining comparison guides' list-style figures to tables. Still needs a GSC-driven research refill.
**21 Nov 2026:** backlog still empty; feature slot took the 20 Nov follow-up — nine more figure lists converted to tables across eight finance guides (18 guide tables before the new guide, 21 after). Guide slot: "5 Lakh Personal Loan EMI for 3, 4 and 5 Years" (EMI Calculator; first personal-loan guide). The table conversion is now done for every guide whose lists were rows of figures. Still needs a GSC-driven research refill.
**22 Nov 2026:** backlog still empty; feature slot took a Phase 4 gap — hub CollectionPage JSON-LD gained a `mainEntity` ItemList (category hubs list their live tools, /guides every guide). Guide slot: "10 Lakh FD Interest Per Month: Payout, Maturity and Tax" (FD Calculator). Still needs a GSC-driven research refill.
**25 Nov 2026:** backlog still empty; feature slot took the next Phase 4 FAQ tranche — six finance calculators (EMI, Loan Prepayment, PPF, Lumpsum, SWP, CAGR) went from 3 to 5–6 FAQs (17 new answers, 589 total). Guide slot: "10 Lakh One-Time Investment: What It Grows to in 5, 10, 15 and 20 Years" (Lumpsum Calculator). Still needs a GSC-driven research refill.
**15 Dec 2026:** backlog still empty; feature slot took a correctness gap found auditing the PDF stamping tools — Add Page Numbers and Watermark PDF ignored /Rotate and the CropBox (numbers ran up the side of scanned landscape pages; the watermark sat off-centre), and a non-WinAnsi watermark (₹, Devanagari) failed as "file may be corrupted". New `components/tools/pdfStamp.js` maps visible coordinates through pdfCrop's `displayToPage()`; checked against pdf.js viewports in node and on the production `out/` bundle. Guide slot: "How Long Does It Take to Double Your Money? The Rule of 72" (Compound Interest + Lumpsum/CAGR/FD). Still needs a GSC-driven research refill.
**16 Dec 2026:** backlog still empty; feature slot took the next Phase 4 FAQ tranche — the five PDF/image tools still on 3 FAQs (Protect PDF, PDF Metadata, Remove Pages, Image Converter, Passport Photo Maker) went to 5 each (10 new answers, 653 total), every answer checked against the component. Four tools remain on 3 FAQs (Text Reverser, YAML to JSON, Rent Receipt and GST Invoice generators). Guide slot: "15 LPA In-Hand Salary: Monthly Take-Home After PF and Tax" (In-Hand Salary + Income Tax/NPS/Gratuity). Still needs a GSC-driven research refill.
**19 Dec 2026:** backlog still empty; feature slot closed the Phase 4 FAQ tranche — the last four tools on 3 FAQs (Text Reverser, YAML to JSON, Rent Receipt and GST Invoice generators) went to 5–6 (8 new answers, 661 total; no live tool is left on 3). Checking the YAML FAQ found it false: `key: |` silently dropped the text beneath it and anchors/aliases/tags came back as literal strings; the parser moved to `components/tools/yamlParse.js` and now refuses those (plus tab indentation and continued plain values) with the line number. Guide slot: "20 LPA In-Hand Salary: Monthly Take-Home After PF and Tax" (In-Hand Salary + Income Tax/NPS/Gratuity). Still needs a GSC-driven research refill.
**20 Dec 2026:** backlog still empty; feature slot took the next Phase 4 FAQ tranche — six finance calculators on 4 FAQs (SIP, Step-Up SIP, GST, FD, Compound Interest, RD) went to 6 (12 new answers, 673 total), every figure recomputed from the component formulas. 32 tools remain on 4 FAQs (mostly image/PDF, plus Income Tax and Mortgage). Audit note: FD and Compound Interest accept fractional years typed into the box but the yearly chart rounds to whole years (minor, not fixed). Guide slot: "50 Lakh Home Loan EMI for 15, 20 and 30 Years" (EMI Calculator). Still needs a GSC-driven research refill.
**23 Dec 2026:** backlog still empty; feature slot fixed the chart issue logged on 20 Dec, which was wider than noted: eight calculators drew whole years only. RD was wrong at ordinary slider values (a 15-month RD plotted to month 12) and SWP drew a mid-year run-out at the next full year; FD, Compound Interest, Lumpsum, Simple Interest, CAGR and SIP were wrong for typed part-years. Charts now end at the exact term via `yearPoints()` (`lib/chartPoints.js`) and MiniChart's optional `xs`. PPF still plots whole years for a typed part-year (min 15, step 5; not fixed). Guide slot: "Gratuity for 5, 10, 15 and 20 Years of Service", with the older gratuity guide, FAQ and calculator note corrected for the Code on Social Security, 2020 (in force 21 Nov 2025: fixed-term staff qualify after one year, allowances above 50% of pay count as wages). Those rules were checked against secondary sources quoting the Ministry FAQs, not the FAQ text itself. Still needs a GSC-driven research refill.
**23 Dec 2026 (later run):** backlog still empty; feature slot fixed a correctness gap in the India tax engine: surcharge above 50 lakh was missing from Income Tax and In-Hand Salary (the latter did not disclose it, though its slider reaches 1 crore, where it overstated pay by about 20,000 a month). `computeTax()` now applies 10/15/25% (37% above 5 crore, old regime only) with marginal relief, from the Finance Act 2026 notes in `lib/tax/research/IN.md`; nine new `verify-tax` checks. Not modelled: tax on employer PF + NPS above 7.5 lakh a year (matters above about 1.25 crore CTC at 50% Basic). Guide slot: "1 Crore Salary In-Hand: Monthly Take-Home After Tax and Surcharge" (In-Hand Salary + Income Tax/NPS). Still needs a GSC-driven research refill.
**23 Dec 2026 (third run):** backlog still empty; feature slot fixed Crop Image's ratio lock (typing a width or height near the picture's edge clamped only the other side, so a 1:1 crop could come out 3500x3000; `components/tools/cropBox.js` now limits both) and added nine FAQ answers across Mortgage, Crop, Rotate, Split, Blur and Image to Text (684 total). 25 tools remain on 4 FAQs. Guide slot: "How Much Car Can I Afford on My Salary?" (EMI Calculator). Runs overlapped today: three resumed at once in one checkout, so this one worked in a separate git worktree. Still needs a GSC-driven research refill.
**24 Dec 2026:** backlog still empty; feature slot fixed number loss in the JSON tools. JSON Formatter, JSON to CSV, CSV to JSON and JWT Decoder went through JSON.parse/stringify, so a 20-digit ID was rounded, 1.50 became 1.5, 1e400 became null, repeated keys vanished and integer-like keys moved to the front. New `components/tools/jsonFormat.js` copies every token as written (iterative, line/column errors, notes for numbers JSON.parse would round and for repeated keys); `csvJson.js` holds both CSV directions, and CSV to JSON keeps a number as text when JavaScript would round it. Checked against JSON.parse for validity on 30,000 mutated inputs and byte-for-byte against the old output on ordinary data. Test gotcha: Node 26.3 (V8 14.6) JSON.parse itself returned a wrong key for some sibling keys differing only by an escape, so do not use it as the oracle for escaped keys. Guide slot: "Why Does JSON Change Large Numbers?" (JSON Formatter, plus the CSV converters and JSON to TypeScript). Still needs a GSC-driven research refill.
**26 Dec 2026:** backlog still empty; feature slot rebuilt YAML to JSON. The hand-rolled parser refused block scalars (| and >), anchors, tags, multi-line text and multi-document files, so most CI and Kubernetes YAML failed, and it rounded long IDs and turned 1.50 into 1.5. It now uses `yaml` 2.9.1 (ISC, ~104 KB raw chunk loaded only once text is entered) and `components/tools/yamlJson.js` writes JSON from the parsed tree, so digits and key order survive. Checked with 20,000 JSON → YAML → JSON round trips, 3,000 results against Ruby Psych, alias bombs, and the shipped bundle driven in node. Gotchas: the library's `uniqueKeys` check is quadratic (60k lines took 3.3 s; off, with our own Set check, 0.24 s), and `resolveKnownTags: false` keeps !!binary as text. Guides gained a `code` body block (a `ul` of code lines loses indentation); older guides still using that workaround can be converted. Guide slot: "YAML Multiline Strings: | vs > Explained". Still needs a GSC-driven research refill.
**29 Dec 2026:** backlog still empty; feature slot fixed page sizes in Compress PDF and OCR PDF (written 26 Dec in an interrupted run, tested and shipped 29 Dec). Compress PDF used the render scale as the page box, so A4 came out 1.3x to 2x too big depending on the level; OCR PDF kept the page size Tesseract guessed from a canvas with no DPI. Both now use the pdf.js scale-1 viewport, which also accounts for /Rotate. Compress PDF no longer downloads a result that is not smaller than the original. Checked on the production build with a 300 DPI scan of A4, A4 landscape, Letter and /Rotate 90 pages: every size matched in pdfinfo at all three levels, and OCR word boxes sat within 5 pt of the source text. Guide slot: "PDF Too Large to Email? 5 Ways to Send It". Still needs a GSC-driven research refill.
**30 Dec 2026:** backlog still empty; feature slot fixed JPG to PDF. pdf-lib ignores the Exif Orientation tag, so portrait phone photos came out sideways, and it embeds the JPEG whole, so GPS position and camera details went into the PDF. New `components/tools/imagesToPdf.js` applies the turn in the drawing matrix and drops metadata plus anything after the end of the picture (motion-photo video), without re-encoding. Also new: US Letter, Auto/Portrait/Landscape pages (Auto is the default, so a wide photo now gets a landscape page), format taken from the bytes, and errors that name the file. All 8 orientations matched macOS ImageIO, in source and in the shipped bundle driven in node; not checked in a live browser (the preview server needs approval in scheduled runs). Guide slot: "How to Turn Photos of a Document into One PDF". Seen while auditing, not fixed: Case Converter treats accented letters as word breaks; Image Resizer presets stretch the picture and it only saves PNG; Word Counter counts emoji as 2+ characters; Base64 Decode rejects the URL-safe alphabet and binary data. Still needs a GSC-driven research refill.
**31 Dec 2026:** backlog still empty; feature slot rebuilt Image Resizer, one of the items logged on 30 Dec. Presets stretched any picture of a different shape and the only output was PNG. New `components/tools/imageResize.js` (pure, node-tested) plans Crop to fill (default, with a position slider), Fit with bars, or Stretch; output keeps the input format and can be switched between JPG, PNG and WebP. Also new: 13 presets including 4x6, 5x7, 8x10, A4 and US Letter at 300 DPI (sheet turns with the photo, JFIF density or pHYs written, real pixels per inch shown), 25/50/75% buttons, live preview, 40 MP limit, and a warning when enlarging. 600,000 random crop/fit/stretch plans stayed in bounds; the density tags read back as 300 DPI in macOS `sips`; the production build was driven in the Browser pane (all three modes, all three formats, alpha kept, no 375px overflow). Not checked in Safari, where WebP falls back to PNG by design. Guide slot: "Photo Print Sizes in Pixels: 4x6, 5x7, 8x10 and A4". Still open from the 30 Dec audit: Case Converter treats accented letters as word breaks; Word Counter counts emoji as 2+ characters; Base64 Decode rejects the URL-safe alphabet and binary data. Still needs a GSC-driven research refill.
**1 Jan 2027:** backlog still empty; feature slot upgraded Word Counter, one of the items logged on 30 Dec. Emoji counted as 2 to 11 characters, a last sentence without a full stop was missed, "Dr." ended a sentence, and Chinese or Japanese text counted as one word per run. New `components/tools/textStats.js` (pure, node-tested) fixes those. Also new: reading time (238 wpm) and speaking time (110/130/150 wpm), a limit box in words or characters, and rows for X, Instagram, LinkedIn, meta description and text messages. X weights match `config/v3.json` in the twitter-text repo (an ellipsis or emoji is 2, a link 23; only http(s) links are recognised, bare domains are not). SMS rows use the GSM alphabet with 160/153 and 70/67 places. Word, character, X and SMS counts matched plain ASCII rules on 50,000 random strings; 1 MB inputs take about 20 ms; the production build was driven in the Browser pane at 375px. The Instagram and LinkedIn limits come from third-party lists, not the platforms' own help pages. Guide slot: "How Many Words Is a 5-Minute Speech?", with the older word count guide corrected to match the tool. Still open from the 30 Dec audit: Case Converter treats accented letters as word breaks; Base64 Decode rejects the URL-safe alphabet and binary data. Still needs a GSC-driven research refill.
**2 Jan 2027:** backlog still empty; feature slot upgraded Case Converter, one of the items logged on 30 Dec. "über" came out as "üBer", Title Case gave every small word a capital, NASA and iPhone lost their capitals, userFirstName collapsed to userfirstname, and "example.com" became "example.Com". New `components/tools/textCase.js` (pure, node-tested) adds title case in AP, APA, Chicago (18th edition) and MLA style, keeps acronyms unless a line is mostly capitals, converts line by line, and adds Capitalize Each Word, PascalCase, kebab-case and CONSTANT_CASE. Word lists cannot tell a preposition from an adverb or a verb particle, so short texts get a list of words to check. 60,000 random strings came back with only letter case changed; the production build was driven in the Browser pane at 375px. Sources: APA's title case page and Chicago's "What's New in the 18th Edition" directly; AP and MLA from secondary summaries, as both guides are paywalled. FAQs 696 → 699. Guide slot: "Which Words Do You Capitalize in a Title?", with the older case formats guide corrected to match the tool. Still open from the 30 Dec audit: Base64 Decode rejects the URL-safe alphabet and binary data. Still needs a GSC-driven research refill.
