import type { Language } from './translations'

const categories: Record<string, [fr: string, ar: string]> = {
  '': ['Tous', 'الكل'],
  spices: ['Épices et plantes', 'التوابل والأعشاب'],
  fashion: ['Mode et vêtements', 'الأزياء والملابس'],
  food: ['Alimentation et épicerie', 'الأغذية والبقالة'],
  crafts: ['Art et artisanat', 'الفنون والحرف اليدوية'],
  electronics: ['Électronique', 'الإلكترونيات'],
  home: ['Maison et quotidien', 'المنزل والمعيشة'],
  beauty: ['Beauté et santé', 'الجمال والصحة'],
  agriculture: ['Agriculture', 'الزراعة'],
}
export function categoryLabel(category: {slug?: string | null; name_sw?: string | null; name_en?: string | null} | null | undefined, lang: Language) {
  if (!category) return ''
  if (lang === 'sw') return category.name_sw || category.name_en || ''
  if (lang === 'en') return category.name_en || category.name_sw || ''
  const names = categories[category.slug ?? '']
  return names?.[lang === 'fr' ? 0 : 1] || category.name_en || category.name_sw || ''
}

const zones:Record<string,[fr:string,ar:string]> = {
  stone_town: ['Stone Town', 'المدينة الحجرية'],
  north_zanzibar: ['Nord d’Unguja', 'شمال أونغوجا'],
  south_zanzibar: ['Sud d’Unguja', 'جنوب أونغوجا'],
  east_zanzibar: ['Est d’Unguja', 'شرق أونغوجا'],
  west_zanzibar: ['Ouest d’Unguja', 'غرب أونغوجا'],
  pemba_island: ['Île de Pemba', 'جزيرة بيمبا'],
}
export function zoneLabel(zone:{zone?:string|null;name_sw?:string|null;name_en?:string|null}|null|undefined,lang:Language) {
  if (!zone) return ''
  if(lang==='sw') return zone.name_sw || zone.name_en || ''
  if(lang==='en') return zone.name_en || zone.name_sw || ''
  return zones[zone.zone??'']?.[lang==='fr'?0:1] || zone.name_en || zone.name_sw || ''
}
