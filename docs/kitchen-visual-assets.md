# Kitchen configurator visual asset manifest

## Approved cabinet finish perspectives

All nine supplied WebPs are checked in unchanged under `public/kitchens/cabinet-finishes/`. They show the Limestone Effect countertop, Standard BBQ and Standard orientation. The Olive renders are the defaults on the collection and product pages.

| Model | Signature Olive · included | Desert Sand · included | Charcoal · included |
| --- | --- | --- | --- |
| Essential | `OH-K01-essential-olive.webp` | `OH-K01-essential-sand.webp` | `OH-K01-essential-charcoal.webp` |
| Signature | `OH-K02-signature-olive.webp` | `OH-K02-signature-sand.webp` | `OH-K02-signature-charcoal.webp` |
| Entertainer | `OH-K03-entertainer-olive.webp` | `OH-K03-entertainer-sand.webp` | `OH-K03-entertainer-charcoal.webp` |

Use WebP at approximately 1,600–1,900 px wide. The site requests responsive sizes and preloads the available finishes for the active model only. For other countertops, BBQs, orientations and views, use the variant paths below.

## Missing kitchen renders

The full manifest supports 486 combinations, with 9 provided and 477 awaiting approved files. The following rows account for every missing key without listing each permutation individually.

| View | Orientation | Scope | Missing |
| --- | --- | --- | ---: |
| Perspective | Standard | All three models, every finish and BBQ combination except the nine approved keys above | 72 |
| Perspective | Mirrored | All models × cabinet finishes × countertop finishes × BBQ tiers | 81 |
| Front elevation | Standard and mirrored | All models × cabinet finishes × countertop finishes × BBQ tiers | 162 |
| Plan | Standard and mirrored | All models × cabinet finishes × countertop finishes × BBQ tiers | 162 |

Supply additional variants at `public/kitchens/{model}/{cabinet}/{countertop}/{equipment}/{orientation}/{view}.webp`. The manifest also accepts JPG and PNG. Model IDs are `essential`, `signature`, `entertainer`. Cabinet IDs are `signature-olive`, `desert-sand`, `charcoal`. Countertop IDs are `limestone`, `travertine`, `dark-stone`. Other IDs are `standard|professional|reserve` for equipment, `standard|mirrored` for orientation, and `perspective|elevation|plan` for view.

Prioritize the default finishes in mirrored orientation and the standard model elevations and plans. Supply separately rendered mirrored assets with readable appliance marks. The configurator uses the closest approved same-model, same-orientation reference and identifies differing options. In the absence of that view it uses an illustrative layout schematic. Engineering and installation details remain subject to review.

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
