# A forest island in the Arc of Deforestation: Resex do Ciriaco (MA, Brazil), 1985-2025

[![DOI](https://img.shields.io/badge/DOI-10.54899%2Fdcs.v23i100.250-blue)](https://doi.org/10.54899/dcs.v23i100.250)
![Google Earth Engine](https://img.shields.io/badge/Google%20Earth%20Engine-JavaScript-green)
![Python](https://img.shields.io/badge/Python-3.10%2B-yellow)

**English** | [Português](#português)

Code and data for the article:

> LISBOA, L. H. V.; PEREIRA, K. S. Uma ilha de floresta no arco do desmatamento: quarenta anos de cobertura vegetal na Reserva Extrativista do Ciriaco e no município de Cidelândia (MA), 1985-2025. **Revista DCS**, v. 23, n. 100, 2026. DOI: [10.54899/dcs.v23i100.250](https://doi.org/10.54899/dcs.v23i100.250)

![Forest cover chart](figures/forest_cover_reserve_vs_municipality.png)

## Summary

Forty years of satellite data show that the Ciriaco Extractive Reserve kept most of its forest while the municipality around it lost most of its native vegetation:

| Year | Reserve forest (%) | Cidelândia forest (%) |
|---|---|---|
| 1985 | 86.0 | 66.9 |
| 2015 | 80.0 | 33.0 |
| 2025 | 76.0 | 27.5 |

Dry-season NDVI (Sentinel-2) stayed stable inside the reserve (median 0.78 in 2016 and 2026) and fell in the 3 km ring around it (median 0.59 to 0.50).

## Repository structure

```
gee/
  01_mapbiomas_forest_cover.js     Forest and pasture area per year (MapBiomas), reserve vs. municipality
  02_sentinel2_ndvi_2016_2026.js   Dry-season NDVI, vigor classes and 2016-2026 change, interior vs. 3 km ring
python/
  plot_forest_cover.py             Comparison chart from the CSV tables
data/
  table1_forest_cover.csv          Published forest cover values (Table 1)
  table2_ndvi_dry_season.csv       Published NDVI statistics (Table 2)
  table3_ndvi_change.csv           Published NDVI change areas (Table 3)
figures/
  forest_cover_reserve_vs_municipality.png
```

## Methods in short

| Step | Data | Details |
|---|---|---|
| Boundary | ICMBio official polygon (SIRGAS 2000, UTM 23S) | 8,098.03 ha (CNUC) |
| Land cover | MapBiomas Collection 11, 1985-2025, 30 m | Forest classes 3, 4, 5, 6 |
| Vegetation vigor | Sentinel-2 MSI L2A, 1 Jul to 30 Sep, cloud ≤ 60% | NDVI = (B08 − B04) / (B08 + B04), SCL mask, per-pixel median |
| Zones | Reserve interior and 3 km outer ring | Ring area 15,528 ha |
| Vigor classes | NDVI < 0.20, 0.20-0.45, 0.45-0.65, ≥ 0.65 | Bare soil/water, pasture/crops, secondary/babassu, closed canopy |
| Change | 2016 vs. 2026 | Loss ≤ −0.15, gain ≥ +0.15 |

## How to run

1. Open the [Google Earth Engine Code Editor](https://code.earthengine.google.com/).
2. Paste a script from `gee/` and click **Run**.
3. For results matching the article, upload the official ICMBio boundary as an asset and set `RESEX_ASSET` at the top of each script. Without it, the scripts use the WDPA polygon.
4. Check the MapBiomas asset path (`MAPBIOMAS_ASSET`). The article used Collection 11.
5. Start the exports in the **Tasks** tab. Files go to the `GEE_Ciriaco` folder in Google Drive.
6. To redraw the chart: `pip install pandas matplotlib` and `python python/plot_forest_cover.py`.

**Note:** the article processed Sentinel-2 in the Copernicus Data Space Ecosystem. The Earth Engine script reproduces the same workflow, so results may differ slightly from the published tables. The values in `data/` are the published ones.

## Limitations

- At 30 m, MapBiomas cannot reliably separate dense babassu stands from mature forest.
- The 2016 composite has fewer valid observations per pixel than the 2026 composite.
- This is a descriptive comparison, not a causal estimate of the reserve's effect.

## How to cite

Please cite the article (see `CITATION.cff` or the reference above).

## License

Code: MIT. Data tables and figures: CC BY 4.0. MapBiomas, Sentinel-2 and ICMBio data keep their own licenses.

## Contact

Luiz Henrique Vieira Lisboa, Federal Institute of Maranhão (IFMA), Açailândia Campus
ORCID: [0009-0004-1861-7989](https://orcid.org/0009-0004-1861-7989) · luiz.l@acad.ifma.edu.br

---

## Português

Código e dados do artigo:

> LISBOA, L. H. V.; PEREIRA, K. S. Uma ilha de floresta no arco do desmatamento: quarenta anos de cobertura vegetal na Reserva Extrativista do Ciriaco e no município de Cidelândia (MA), 1985-2025. **Revista DCS**, v. 23, n. 100, 2026. DOI: [10.54899/dcs.v23i100.250](https://doi.org/10.54899/dcs.v23i100.250)

### Resumo

Quarenta anos de dados de satélite mostram que a Reserva Extrativista do Ciriaco manteve a maior parte da floresta, enquanto o município ao redor perdeu a maior parte da vegetação nativa:

| Ano | Floresta na Resex (%) | Floresta em Cidelândia (%) |
|---|---|---|
| 1985 | 86,0 | 66,9 |
| 2015 | 80,0 | 33,0 |
| 2025 | 76,0 | 27,5 |

O NDVI da estação seca (Sentinel-2) ficou estável dentro da reserva (mediana 0,78 em 2016 e em 2026) e caiu no anel de 3 km ao redor (mediana de 0,59 para 0,50).

### Estrutura

- `gee/01_mapbiomas_forest_cover.js`: área de floresta e pastagem por ano (MapBiomas), reserva e município.
- `gee/02_sentinel2_ndvi_2016_2026.js`: NDVI da seca, classes de vigor e mudança 2016-2026, interior e anel de 3 km.
- `python/plot_forest_cover.py`: gráfico comparativo a partir das tabelas.
- `data/`: valores publicados no artigo (Tabelas 1, 2 e 3).

### Como usar

1. Abra o [Code Editor do Google Earth Engine](https://code.earthengine.google.com/).
2. Cole um script da pasta `gee/` e clique em **Run**.
3. Para reproduzir o artigo, suba o limite oficial do ICMBio como asset e preencha `RESEX_ASSET` no início de cada script. Sem isso, os scripts usam o polígono do WDPA.
4. Confira o caminho do asset do MapBiomas (`MAPBIOMAS_ASSET`). O artigo usou a Coleção 11.
5. Rode as exportações na aba **Tasks**. Os arquivos vão para a pasta `GEE_Ciriaco` do Google Drive.
6. Para refazer o gráfico: `pip install pandas matplotlib` e `python python/plot_forest_cover.py`.

**Observação:** no artigo, o Sentinel-2 foi processado no Copernicus Data Space Ecosystem. O script do Earth Engine reproduz o mesmo fluxo, então os resultados podem variar um pouco em relação às tabelas publicadas. Os valores em `data/` são os publicados.

### Limitações

- Com pixel de 30 m, o MapBiomas não separa bem babaçual denso de floresta madura.
- A composição de 2016 tem menos observações válidas por pixel que a de 2026.
- A comparação é descritiva e não estima o efeito causal da reserva.

### Como citar

Cite o artigo (veja `CITATION.cff` ou a referência acima).

### Licença

Código: MIT. Tabelas e figuras: CC BY 4.0. Os dados do MapBiomas, Sentinel-2 e ICMBio mantêm suas próprias licenças.
