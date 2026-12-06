# Kitchen configurator visual asset manifest

## Cabinet and countertop perspectives for review

The supplied [manifest](../src/content/kitchen-render-manifest.json) maps all 27 WebPs in `public/kitchens/cabinet-finishes/`. Each model has three cabinet finishes and three countertops in Standard orientation with the Standard BBQ. The Olive and Limestone renders remain the defaults on the collection and model pages.

The manifest marks these files as pending review. The configurator preloads responsive images for the active model and orientation, and displays a reference caption if the image differs from the requested configuration.

## Missing kitchen renders

The full manifest supports 486 combinations, with 27 provided and 459 awaiting approved files. The following rows account for every missing key without listing each permutation individually.

| View | Orientation | Scope | Missing |
| --- | --- | --- | ---: |
| Perspective | Standard | All three models, every finish and BBQ combination except the 27 supplied keys above | 54 |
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

Confirm the manufacturer SKU for each BBQ tier before adding its official product image to the corresponding path above. The configurator displays a pending image tile until the approved file exists. An available image can be enlarged without changing the equipment selection.
