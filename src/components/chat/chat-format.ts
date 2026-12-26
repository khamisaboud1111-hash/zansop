import type { Language } from '@/i18n/translations'
const locale:Record<Language,string>={sw:'sw-TZ',en:'en-TZ',ar:'ar',fr:'fr'}
function format(iso:string,lang:Language,options:Intl.DateTimeFormatOptions){
  const date=new Date(iso)
  if(!Number.isFinite(date.getTime()))return ''
  return new Intl.DateTimeFormat(locale[lang],options).format(date)
}
export function messageTime(iso:string,lang:Language){return format(iso,lang,{hour:'numeric',minute:'2-digit'})}
export function messageDay(iso:string,lang:Language){return format(iso,lang,{weekday:'short',day:'numeric',month:'short',year:'numeric'})}
export function inboxTime(iso:string,lang:Language,now=new Date()){
  const date=new Date(iso)
  if(!Number.isFinite(date.getTime()))return ''
  if(date.toDateString()===now.toDateString())return messageTime(iso,lang)
  const yesterday=new Date(now);yesterday.setDate(yesterday.getDate()-1)
  if(date.toDateString()===yesterday.toDateString())return lang==='sw'?'Jana':lang==='ar'?'أمس':lang==='fr'?'Hier':'Yesterday'
  return format(iso,lang,{day:'numeric',month:'short',...(date.getFullYear()===now.getFullYear()?{}:{year:'numeric'})})
}
