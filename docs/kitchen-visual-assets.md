# Kitchen configurator visual asset manifest

## Cabinet and countertop perspectives for review

The supplied [manifest](../src/content/kitchen-render-manifest.json) maps all 27 WebPs in `public/kitchens/cabinet-finishes/`. Each model has three cabinet finishes and three countertops in Standard orientation with the Standard BBQ. The Olive and Limestone renders remain the defaults on the collection and model pages.

The manifest marks these files as pending review. The configurator preloads responsive images for the active model and orientation, and displays a reference caption if the image differs from the requested configuration.

## Missing kitchen renders

The configurator shows standard-orientation perspective renders only. It uses the closest available perspective for equipment combinations without dedicated photographs and identifies differences below the image. Requests for mirrored layouts are recorded for quotation and technical review.

For future asset additions, the manifest can also discover files at `public/kitchens/{model}/{cabinet}/{countertop}/{equipment}/{orientation}/{view}.webp`. The drawing components and elevation and plan asset support remain in the codebase for future use.

## Manufacturer BBQ imagery

The following closed-lid front product images are the official lead images linked from the Napoleon product pages. The files use the same 416 × 320 transparent WebP canvas and preserve the original product proportions.

| Tier and confirmed SKU | Asset | Manufacturer source |
| --- | --- | --- |
| Standard · BI32PSS | `public/kitchens/appliances/bbq-standard.webp` | [Napoleon PNG](https://www.napoleon.com/sites/default/files/products/Built-in-BI32-Grill-Str-Closed-400_a9557436.png) |
| Professional · BIG32RBPSS-1 | `public/kitchens/appliances/bbq-professional.webp` | [Napoleon PNG](https://www.napoleon.com/sites/default/files/products/Web_400px-BIG32RB-Grillhead-Str-Closed-KnobsOn_83c76eb1.png) |
| Reserve · BIG32RBPMK-1 | `public/kitchens/appliances/bbq-reserve.webp` | [Napoleon PNG](https://www.napoleon.com/sites/default/files/products/BIG32RBPMK-1-Web-Thumb-400-01-Graphic_PNG_Raster-BIG32RBPMK-1_Prod-Str2_02eb05ed.png) |

## Missing countertop samples

| File | Approved source required |
| --- | --- |
| `public/kitchens/materials/limestone.webp` | Limestone Effect material sample |
| `public/kitchens/materials/travertine.webp` | Travertine Effect material sample |
| `public/kitchens/materials/dark-stone.webp` | Dark Stone material sample |

Supply evenly lit, square samples for the worktops. Existing indicative swatches are displayed until the approved textures are supplied.
