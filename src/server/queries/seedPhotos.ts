// Match the original seed only. New catalog photography always takes precedence.
const photos: Record<string, [string, number, string]> = {
  "oxford-cotton-shirt": ["men", 0, "1596755094514-f87e34085b2c"],
  "harbour-crew-tee": ["men", 1, "1521572163474-6864f9cf17ab"],
  "selvedge-straight-jeans": ["men", 2, "1542272604-787c3835535d"],
  "ridge-field-jacket": ["men", 3, "1551028719-00167b16eac5"],
  "merino-rib-pullover": ["men", 4, "1612423284934-2850a4ea6b0f"],
  "tailored-chino": ["men", 5, "1473966968600-fa801b869a1a"],
  "camp-collar-linen-shirt": ["men", 6, "1602810318383-e386cc2a3ccf"],
  "studio-zip-hoodie": ["men", 7, "1556821840-3a63f95609a7"],
  "unstructured-wool-blazer": ["men", 8, "1507679799987-c73779587ccf"],
  "everyday-polo": ["men", 9, "1586790170083-2f9ceadc732d"],
  "coastal-trench-coat": ["women", 0, "1539533018447-63fcce2678e3"],
  "silk-bias-midi-dress": ["women", 1, "1572804013309-59a88b7e92f1"],
  "wide-leg-trouser": ["women", 2, "1506629082955-511b1aa562c8"],
  "ribbed-boatneck-knit": ["women", 3, "1576566588028-4147f3842f27"],
  "garden-wrap-dress": ["women", 4, "1496747611176-843222e1e57c"],
  "cropped-denim-jacket": ["women", 5, "1543076447-215ad9ba6923"],
  "pleated-satin-skirt": ["women", 6, "1583496661160-fb5886a0aaaa"],
  "essential-jersey-tank": ["women", 7, "1503342217505-b0a15ec3261c"],
  "poplin-tunic": ["women", 8, "1483985988355-763728e1935b"],
  "city-tailored-jacket": ["women", 9, "1483985988355-763728e1935b"],
  "playground-cotton-tee": ["kids", 0, "1503919005314-30d93d07d823"],
  "little-explorer-overalls": ["kids", 1, "1519238263530-99bdd11df2ea"],
  "seaside-sundress": ["kids", 2, "1471286174890-9c112ffca5b4"],
  "trail-sweatshirt": ["kids", 3, "1519457431-44ccd64a579b"],
  "pebble-joggers": ["kids", 4, "1503454537195-1dcabb73ffb9"],
  "cloud-pyjama-set": ["kids", 5, "1519689680058-324335c77eba"],
  "picnic-check-shirt": ["kids", 6, "1514090458221-65bb69cf63e6"],
  "weekend-shorts": ["kids", 7, "1519340241574-2cec6aef0c01"],
  "meadow-party-dress": ["kids", 8, "1518831959646-742c3a14ebf7"],
  "scout-raincoat": ["kids", 9, "1503919005314-30d93d07d823"],
  "market-canvas-tote": ["accessories", 0, "1553062407-98eeb64c6a62"],
  "saddle-leather-bag": ["accessories", 1, "1548036328-c9fa89d128fa"],
  "classic-aviators": ["accessories", 2, "1511499767150-a48a237f0083"],
  "cashmere-scarf": ["accessories", 3, "1520903920243-00d872a2d1c9"],
  "weekend-cap": ["accessories", 4, "1588850561407-ed78c282e89b"],
  "ribbed-beanie": ["accessories", 5, "1576871337622-98d48d1cf531"],
  "transit-backpack": ["accessories", 6, "1553062407-98eeb64c6a62"],
  "mini-crossbody": ["accessories", 7, "1584917865442-de89df76afd3"],
  "acetate-sunglasses": ["accessories", 8, "1572635196237-14b3f281503f"],
  "everyday-watch": ["accessories", 9, "1523275335684-37898b6baf30"],
};

export function seedPhoto(slug: string, url?: string) {
  const entry = Object.hasOwn(photos, slug) ? photos[slug] : undefined;
  if (!entry) return;
  const [sheet, index, id] = entry;
  if (
    url !==
    `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=85`
  )
    return;
  return { sheet: `/catalog/${sheet}.png`, index };
}
