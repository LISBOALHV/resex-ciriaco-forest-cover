// =====================================================================
// Resex do Ciriaco vs. Cidelandia (MA, Brazil): forest cover 1985-2025
// MapBiomas Collection 11 (30 m) - annual area per class
//
// Lisboa, L. H. V.; Pereira, K. S. (2026). Revista DCS, 23(100).
// DOI: 10.54899/dcs.v23i100.250
//
// EN: Paste into the Google Earth Engine Code Editor and click Run.
//     Exports two CSV tables (reserve and municipality) to Google Drive.
// PT: Cole no Code Editor do Google Earth Engine e clique em Run.
//     Exporta duas tabelas CSV (reserva e municipio) para o Google Drive.
// =====================================================================

// ---------------------------------------------------------------------
// 1. SETTINGS / CONFIGURACOES
// ---------------------------------------------------------------------
// MapBiomas asset. Check the current path at https://brasil.mapbiomas.org
// (Collection 11 was used in the article; Collection 10 path shown below
// as a working fallback).
// Asset do MapBiomas. Confira o caminho atual no site do MapBiomas.
var MAPBIOMAS_ASSET =
  'projects/mapbiomas-public/assets/brazil/lulc/collection10/mapbiomas_brazil_collection10_coverage_v2';
var FIRST_YEAR = 1985;
var LAST_YEAR = 2024;   // use 2025 with Collection 11 / use 2025 com a Colecao 11
var DRIVE_FOLDER = 'GEE_Ciriaco';

// Reserve boundary. The article used the official ICMBio polygon
// (SIRGAS 2000). Upload it as an asset and set RESEX_ASSET; otherwise the
// script falls back to the WDPA polygon available in Earth Engine.
// Limite da reserva: o artigo usou o poligono oficial do ICMBio.
// Suba como asset e preencha RESEX_ASSET; senao o script usa o WDPA.
var RESEX_ASSET = '';  // e.g. 'users/your_user/resex_ciriaco_icmbio'

var resex = RESEX_ASSET !== ''
  ? ee.FeatureCollection(RESEX_ASSET)
  : ee.FeatureCollection('WCMC/WDPA/current/polygons')
      .filter(ee.Filter.stringContains('NAME', 'Ciriaco'));

// Municipality of Cidelandia (FAO GAUL level 2). For publication-grade
// results use the IBGE municipal mesh uploaded as an asset.
// Municipio de Cidelandia (GAUL). Para publicacao, prefira a malha do IBGE.
var municipality = ee.FeatureCollection('FAO/GAUL/2015/level2')
  .filter(ee.Filter.eq('ADM0_NAME', 'Brazil'))
  .filter(ee.Filter.inList('ADM2_NAME', ['Cidelandia', 'Cidelândia']));

print('Reserve features (expect >= 1):', resex.size());
print('Municipality features (expect 1):', municipality.size());

// ---------------------------------------------------------------------
// 2. CLASS GROUPS / GRUPOS DE CLASSES (MapBiomas legend)
// ---------------------------------------------------------------------
// 3 = forest formation, 4 = savanna formation, 5 = mangrove,
// 6 = floodable forest, 15 = pasture, 9 = forest plantation,
// 39/41 = soy / other temporary crops, 24 = urban, 33 = water
var mb = ee.Image(MAPBIOMAS_ASSET);
var FOREST_CLASSES = [3, 4, 5, 6];
var PASTURE_CLASSES = [15];

function areaHa(mask, region) {
  return ee.Number(
    ee.Image.pixelArea().divide(10000).updateMask(mask)
      .reduceRegion({
        reducer: ee.Reducer.sum(),
        geometry: region,
        scale: 30,
        maxPixels: 1e13
      }).get('area')
  );
}

function statsFor(region, name) {
  var regionArea = ee.Number(region.area(1)).divide(10000);
  var years = ee.List.sequence(FIRST_YEAR, LAST_YEAR);
  return ee.FeatureCollection(years.map(function (y) {
    y = ee.Number(y).int();
    var band = mb.select(ee.String('classification_').cat(y.format()));
    var forest = band.remap(FOREST_CLASSES, ee.List.repeat(1, FOREST_CLASSES.length), 0).eq(1);
    var pasture = band.remap(PASTURE_CLASSES, [1], 0).eq(1);
    var forestHa = areaHa(forest, region);
    var pastureHa = areaHa(pasture, region);
    return ee.Feature(null, {
      unit: name,
      year: y,
      forest_ha: forestHa,
      forest_pct: forestHa.divide(regionArea).multiply(100),
      pasture_ha: pastureHa,
      pasture_pct: pastureHa.divide(regionArea).multiply(100),
      unit_area_ha: regionArea
    });
  }));
}

var resexGeom = resex.geometry();
var munGeom = municipality.geometry();

var tableResex = statsFor(resexGeom, 'Resex do Ciriaco');
var tableMun = statsFor(munGeom, 'Cidelandia');

print('Reserve (first rows):', tableResex.limit(5));
print('Municipality (first rows):', tableMun.limit(5));

// ---------------------------------------------------------------------
// 3. CHART / GRAFICO
// ---------------------------------------------------------------------
var chart = ui.Chart.feature.groups({
  features: tableResex.merge(tableMun),
  xProperty: 'year',
  yProperty: 'forest_pct',
  seriesProperty: 'unit'
}).setOptions({
  title: 'Forest cover (%) / Cobertura florestal (%)',
  hAxis: {title: 'Year / Ano', format: '####'},
  vAxis: {title: '%', viewWindow: {min: 0, max: 100}},
  lineWidth: 2, pointSize: 3
});
print(chart);

// ---------------------------------------------------------------------
// 4. MAP / MAPA
// ---------------------------------------------------------------------
Map.centerObject(resexGeom, 11);
Map.setOptions('SATELLITE');
var lastBand = mb.select('classification_' + LAST_YEAR);
var forestLast = lastBand.remap(FOREST_CLASSES, ee.List.repeat(1, FOREST_CLASSES.length), 0).selfMask();
Map.addLayer(forestLast.clip(munGeom), {palette: ['1f8d49']}, 'Forest ' + LAST_YEAR);
var outline = ee.Image().byte()
  .paint({featureCollection: resex, color: 1, width: 2})
  .paint({featureCollection: municipality, color: 2, width: 1});
Map.addLayer(outline, {min: 1, max: 2, palette: ['ffff00', 'ffffff']}, 'Boundaries / Limites');

// ---------------------------------------------------------------------
// 5. EXPORTS (Tasks tab > Run) / EXPORTACOES (aba Tasks > Run)
// ---------------------------------------------------------------------
Export.table.toDrive({
  collection: tableResex,
  description: 'ciriaco_forest_cover_reserve',
  folder: DRIVE_FOLDER,
  fileFormat: 'CSV'
});
Export.table.toDrive({
  collection: tableMun,
  description: 'ciriaco_forest_cover_cidelandia',
  folder: DRIVE_FOLDER,
  fileFormat: 'CSV'
});
