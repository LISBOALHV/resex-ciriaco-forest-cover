// =====================================================================
// Resex do Ciriaco (MA, Brazil): dry-season NDVI, 2016 vs. 2026
// Sentinel-2 MSI Level-2A, SCL cloud mask, per-pixel median
// Reserve interior vs. 3 km outer ring
//
// Lisboa, L. H. V.; Pereira, K. S. (2026). Revista DCS, 23(100).
// DOI: 10.54899/dcs.v23i100.250
//
// EN: The article processed the scenes in the Copernicus Data Space
//     Ecosystem. This script reproduces the same workflow in Google Earth
//     Engine, so numbers may differ slightly from the published tables.
// PT: O artigo processou as cenas no Copernicus Data Space Ecosystem.
//     Este script reproduz o mesmo fluxo no Google Earth Engine; os
//     numeros podem diferir um pouco das tabelas publicadas.
// =====================================================================

// ---------------------------------------------------------------------
// 1. SETTINGS / CONFIGURACOES
// ---------------------------------------------------------------------
var YEAR_A = 2016;
var YEAR_B = 2026;
var SEASON_START = '-07-01';   // 1 July / 1 de julho
var SEASON_END = '-09-30';     // 30 September / 30 de setembro
var MAX_CLOUD = 60;            // scene cloud cover (%) / nuvens na cena (%)
var RING_M = 3000;             // outer ring width (m) / largura do anel (m)
var CHANGE_T = 0.15;           // loss/gain threshold / limiar de perda/ganho
var DRIVE_FOLDER = 'GEE_Ciriaco';
var RESEX_ASSET = '';          // official ICMBio polygon as asset (recommended)

var resex = RESEX_ASSET !== ''
  ? ee.FeatureCollection(RESEX_ASSET)
  : ee.FeatureCollection('WCMC/WDPA/current/polygons')
      .filter(ee.Filter.stringContains('NAME', 'Ciriaco'));

var interior = resex.geometry();
var ring = interior.buffer(RING_M).difference(interior, 1);

// ---------------------------------------------------------------------
// 2. SENTINEL-2 L2A + SCL MASK / MASCARA SCL
// ---------------------------------------------------------------------
// SCL classes kept: 4 vegetation, 5 bare soil, 6 water, 7 unclassified.
// Removed: 1 saturated, 3 cloud shadow, 8/9 cloud, 10 cirrus, 11 snow.
function maskSCL(img) {
  var scl = img.select('SCL');
  var ok = scl.eq(4).or(scl.eq(5)).or(scl.eq(6)).or(scl.eq(7));
  return img.updateMask(ok);
}

function addNDVI(img) {
  return img.addBands(img.normalizedDifference(['B8', 'B4']).rename('NDVI'));
}

function dryNDVI(year) {
  var col = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
    .filterBounds(interior.buffer(RING_M))
    .filterDate(year + SEASON_START, year + SEASON_END)
    .filter(ee.Filter.lte('CLOUDY_PIXEL_PERCENTAGE', MAX_CLOUD))
    .map(maskSCL)
    .map(addNDVI)
    .select('NDVI');
  print('Scenes ' + year + ' / Cenas ' + year + ':', col.size());
  var valid = col.count().rename('n_valid');
  return col.median().addBands(valid);
}

// Note: Sentinel-2 L2A in Earth Engine starts in 2017 for most of Brazil.
// For 2016 the script falls back to L1C (top of atmosphere) if needed.
// Nota: o L2A no GEE comeca em 2017 em boa parte do Brasil; para 2016
// o script usa o L1C (topo da atmosfera) se faltar L2A.
function dryNDVI_L1C(year) {
  var col = ee.ImageCollection('COPERNICUS/S2_HARMONIZED')
    .filterBounds(interior.buffer(RING_M))
    .filterDate(year + SEASON_START, year + SEASON_END)
    .filter(ee.Filter.lte('CLOUDY_PIXEL_PERCENTAGE', MAX_CLOUD))
    .map(function (img) {
      var qa = img.select('QA60');
      var ok = qa.bitwiseAnd(1 << 10).eq(0).and(qa.bitwiseAnd(1 << 11).eq(0));
      return img.updateMask(ok);
    })
    .map(addNDVI)
    .select('NDVI');
  print('Scenes L1C ' + year + ':', col.size());
  return col.median().addBands(col.count().rename('n_valid'));
}

var ndviA = YEAR_A < 2017 ? dryNDVI_L1C(YEAR_A) : dryNDVI(YEAR_A);
var ndviB = dryNDVI(YEAR_B);

// ---------------------------------------------------------------------
// 3. VIGOR CLASSES / CLASSES DE VIGOR
// ---------------------------------------------------------------------
// 1: < 0.20  bare soil, water, built-up / solo exposto, agua, edificado
// 2: 0.20-0.45 pasture, crops, sparse / pastagem, cultivos, vegetacao rala
// 3: 0.45-0.65 secondary veg., open babassu / vegetacao secundaria, babacu
// 4: >= 0.65 closed canopy / dossel fechado
function vigor(ndvi) {
  return ee.Image(1)
    .where(ndvi.gte(0.20), 2)
    .where(ndvi.gte(0.45), 3)
    .where(ndvi.gte(0.65), 4)
    .updateMask(ndvi.mask())
    .rename('vigor');
}

