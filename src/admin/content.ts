export type ScheduleItem={id:string;day:number;date:string;startTime:string;endTime:string;time?:string;title:string;location:string;description:string};
export type ContentBlock={id:string;category:string;title:string;body:string;image:string;order:number};
export type PackingItem={id:string;name:string;category:string};
export type LanguageWord={id:string;language:'en'|'waray';word:string;meaning:string;partOfSpeech:string;pronunciation:string;example:string;category:string};
export type QAItem={id:string;question:string;answer:string;published:boolean};
export type NoticeItem={id:string;title:string;body:string;important:boolean;published:boolean;createdAt:string};
export type Flight={id:string;direction:'outbound'|'return';airline:string;flightNo:string;from:string;to:string;depart:string;arrive:string;hasStopover:boolean;stopover:string;stopoverFlightNo:string;stopoverAirline?:string;stopoverArrive:string;stopoverDepart:string;note:string;fromGate?:string;toGate?:string;stopoverGate?:string;fromLat?:string;fromLon?:string;toLat?:string;toLon?:string;stopoverLat?:string;stopoverLon?:string;fromMapLabel?:string;toMapLabel?:string;stopoverMapLabel?:string};
export type Song={id:string;title:string;composer:string;lyricist:string;artist:string;cover:string;audio:string;lyrics:string;description:string};
export type ApplicationInfo={title:string;period:string;location:string;fee:string;audience:string;body:string;requirements:string;notices:string;formUrl:string};
export type SiteContent={schedule:ScheduleItem[];about:ContentBlock[];packing:PackingItem[];words:LanguageWord[];qa:QAItem[];flights:Flight[];songs:Song[];notices:NoticeItem[];application:ApplicationInfo};
const id=()=>crypto.randomUUID();
export const defaultContent:SiteContent={
 schedule:[],notices:[],about:[{id:id(),category:'소개',title:'타클로반 소개',body:'필리핀 레이테섬의 도시 타클로반을 소개합니다.',image:'',order:0},{id:id(),category:'기후',title:'열대 기후',body:'우기와 건기가 있으며 연중 기온과 습도가 높은 편입니다.',image:'',order:1},{id:id(),category:'언어와 문화',title:'언어와 문화',body:'와라이어, 필리핀어, 영어가 사용됩니다.',image:'',order:2},{id:id(),category:'교회',title:'현지 교회',body:'현지 공동체와 교회를 존중하며 섬깁니다.',image:'',order:3}],
 packing:['여권 및 항공 서류','개인 의류와 여벌 옷','세면도구','휴대폰 및 충전기','보조배터리','개인 상비약','성경책과 필기구','선교 활동 준비물'].map(name=>({id:id(),name,category:'개인 준비물'})),
 words:[{id:id(),language:'en',word:'Hello',meaning:'안녕하세요',partOfSpeech:'감탄사',pronunciation:'헬로',example:'Hello! Nice to meet you.',category:'인사'},{id:id(),language:'en',word:'Thank you',meaning:'감사합니다',partOfSpeech:'표현',pronunciation:'땡큐',example:'Thank you for your help.',category:'감사'},{id:id(),language:'waray',word:'Maupay nga adlaw',meaning:'좋은 하루입니다',partOfSpeech:'표현',pronunciation:'마우파이 응아 아다우',example:'',category:'인사'},{id:id(),language:'waray',word:'Damo nga salamat',meaning:'정말 감사합니다',partOfSpeech:'표현',pronunciation:'다모 응아 살라맛',example:'',category:'감사'}],
 qa:[{id:id(),question:'여권은 어떻게 준비하나요?',answer:'출국 전 여권 유효기간과 필리핀 입국 요건을 공식 안내에서 확인하세요.',published:true},{id:id(),question:'현지 언어는 무엇인가요?',answer:'와라이어, 필리핀어, 영어가 사용됩니다.',published:true},{id:id(),question:'준비물은 어디서 확인하나요?',answer:'준비물 페이지에서 체크리스트를 확인할 수 있습니다.',published:true}],
 flights:[],songs:[],application:{title:'모집 안내',period:'추후 공지',location:'필리핀 타클로반',fee:'추후 공지',audience:'교회 안내 기준',body:'신청 전 안내 사항을 확인해 주세요.',requirements:'여권, 입국 요건, 여행자 보험을 확인하세요.',notices:'세부 사항은 담당자 공지를 확인하세요.',formUrl:''}
};
const key='tm-content-v2';
export function loadContent():SiteContent{try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved)return {...defaultContent,...saved,notices:Array.isArray(saved.notices)?saved.notices:[],schedule:(saved.schedule||[]).map((item:any)=>({...item,startTime:item.startTime||item.time||'',endTime:item.endTime||''}))};const oldItems=JSON.parse(localStorage.getItem('tm-items')||'null');const oldFaq=JSON.parse(localStorage.getItem('tm-faq')||'null');return {...defaultContent,packing:Array.isArray(oldItems)?oldItems.map((name:string)=>({id:id(),name,category:'개인 준비물'})):defaultContent.packing,qa:Array.isArray(oldFaq)?oldFaq.map(([question,answer]:string[])=>({id:id(),question,answer,published:true})):defaultContent.qa}}catch{return defaultContent}}
export function saveContent(value:SiteContent){localStorage.setItem(key,JSON.stringify(value))}
export function makeId(){return id()}
