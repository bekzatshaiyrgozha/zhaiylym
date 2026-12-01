// Hectares of pasture needed per animal for one grazing season.
// Source: Order of the Minister of Agriculture of Kazakhstan No. 3-3/332 (14 April 2015),
// as amended by Order No. 394 (9 December 2024): https://zakon.uchet.kz/rus/docs/V2400035462
// Each pair is [restored land, degraded land]. Only a few rows are included in this prototype.
export const SOURCE_URL = 'https://zakon.uchet.kz/rus/docs/V2400035462'

// Almaty Region, mountains: the three rows that fit the Assy plateau.
export const NORMS = [
  { id: 'meadow', name: { en: 'Alpine meadow: lady’s mantle, kobresia', kk: 'Биік тау шалғыны: теңгежапырақ, кобрезия', ru: 'Высокогорный луг: манжетка, кобрезия' }, season: [140, 160], cattle: [4.0, 6.0], sheep: [0.8, 1.2], horses: [4.8, 7.2], camels: [5.6, 8.4] },
  { id: 'steppe', name: { en: 'Mountain steppe: meadow grass, fescue, herbs', kk: 'Тау даласы: қоңырбас, бетеге, әртүрлі шөп', ru: 'Горная степь: мятлик, типчак, разнотравье' }, season: [140, 160], cattle: [6.5, 9.5], sheep: [1.3, 1.9], horses: [7.8, 11.4], camels: [9.1, 12.6] },
  { id: 'shrub', name: { en: 'Dry slopes: wormwood, grasses, shrubs', kk: 'Құрғақ баурай: жусан, астық тұқымдас, бұта', ru: 'Сухие склоны: полынь, злаки, кустарники' }, season: [140, 160], cattle: [10.0, 14.5], sheep: [2.0, 2.9], horses: [12.0, 17.4], camels: [14.0, 20.3] },
]

// Rows for the plains, kept for regions that join later.
export const PLAINS_NORMS = [
  { id: 'abay', name: { en: 'Abay: dry steppe', kk: 'Абай: құрғақ дала', ru: 'Абай: сухая степь' }, season: [210, 230], cattle: [7.5, 11.0], sheep: [1.5, 2.2], horses: [9.0, 13.2], camels: [10.5, 15.4] },
  { id: 'akmola', name: { en: 'Akmola: moderately dry steppe', kk: 'Ақмола: орташа құрғақ дала', ru: 'Акмола: умеренно сухая степь' }, season: [170, 180], cattle: [8.5, 13.0], sheep: [1.7, 2.6], horses: [10.2, 15.6], camels: [11.9, 18.2] },
  { id: 'aktobe', name: { en: 'Aktobe: dry steppe', kk: 'Ақтөбе: құрғақ дала', ru: 'Актобе: сухая степь' }, season: [200, 210], cattle: [9.5, 14.5], sheep: [1.9, 2.9], horses: [11.4, 17.4], camels: [13.3, 20.3] },
  { id: 'almaty', name: { en: 'Almaty: semi-desert', kk: 'Алматы: шөлейт', ru: 'Алматы: полупустыня' }, season: [210, 230], cattle: [16.0, 25.0], sheep: [3.2, 5.0], horses: [19.2, 30.0], camels: [22.4, 35.0] },
]

export const ANIMALS = ['sheep', 'cattle', 'horses', 'camels']