var diff = ndviB.select('NDVI').subtract(ndviA.select('NDVI')).rename('dNDVI');
// -1 loss / perda, 0 stable / estavel, 1 gain / ganho
var change = ee.Image(0)
  .where(diff.lte(-CHANGE_T), -1)
  .where(diff.gte(CHANGE_T), 1)
  .updateMask(diff.mask())
  .rename('change');

// ---------------------------------------------------------------------
// 4. STATISTICS / ESTATISTICAS
// ---------------------------------------------------------------------
function summary(ndviImg, region, label, year) {
  var n = ndviImg.select('NDVI');
  var st = n.reduceRegion({
    reducer: ee.Reducer.mean().combine(ee.Reducer.median(), '', true),
    geometry: region, scale: 10, maxPixels: 1e13
  });
  var v = vigor(n);
  var areas = ee.Image.pixelArea().divide(10000).addBands(v)
    .reduceRegion({
      reducer: ee.Reducer.sum().group({groupField: 1, groupName: 'class'}),
      geometry: region, scale: 10, maxPixels: 1e13
    });
  return ee.Feature(null, {
    zone: label, year: year,
    ndvi_mean: st.get('NDVI_mean'),
    ndvi_median: st.get('NDVI_median'),
    vigor_area_ha: areas.get('groups')
  });
}

function changeAreas(region, label) {
  var a = ee.Image.pixelArea().divide(10000).addBands(change)
    .reduceRegion({
      reducer: ee.Reducer.sum().group({groupField: 1, groupName: 'change'}),
      geometry: region, scale: 10, maxPixels: 1e13
    });
  return ee.Feature(null, {zone: label, change_area_ha: a.get('groups')});
}

var table = ee.FeatureCollection([
  summary(ndviA, interior, 'interior', YEAR_A),
  summary(ndviB, interior, 'interior', YEAR_B),
  summary(ndviA, ring, 'ring_3km', YEAR_A),
  summary(ndviB, ring, 'ring_3km', YEAR_B)
]);
var changeTable = ee.FeatureCollection([
  changeAreas(interior, 'interior'),
  changeAreas(ring, 'ring_3km')
]);
print('NDVI summary / Resumo NDVI:', table);
print('NDVI change / Mudanca NDVI:', changeTable);

// ---------------------------------------------------------------------
// 5. MAP / MAPA
// ---------------------------------------------------------------------
var ndviVis = {min: 0, max: 0.9,
  palette: ['a50026', 'f46d43', 'fee08b', 'a6d96a', '1a9850', '004529']};
Map.centerObject(interior, 12);
Map.setOptions('SATELLITE');
Map.addLayer(ndviA.select('NDVI').clip(interior.buffer(RING_M)), ndviVis, 'NDVI ' + YEAR_A, false);
Map.addLayer(ndviB.select('NDVI').clip(interior.buffer(RING_M)), ndviVis, 'NDVI ' + YEAR_B);
Map.addLayer(change.clip(interior.buffer(RING_M)),
  {min: -1, max: 1, palette: ['d7191c', 'f7f7f7', '1a9641']}, 'Change / Mudanca', false);
Map.addLayer(ee.Image().byte().paint(ee.FeatureCollection([ee.Feature(interior)]), 1, 2),
  {palette: ['ffff00']}, 'Resex');
Map.addLayer(ee.Image().byte().paint(ee.FeatureCollection([ee.Feature(ring)]), 1, 1),
  {palette: ['ffffff']}, 'Ring 3 km / Anel 3 km');

// ---------------------------------------------------------------------
// 6. EXPORTS / EXPORTACOES
// ---------------------------------------------------------------------
var region = interior.buffer(RING_M).bounds();
Export.image.toDrive({image: ndviA.select('NDVI').toFloat(), description: 'ciriaco_ndvi_' + YEAR_A,
  folder: DRIVE_FOLDER, region: region, scale: 10, crs: 'EPSG:31983', maxPixels: 1e13});
Export.image.toDrive({image: ndviB.select('NDVI').toFloat(), description: 'ciriaco_ndvi_' + YEAR_B,
  folder: DRIVE_FOLDER, region: region, scale: 10, crs: 'EPSG:31983', maxPixels: 1e13});
Export.image.toDrive({image: change.toByte(), description: 'ciriaco_ndvi_change_' + YEAR_A + '_' + YEAR_B,
  folder: DRIVE_FOLDER, region: region, scale: 10, crs: 'EPSG:31983', maxPixels: 1e13});
Export.table.toDrive({collection: table, description: 'ciriaco_ndvi_summary',
  folder: DRIVE_FOLDER, fileFormat: 'CSV'});
Export.table.toDrive({collection: changeTable, description: 'ciriaco_ndvi_change_area',
  folder: DRIVE_FOLDER, fileFormat: 'CSV'});
