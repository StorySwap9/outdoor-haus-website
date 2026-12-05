# Kitchen configurator visual asset manifest

## Approved assets in the draft

| Model | Cabinet | Countertop | BBQ | Orientation | View |
| --- | --- | --- | --- | --- | --- |
| Essential · OH–K01 | Signature Olive | Limestone Effect | Standard | Standard | Perspective |
| Signature · OH–K02 | Signature Olive | Limestone Effect | Standard | Standard | Perspective |
| Entertainer · OH–K03 | Signature Olive | Limestone Effect | Standard | Standard | Perspective |

The three approved original compositions are available as optimized WebP copies. They also supply the configurator model thumbnails.

## Dedicated cabinet finish perspectives

Place the nine filenames below in `public/kitchens/cabinet-finishes/`. The current Olive renders have been moved there without recompressing them. Supply the six remaining files with the same camera and layout as the corresponding Olive image. Each file represents Limestone Effect, the Standard BBQ and Standard orientation.

| Model | Signature Olive · included | Desert Sand · pending | Charcoal · pending |
| --- | --- | --- | --- |
| Essential | `OH-K01-essential-olive.webp` | `OH-K01-essential-sand.webp` | `OH-K01-essential-charcoal.webp` |
| Signature | `OH-K02-signature-olive.webp` | `OH-K02-signature-sand.webp` | `OH-K02-signature-charcoal.webp` |
| Entertainer | `OH-K03-entertainer-olive.webp` | `OH-K03-entertainer-sand.webp` | `OH-K03-entertainer-charcoal.webp` |

Use WebP at approximately 1,600–1,900 px wide. The site requests responsive sizes and preloads the available finishes for the active model only. For other countertops, BBQs, orientations and views, use the variant paths below.

## Missing kitchen renders

The full manifest supports 486 combinations, with 3 provided and 483 awaiting approved files. The following rows account for every missing key without listing each permutation individually.

| View | Orientation | Scope | Missing |
| --- | --- | --- | ---: |
| Perspective | Standard | All three models, every finish and BBQ combination except the three approved keys above | 78 |
| Perspective | Mirrored | All models × cabinet finishes × countertop finishes × BBQ tiers | 81 |
| Front elevation | Standard and mirrored | All models × cabinet finishes × countertop finishes × BBQ tiers | 162 |
| Plan | Standard and mirrored | All models × cabinet finishes × countertop finishes × BBQ tiers | 162 |

Supply additional variants at `public/kitchens/{model}/{cabinet}/{countertop}/{equipment}/{orientation}/{view}.webp`. The manifest also accepts JPG and PNG. Model IDs are `essential`, `signature`, `entertainer`. Cabinet IDs are `signature-olive`, `desert-sand`, `charcoal`. Countertop IDs are `limestone`, `travertine`, `dark-stone`. Other IDs are `standard|professional|reserve` for equipment, `standard|mirrored` for orientation, and `perspective|elevation|plan` for view.

Prioritize the standard BBQ and Limestone Effect versions in Desert Sand and Charcoal, followed by the default finishes in mirrored orientation and the standard model elevations and plans. Supply separately rendered mirrored assets with readable appliance marks. The configurator uses the closest approved same-model, same-orientation reference and identifies differing options. In the absence of that view it uses an illustrative layout schematic. Engineering and installation details remain subject to review.

## Missing sample assets

| File | Approved source required |
| --- | --- |
| `public/kitchens/appliances/standard.webp` | Napoleon 500 Series 32-inch |
| `public/kitchens/appliances/professional.webp` | Napoleon 700 Series 32-inch Stainless Steel |
| `public/kitchens/appliances/reserve.webp` | Napoleon 700 Series 32-inch Matte Black |
| `public/kitchens/materials/limestone.webp` | Limestone Effect material sample |
| `public/kitchens/materials/travertine.webp` | Travertine Effect material sample |
| `public/kitchens/materials/dark-stone.webp` | Dark Stone material sample |

Use consistent product angles and backgrounds for the appliance thumbnails and evenly lit, square samples for worktop textures. Existing indicative swatches and equipment names are displayed until approved assets are supplied.
