import ko from './ko';
import en from './en';
import waray from './waray';
export type SiteLanguage = 'ko' | 'en' | 'waray';
const dictionaries: Record<SiteLanguage,Record<string,string>> = {ko,en,waray};
export function t(language:SiteLanguage,key:string,fallback?:string):string {
 return dictionaries[language][key] ?? fallback ?? key;
}
export function translatePair(language:SiteLanguage,korean:string,english:string):string {
 return t(language,english,language==='ko'?korean:english);
}
export function hasTranslation(language:SiteLanguage,key:string):boolean {
 return Object.prototype.hasOwnProperty.call(dictionaries[language],key);
}
export {ko,en,waray};

const menuEnglish:Record<string,string>={
 emergency:'Emergency contacts',home:'Home',weather:'Weather',notices:'Notices',
 details:'Mission details',apply:'Application',flight:'Flight information',about:'About Tacloban',
 schedule:'Schedule',packing:'Packing list',language:'Learn languages',qa:'Q&A',
 gallery:'Mission gallery',music:'CCM playlist',admin:'Admin'
};
export function menuLabel(language:SiteLanguage,id:string,korean:string):string {
 return translatePair(language,korean,menuEnglish[id]??korean);
}
