# NoisyShadow project page

Open [index.html](index.html) directly in a browser. No build, package manager, server or external font request is required. Keep the assets folder beside the HTML file.

## Updating the page

- Edit the title, author details, abstract, method, benchmark rows and ablations in `index.html`. Each benchmark cell stores BER, SER and NER in that order in `data-errors`. Keep the visible BER value in sync. Use an en dash for missing values.
- The benchmark table follows the main manuscript. Component ablations show percentage-point changes from the full model. The final row gives absolute percentages. Keep the abstract in a single paragraph. The ISTD omission chart uses the separate 12-epoch experiment. Its bar lengths are normalized to 21% BER.
- The example carousel uses individual panels. Figures 1–14 and S1 are WebP renders of the manuscript and supplementary figures. Keep the numbered HTML figures in paper order. The Figures button and the viewer use the same images and read their titles and labels from the data-title and data-number attributes. Add examples in `assets/figures/` and update the examples array in `assets/page.js`.
- Edit layout, typography and mobile rules in `assets/style.css`. The site uses local [Inter](assets/fonts/OFL.txt) and a GitHub mark from [Octicons](assets/octicons-LICENSE.txt).
- The [POL project page](https://wuwen1994.github.io/POL/) informed the layout and interaction design. The implementation and article content are independent.

## Image delivery

The fifteen full-resolution WebP figures stay in `assets/figures/`. Each `picture` uses AVIF previews for small and large screens, with a WebP fallback. The viewer loads the original from `data-full` on explicit zoom. Keep the figure aspect ratios identical when updating previews. The small backgrounds in `assets/previews/placeholders.css` are for slow connections. The Inter subset covers the Latin text used here.

## Publication checklist

[Project page](https://yuhuan02.github.io/NoisyShadow-project/) · [Code](https://github.com/yuhuan02/NoisyShadow)

After publication, replace the Paper and Model placeholders with verified URLs and add the official BibTeX entry.

The root contains a static entry point and `.nojekyll`. All asset URLs are relative so the page can be served from a GitHub Pages project subdirectory. No deployment workflow is included.
