---
title: Pixel values
status: review
---
# Pixel values

The **Pixel Values** recipe plots every band of the clicked pixel from a multi-band Cloud Optimized GeoTIFF, such as a spectral signature, with the band number or wavelength along the x-axis.

![Pixel Values selected with no COG warning](../assets/screenshots/chart-pixel-values-empty.png)

## When to use

- Multi-band or hyperspectral imagery (Sentinel-2, Landsat, EnMAP, PRISMA).
- Letting users click a pixel and see its full spectral profile.

## Configure

1. Add at least one COG to the layer's **Datasets** tab. The recipe is unavailable until one is present.
2. Choose **Pixel Values** on the recipe page and select **Next**.
3. Band labels come from the COG's band names (see below), then STAC band labels, else `Band 1, Band 2, …`.
4. Optionally add [expressions](expressions.md) using `[value]` and `[band]`, or a preset such as **DN → reflectance**, and switch off the original series.

## Band names

Band names set on a COG data item (`bandNames`) take precedence over STAC labels, and are used by the chart, its expressions and its preview in the same way as the Explorer.

## Notes

- Value [filters](filters.md) can drop values but not group them.
- Performance guards limit metadata reads on very large hyperspectral COGs.
- BSQ-interleaved COGs are read band by band; BIP COGs stream all bands together.

## Related

- [COG data sources](../data-sources/cog.md)
- [Expressions](expressions.md)
