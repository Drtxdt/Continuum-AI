# Continuum V0.2 editorial image prompts

These four original raster assets were generated with the built-in `image_gen` tool on 2026-11-25. No CLI/API fallback or stock photographs were used. The generated PNG originals were copied into this project; the original generated files were left in place.

All sources are 1536 × 1024 RGB PNG. Delivery WebP files are 1200 × 800, produced by Lanczos downsampling and WebP encoding. The originals are retained to allow later re-export. Use the `.webp` files in the web application.

| Asset | WebP bytes | WebP quality | Suggested alt text |
| --- | ---: | ---: | --- |
| safety-review | 114494 | 84 | Researchers reviewing printed charts around a wooden table |
| developer-workspace | 65902 | 84 | A programmer working at a quiet blue-gray desk |
| customer-publishing | 134286 | 76 | Printed page layouts and image proofs in an independent publishing studio |
| model-evaluation | 47678 | 84 | Overlapping glass plates refracting violet and red light |

## safety-review

Original: `safety-review.png`  
Web delivery: `safety-review.webp`  
Built-in source: `C:\Users\dell\.codex\generated_images\01a21265-3fc8-73f1-972d-5f73076d1d70\exec-2e7f02b9-cecf-47d3-9f71-4fa1f22f22d4.png`

### Final prompt

```text
Use case: photorealistic-natural. Asset type: landscape editorial photograph for a thoughtful independent AI research publication. Primary request: a small group of fictional researchers calmly reviewing printed experiment pages and restrained data charts around a table. Natural candid documentary photography, not a staged corporate stock photo. Composition: landscape 3:2, slightly elevated close view of the working table and researchers' hands and partial faces; the paper discussion is the visual focus. Lighting and palette: soft late-afternoon window light, warm neutrals, cream paper, muted walnut and ochre, subtle authentic film grain. Materials: real paper, pencils, a simple wooden table, lived-in research workspace. Charts should be simple visual marks with no readable words or numerals. People must be fictional, anatomically credible, unstylized, modest everyday clothing. Constraints: no lettering, no logos, no visible brand marks, no watermarks; no futuristic holograms; no giant screens; no artificial neon. Create a single original polished photograph, at least 1536 pixels wide.
```

## developer-workspace

Original: `developer-workspace.png`  
Web delivery: `developer-workspace.webp`  
Built-in source: `C:\Users\dell\.codex\generated_images\01a21265-3fc8-73f1-972d-5f73076d1d70\exec-899b05cb-e9a9-43b7-ba6f-7a0c24baa8bd.png`

### Final prompt

```text
Use case: photorealistic-natural. Asset type: landscape editorial photograph for an independent AI developer publication. Primary request: a thoughtful programmer's real workspace, focused and quiet, with a person partly visible working at a desk beside a screen. Scene: a modest contemporary studio with one broad computer monitor, notebook, keyboard and uncluttered desk. The screen carries indistinct software panes and abstract code-like line textures, entirely illegible with no readable letters or numbers. Composition: landscape 3:2, an intimate side-and-over-shoulder view, desk and monitor as primary subject; natural believable proportions and cable details. Lighting and palette: cool soft daylight with muted slate blue, faded navy, pale gray, understated warm skin tones; balanced shadows and gentle photographic grain. Style: nuanced documentary photography with restrained editorial art direction, not a glossy stock photo. Constraints: no lettering, no brands, no logos, no watermarks; no glowing neon, holograms or science-fiction setting. A single original photograph, at least 1536 pixels wide.
```

## customer-publishing

Original: `customer-publishing.png`  
Web delivery: `customer-publishing.webp`  
Built-in source: `C:\Users\dell\.codex\generated_images\01a21265-3fc8-73f1-972d-5f73076d1d70\exec-c7884868-f8bd-4187-a89e-43107b036d43.png`

### Final prompt

```text
Use case: photorealistic-natural. Asset type: landscape editorial photograph for a customer story on a thoughtful independent AI publication. Primary request: an independent editorial publishing studio's working desk, with printed page layouts, several open publication spreads, paper mockups, photography contact sheets and tactile materials arranged naturally during a real work session. The scene should communicate careful editorial craft and publishing work without any written words. Composition: landscape 3:2, slightly elevated three-quarter view of the desk in a small daylight studio, focus on page-layout arrangements and clipped image proofs; a quiet, human, lived-in workspace. Lighting and palette: natural soft daylight, warm cream papers, weathered pale tabletop, restrained accents of ink blue and burnt red. Style: realistic magazine documentary photography, fine material detail, gentle photographic grain, aesthetically considered but not staged luxury stock. All page columns must be abstract soft gray blocks, completely illegible and without letters or numerals. Constraints: no lettering, no logos, no brand marks, no watermarks, no neon, no futuristic props. A single original photograph, at least 1536 pixels wide.
```

## model-evaluation

Original: `model-evaluation.png`  
Web delivery: `model-evaluation.webp`  
Built-in source: `C:\Users\dell\.codex\generated_images\01a21265-3fc8-73f1-972d-5f73076d1d70\exec-2dd7480f-2cd3-45ef-879d-a0f5977c4bb3.png`

### Final prompt

```text
Use case: photorealistic-natural. Asset type: landscape editorial science photograph for a story about evaluating AI models. Primary request: a close-up scientific imaging study of real optical glass plates and layered spectral refraction, a precise tactile laboratory material image. Several thin flat glass slabs overlap at oblique angles, revealing sharp internal edges and fine translucent interference layers; the subject reads as physical glass photographed through a scientific optical setup. Composition: landscape 3:2, macro crop with layered diagonal sheets and restrained deep negative space. Lighting and palette: deep muted violet, wine red, soft lavender and a few pale spectral highlights; directional laboratory light illuminating glass against near-black plum; subtle grain and real optical imperfections. Style: sophisticated experimental still-life photography, exact material realism, no rendered-looking generic futuristic graphics. Constraints: no circular objects, no rings, no loops, no torus forms, no neon sci-fi lighting, no holograms, no interface elements, no lettering, no symbols, no logos, no watermark. A single original photograph, at least 1536 pixels wide.
```

## Original fictional partner identities

The six partner logos are native SVG artwork created for this project, not generated raster images. Their signets are original and the names are fictional in the Continuum interface. No real company identity was used as a reference. `../partners.mjs` exports `PARTNER_IDENTITIES` and `partnerLogo(name)`; the function accepts either the display name or the stable slug. It returns an accessible inline SVG whose strokes and fills follow `currentColor`. Unknown names return an empty string.

- Morrowfield — engraved field signet and literary serif wordmark.
- Kitewell — asymmetrical four-part kite and rounded lowercase typography.
- Orynth — split architectural portal and spaced technical capitals.
- Formhaven — modular frame signet and compact stacked typography.
- Serein Works — fine rain arcs and an italic serif atelier mark.
- Northfold — folded directional N and strong condensed capitals.

