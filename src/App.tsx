import {useEffect,useState} from 'react';
import {Info,ClipboardList,Plane,MapPin,CalendarDays,Backpack,Languages,MessageCircleQuestion,Images,Music2,Phone,Settings,CloudSun,ChevronLeft,ChevronRight,ArrowRight,WifiOff,Check,ShieldCheck,Heart,Church,Globe2,Play,Sun,Moon,Monitor} from 'lucide-react';
import Header from './components/layout/Header';
import {useSolarGlass} from './hooks/useSolarGlass';
import SideMenu from './components/layout/SideMenu';
import BottomDock from './components/layout/BottomDock';
import MapView from './components/common/MapView';
import {type Page,validPages} from './app/navigation';
import AdminPanel from './admin/AdminPanel';
import {loadContent,type SiteContent} from './admin/content';
import MediaAsset from './admin/MediaAsset';
type Theme='tropical'|'ocean'|'youth'|'pastel';
type DisplayMode='light'|'dark'|'system';
const colors:Record<Theme,string[]>={tropical:['#2A5A3B','#5B8C5A','#F4B41A','#F9F7F1'],ocean:['#1b4965','#62b6cb','#fe6d73','#eef5db'],youth:['#ffb703','#fb8500','#023047','#fafafa'],pastel:['#ffb7b2','#e0c3fc','#ffd1dc','#fff9f9']};

const updateHistory=[
{date:'2026-12-23',items:{ko:['타클로반 미션 사이트의 기본 구조와 페이지 이동 체계 구축','반응형 화면과 태양광 반응형 글래스 디자인 적용'],en:['Established the mission site structure and page navigation.','Introduced responsive layouts and solar-reactive glass navigation.']}},
{date:'2026-12-24',items:{ko:['관리자 콘텐츠 관리 기능과 일정·준비물·Q&A·CCM 관리 기능 추가','일정 시작·종료 시간 입력, 시간순 정렬 및 날짜별 일정 탐색 개선','항공편 경유 설정, 구간별 항공사·편명·시간·게이트 입력 및 탑승권 디자인 적용','출발·경유·도착 공항 지도와 위치 검색 기능 추가','KRW·PHP·USD 환율 계산기와 온라인 환율 자동 조회 연결','오프라인 PWA 캐시 갱신 및 최신 버전 확인·적용 기능 개선','사이드 메뉴 닫힘 애니메이션과 설정 화면 추가','언어 선택, 디스플레이 모드, 4종 색상 테마 및 오프라인 데이터 관리 추가'],en:['Added local admin content management for schedules, checklists, Q&A and CCM media.','Added schedule start/end times, chronological sorting and day navigation.','Added optional stopovers, segment-specific flight details and boarding-pass layouts.','Added airport location search and departure, stopover and arrival map markers.','Added a KRW/PHP/USD converter with online exchange-rate lookup.','Improved offline PWA cache updates and version installation.','Added a side-menu closing animation and a dedicated settings area.','Added language preferences, light/dark/system modes, four color themes and offline data controls.']}}
];const read=<T,>(k:string,d:T):T=>{try{return JSON.parse(localStorage.getItem(k)||'null')??d}catch{return d}};
const put=(k:string,v:unknown)=>localStorage.setItem(k,JSON.stringify(v));

function CurrencyConverter({siteLanguage}:{siteLanguage:'ko'|'en'}){
const en=siteLanguage==='en';
type Currency='KRW'|'PHP'|'USD';
const currencyNames:Record<Currency,string>={KRW:en?'South Korean won':'대한민국 원화',PHP:en?'Philippine peso':'필리핀 페소',USD:en?'US dollar':'미국 달러'};
const currencySymbols:Record<Currency,string>={KRW:'₩',PHP:'₱',USD:'$'};
const [rates,setRates]=useState<Record<Currency,number>|null>(null);
const [rateDate,setRateDate]=useState('');
const [loading,setLoading]=useState(false);
const [error,setError]=useState('');
const [source,setSource]=useState<Currency>('KRW');
const [target,setTarget]=useState<Currency>('PHP');
const [swapRotation,setSwapRotation]=useState(0);
const [amount,setAmount]=useState('10000');
const numeric=Number(amount);
const converted=rates&&Number.isFinite(numeric)&&numeric>=0?numeric*rates[target]/rates[source]:null;
const format=(value:number)=>new Intl.NumberFormat('ko-KR',{maximumFractionDigits:2}).format(value);
const displayRate=rates?rates[target]/rates[source]:null;
const refreshRate=async()=>{
setLoading(true);setError('');
try{
const response=await fetch('https://api.frankfurter.dev/v1/latest?base=KRW&symbols=PHP,USD');
if(!response.ok)throw new Error(en?'Unable to retrieve exchange rates.':'환율 정보를 가져오지 못했습니다.');
const data:{date?:string;rates?:{PHP?:number;USD?:number}}=await response.json();
const php=data.rates?.PHP,usd=data.rates?.USD;
if(typeof php!=='number'||!Number.isFinite(php)||php<=0||typeof usd!=='number'||!Number.isFinite(usd)||usd<=0)throw new Error(en?'The response does not contain valid KRW/PHP/USD rates.':'응답에서 KRW/PHP/USD 환율을 확인할 수 없습니다.');
setRates({KRW:1,PHP:php,USD:usd});setRateDate(data.date||'');
}catch(e){setError(e instanceof Error?e.message:en?'An error occurred while retrieving exchange rates.':'환율 조회 중 오류가 발생했습니다.');}
finally{setLoading(false)}
};
useEffect(()=>{void refreshRate()},[]);
const changeSource=(next:Currency)=>{
if(next===target){setTarget(source)}
setSource(next);
};
const changeTarget=(next:Currency)=>{
if(next===source){setSource(target)}
setTarget(next);
};
const swapDirection=()=>{
if(converted!==null)setAmount(String(Number(converted.toFixed(2))));
setSource(target);setTarget(source);setSwapRotation(v=>v+180);
};
return <div className="currency-converter">
  <div className="currency-intro"><span className="currency-kicker">CURRENCY EXCHANGE</span><p>{en?'Convert currencies easily for your trip.':'여행 중 필요한 금액을 간편하게 계산하세요.'}</p></div>
  <div className="currency-card">
    <div className="currency-card-head"><div><span>REFERENCE RATE</span><b>{rates===null?(en?'Rate not loaded':'환율 조회 전'):rateDate?(en?'As of '+rateDate:'기준일 '+rateDate):(en?'Rates loaded':'환율 조회 완료')}</b></div><span className="currency-card-icon">₩ · ₱ · $</span></div>
    <div className="currency-field"><label htmlFor="currency-amount">{en?'Amount':'보낼 금액'}</label><div className="currency-amount-row"><input id="currency-amount" type="number" min="0" inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)} aria-label={source+' 금액'}/><select className="currency-select" aria-label={en?'Select source currency':'보내는 통화 선택'} value={source} onChange={e=>changeSource(e.target.value as Currency)}>{(['KRW','PHP','USD'] as Currency[]).map(code=><option key={code} value={code}>{currencySymbols[code]} {code}</option>)}</select></div><small>{currencyNames[source]}</small></div>
    <div className="currency-swap-row"><span></span><button type="button" className="currency-swap" onClick={swapDirection} style={{transform:`rotate(${swapRotation}deg)`}} aria-label={en?'Swap currencies':'환전 방향 바꾸기'} title={en?'Swap currencies':'환전 방향 바꾸기'}>⇅</button><span></span></div>
    <div className="currency-field currency-output"><label htmlFor="currency-target">{en?'You receive':'받을 통화'}</label><div className="currency-amount-row"><strong>{converted===null?'—':format(converted)}</strong><select id="currency-target" className="currency-select" aria-label={en?'Select target currency':'받는 통화 선택'} value={target} onChange={e=>changeTarget(e.target.value as Currency)}>{(['KRW','PHP','USD'] as Currency[]).map(code=><option key={code} value={code}>{currencySymbols[code]} {code}</option>)}</select></div><small>{currencyNames[target]}</small></div>
    <div className="currency-rate-line">{displayRate===null?en?'Refresh to load the latest reference rates.':'새로고침을 눌러 최신 기준 환율을 불러오세요.':'1 '+source+' = '+format(displayRate)+' '+target}</div>
    {error&&<p className="currency-error" role="alert">{error}</p>}
    <button type="button" className="currency-refresh" onClick={refreshRate} disabled={loading}><span className={loading?'currency-spinner':''}>↻</span>{loading?en?'Loading rates…':'환율 확인 중…':en?'Refresh rates':'환율 새로고침'}</button>
  </div>
  <p className="currency-disclaimer">{en?'Uses Frankfurter reference rates. Actual bank or exchange-counter rates and fees may differ.':'Frankfurter 기준환율을 사용합니다. 은행·환전소의 실제 적용 환율 및 수수료와 다를 수 있습니다.'}</p>
</div>;
}

export default function App(){
useSolarGlass();
const pageFromHash=():Page=>{const candidate=window.location.hash.replace(/^#\/?/,'') as Page;return validPages.includes(candidate)?candidate:'home'};
const [page,setPage]=useState<Page>(()=>pageFromHash()),[navDepth,setNavDepth]=useState(0),[drawer,setDrawer]=useState(false),[theme,setTheme]=useState<Theme>(()=>read('tm-theme','tropical')),[displayMode,setDisplayMode]=useState<DisplayMode>(()=>read('tm-display-mode','light'));
const [content,setContent]=useState<SiteContent>(()=>loadContent());
useEffect(()=>{if(!window.history.state?.page){window.history.replaceState({page:pageFromHash(),depth:0},'',window.location.href)}const syncLocation=()=>{const state=window.history.state;const next=state?.page as Page|undefined;setPage(next&&validPages.includes(next)?next:pageFromHash());setNavDepth(Math.max(0,Number(state?.depth)||0));setDrawer(false);window.scrollTo(0,0)};window.addEventListener('popstate',syncLocation);window.addEventListener('hashchange',syncLocation);return()=>{window.removeEventListener('popstate',syncLocation);window.removeEventListener('hashchange',syncLocation)}},[]);
const [heading,setHeading]=useState(()=>read('tm-heading','TACLOBAN MISSION')),[slogan,setSlogan]=useState(()=>read('tm-slogan','작은 순종으로 시작되는 사랑의 여정.')),[date,setDate]=useState(()=>read('tm-date','')),[bg,setBg]=useState('');
const [checked,setChecked]=useState<string[]>(()=>read('tm-checks',[])),[items,setItems]=useState<string[]>(()=>read('tm-items',['여권 및 항공 서류','개인 의류와 여벌 옷','세면도구','휴대폰 및 충전기','보조배터리','개인 상비약','성경책과 필기구','선교 활동 준비물']));
const [lang,setLang]=useState<'en'|'waray'>('en'),[day,setDay]=useState(0),[faq,setFaq]=useState<number|null>(0),[gallery,setGallery]=useState<string[]>(()=>read('tm-gallery',[]));
const [admin,setAdmin]=useState(false),[pw,setPw]=useState(''),[note,setNote]=useState(''),[newItem,setNewItem]=useState(''),[applyUrl,setApplyUrl]=useState(()=>read('tm-apply','')),[mission,setMission]=useState(()=>read('tm-mission','필리핀 레이테섬 타클로반에서 진행하는 단기 선교입니다. 세부 일정과 장소, 비용은 확정 후 공지합니다.')),[flight,setFlight]=useState(()=>read('tm-flight','항공사, 항공편, 출발 및 도착 시각을 확정 후 입력합니다.'));
const [online,setOnline]=useState(navigator.onLine),[faqList,setFaqList]=useState<string[][]>(()=>read('tm-faq',[['여권은 어떻게 준비하나요?','출국 전 여권 유효기간과 필리핀 입국 요건을 공식 안내에서 확인하세요.'],['현지 언어는 무엇인가요?','와라이어, 필리핀어, 영어가 사용됩니다.'],['준비물은 어디서 확인하나요?','준비물 페이지에서 체크리스트를 확인할 수 있습니다.']]));
const [siteLanguage,setSiteLanguage]=useState<'ko'|'en'>(()=>read('tm-site-language','ko'));
const [settingsSection,setSettingsSection]=useState<'home'|'language'|'display'|'about'|'pwa'>('home');
const [historyView,setHistoryView]=useState<'list'|'calendar'>('list');
const [historyMonth,setHistoryMonth]=useState('2026-12');
const [selectedHistoryDate,setSelectedHistoryDate]=useState('2026-12-24');
const [pwaStatus,setPwaStatus]=useState('상태 확인 중…');
const [pwaVersion,setPwaVersion]=useState('확인 중');
const [pwaBusy,setPwaBusy]=useState(false);
const [pwaMessage,setPwaMessage]=useState('');
const ui=(ko:string,en:string)=>siteLanguage==='ko'?ko:en;

useEffect(()=>{const c=colors[theme];document.documentElement.style.setProperty('--primary',c[0]);document.documentElement.style.setProperty('--secondary',c[1]);document.documentElement.style.setProperty('--accent',c[2]);document.documentElement.style.setProperty('--page',c[3]);put('tm-theme',theme)},[theme]);
useEffect(()=>{put('tm-display-mode',displayMode);const root=document.documentElement;const media=window.matchMedia('(prefers-color-scheme: dark)');const apply=()=>{const dark=displayMode==='dark'||(displayMode==='system'&&media.matches);root.dataset.displayMode=dark?'dark':'light';root.style.setProperty('--page',dark?'#111a15':colors[theme][3])};apply();if(displayMode==='system'){media.addEventListener('change',apply);return()=>media.removeEventListener('change',apply)}},[displayMode,theme]);
useEffect(()=>{const f=()=>setOnline(navigator.onLine);window.addEventListener('online',f);window.addEventListener('offline',f);return()=>{window.removeEventListener('online',f);window.removeEventListener('offline',f)}},[]);
useEffect(()=>{put('tm-site-language',siteLanguage);document.documentElement.lang=siteLanguage},[siteLanguage]);
useEffect(()=>{
let alive=true;
const refreshPwa=async()=>{
 if(!('serviceWorker' in navigator)){if(alive)setPwaStatus('이 브라우저는 PWA를 지원하지 않습니다.');return}
 try{
  const regs=await navigator.serviceWorker.getRegistrations();
  const keys=await caches.keys();
  const appCaches=keys.filter(k=>k.startsWith('tacloban-static-'));
  const version=appCaches.sort().at(-1)||'캐시 없음';
  if(alive){setPwaVersion(version);setPwaStatus(regs.length?'서비스 워커 등록됨':'서비스 워커 미등록');}
 }catch{if(alive)setPwaStatus('오프라인 저장 상태를 확인하지 못했습니다.')}
};
void refreshPwa();
const onController=()=>void refreshPwa();
navigator.serviceWorker?.addEventListener('controllerchange',onController);
window.addEventListener('online',refreshPwa);
return()=>{alive=false;navigator.serviceWorker?.removeEventListener('controllerchange',onController);window.removeEventListener('online',refreshPwa)};
},[]);
const checkAndUpdatePwa=async()=>{
 if(!navigator.onLine){setPwaMessage('최신 버전 확인 및 업데이트는 인터넷 연결이 필요합니다.');return}
 if(!('serviceWorker' in navigator)){setPwaMessage('이 브라우저는 PWA를 지원하지 않습니다.');return}
 setPwaBusy(true);setPwaMessage('업데이트를 확인하고 있습니다…');
 try{
  const regs=await navigator.serviceWorker.getRegistrations();
  const reg=regs.find(r=>r.active||r.waiting||r.installing);
  if(!reg){setPwaMessage('설치된 오프라인 앱이 없습니다. 사이트를 온라인으로 다시 방문해 주세요.');return}
  await reg.update();
  if(reg.waiting){reg.waiting.postMessage({type:'SKIP_WAITING'});setPwaMessage('새 버전을 적용하고 있습니다. 잠시 후 페이지가 새로고침됩니다.');}
  else{setPwaMessage('업데이트 확인 완료. 현재 설치된 버전이 최신으로 확인되었습니다.');}
 }catch{setPwaMessage('업데이트 확인에 실패했습니다. 인터넷 연결을 확인해 주세요.')}
 finally{setPwaBusy(false);try{const keys=await caches.keys();setPwaVersion(keys.filter(k=>k.startsWith('tacloban-static-')).sort().at(-1)||'캐시 없음')}catch{}}
};
const clearOfflineData=async()=>{
 if(!window.confirm('저장된 오프라인 데이터를 모두 삭제할까요? 삭제 후에는 온라인 연결 전까지 사이트를 사용할 수 없습니다.'))return;
 setPwaBusy(true);setPwaMessage('');
 try{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith('tacloban-static-')).map(k=>caches.delete(k)));
  if('serviceWorker' in navigator){const regs=await navigator.serviceWorker.getRegistrations();await Promise.all(regs.map(r=>r.unregister()))}
  setPwaVersion('캐시 없음');setPwaStatus('오프라인 데이터 삭제됨');
  setPwaMessage('오프라인 데이터와 서비스 워커 등록을 삭제했습니다. 다시 오프라인으로 사용하려면 온라인 상태에서 사이트를 방문해야 합니다.');
 }catch{setPwaMessage('오프라인 데이터 삭제 중 오류가 발생했습니다.')}
 finally{setPwaBusy(false)}
};

const go=(p:Page)=>{if(p==='settings')setSettingsSection('home');if(p===page){setDrawer(false);return}const depth=navDepth+1;setNavDepth(depth);setPage(p);setDrawer(false);window.history.pushState({page:p,depth},'', '#'+p);window.scrollTo(0,0)};
const d=date?Math.ceil((new Date(date+'T00:00:00').getTime()-new Date(new Date().toDateString()).getTime())/86400000):null;
const dday=d===null?'날짜 미정':d===0?'D-DAY':d>0?'D-'+d:'D+'+Math.abs(d);
const scheduleDays=[...new Set(content.schedule.map(x=>x.day))].sort((a,b)=>a-b);
const firstScheduleDay=scheduleDays[0]??1;
const lastScheduleDay=scheduleDays[scheduleDays.length-1]??1;
const dayRange=scheduleDays.length?Array.from({length:lastScheduleDay-firstScheduleDay+1},(_,i)=>firstScheduleDay+i):[];
const activeDay=dayRange.includes(day)?day:firstScheduleDay;
const activeDayIndex=dayRange.indexOf(activeDay);
const [historyYear,historyMonthNumber]=historyMonth.split('-').map(Number);
const historyFirstWeekday=new Date(historyYear,historyMonthNumber-1,1).getDay();
const historyDaysInMonth=new Date(historyYear,historyMonthNumber,0).getDate();
const historyCalendarCells=[...Array(historyFirstWeekday).fill(null),...Array.from({length:historyDaysInMonth},(_,i)=>i+1)];
const historyDates=new Set(updateHistory.map(x=>x.date));
const historySelected=updateHistory.find(x=>x.date===selectedHistoryDate);
const save=()=>{put('tm-heading',heading);put('tm-slogan',slogan);put('tm-date',date);put('tm-apply',applyUrl);put('tm-mission',mission);put('tm-flight',flight);put('tm-faq',faqList);setNote('이 브라우저에 저장했습니다. 모든 팀원에게 공유하려면 Supabase 연결이 필요합니다.')};
const wrap=(title:string,desc:string,body:React.ReactNode)=><section className="page"><div className="page-title"><span className="eyebrow">TACLOBAN MISSION</span><h1>{title}</h1><p>{desc}</p></div>{body}</section>;
const upload=(files:FileList|null)=>{if(!files)return;Array.from(files).forEach(file=>{if(!file.type.startsWith('image/'))return;const r=new FileReader();r.onload=()=>setGallery(v=>{const n=[...v,String(r.result)];put('tm-gallery',n);return n});r.readAsDataURL(file)})};
return <div className="app">
{!online&&<div className="offline"><WifiOff size={14}/>{ui('오프라인 · 저장된 정보만 표시','Offline · Showing saved information')}</div>}
<Header siteLanguage={siteLanguage} onOpenMenu={()=>setDrawer(true)} onNavigate={go}/>
{drawer&&<SideMenu page={page} onNavigate={go} onClose={()=>setDrawer(false)}/ >}
<main>
{page==='home'&&<section className="hero" style={bg?{backgroundImage:'linear-gradient(90deg,#102b1dbb,#102b1d22),url('+bg+')'}:{}}><div className="hero-inner"><span className="eyebrow light">PHILIPPINES · LEYTE</span><div className="hero-glass"><i/><h1>{heading}</h1><p>{slogan}</p><small>ONE MISSION · ONE HEART · ONE LOVE</small><div className="hero-buttons"><button className="btn gold" onClick={()=>go('details')}>{ui('자세히 보기','Learn more')} <ArrowRight size={16}/></button><button className="btn translucent" onClick={()=>go('apply')}>{ui('선교 신청하기','Apply for the mission')}</button></div></div><div className="dday"><span>MISSION DEPARTURE</span><strong>{dday}</strong><small>{date||ui('출국일 미정','Departure date TBD')}</small></div></div><div className="hero-foot">FAITH · LOVE · SERVICE <span>LEYTE, PHILIPPINES</span></div></section>}
{page==='details'&&wrap(ui('선교 안내','Mission overview'),ui('타클로반에서 함께할 여정을 소개합니다.','Explore the mission journey in Tacloban.'),<><div className="cards three"><article><MapPin/><small>LOCATION</small><h3>필리핀 타클로반</h3><p>Leyte, Eastern Visayas</p></article><article><CalendarDays/><small>MISSION PERIOD</small><h3>{content.application.period}</h3><p>{ui('관리자 공지 기준','As announced by the administrator')}</p></article><article><Heart/><small>PARTICIPATION FEE</small><h3>{content.application.fee}</h3><p>{ui('세부 비용은 신청 안내 참고','See the application page for fee details')}</p></article></div><div className="surface"><h2>{ui('선교 기본 정보','Mission information')}</h2><p>{content.application.body}</p></div><div className="surface currency-section"><h2>{ui('환율 계산기','Currency converter')}</h2><CurrencyConverter siteLanguage={siteLanguage}/></div></>)}
{page==='apply'&&wrap(ui('신청 안내','Application'),ui('신청 전 안내 사항을 확인해 주세요.','Review the information before applying.'),<><div className="surface"><h2>{content.application.title}</h2><ul><li>{ui('기간: ','Period: ')}{content.application.period}</li><li>{ui('장소: ','Location: ')}{content.application.location}</li><li>{ui('비용: ','Fee: ')}{content.application.fee}</li><li>{ui('신청 대상: ','Eligible applicants: ')}{content.application.audience}</li></ul><p>{content.application.body}</p><h3>{ui('준비 사항','Requirements')}</h3><p>{content.application.requirements}</p><h3>{ui('유의 사항','Important notes')}</h3><p>{content.application.notices}</p></div><button className="btn primary full" onClick={()=>content.application.formUrl?window.open(content.application.formUrl,'_blank','noopener,noreferrer'):setNote(ui('관리자 화면에서 신청 Google Form 링크를 등록하세요.','Add a Google Form link in the admin panel.'))}>신청하기 <ArrowRight size={16}/></button></>)}
{page==='flight'&&wrap(ui('비행 정보','Flight information'),ui('출발부터 타클로반까지의 이동 경로.','Your route from departure to Tacloban.'),<><MapView large locations={content.flights.flatMap(x=>[{label:ui('출발: ','Departure: ')+(x.fromMapLabel||x.from)+(x.fromGate?' · '+ui('게이트 ','Gate ')+x.fromGate:''),role:'출발' as const,lat:Number(x.fromLat),lon:Number(x.fromLon)},{label:ui('도착: ','Arrival: ')+(x.toMapLabel||x.to)+(x.toGate?' · '+ui('게이트 ','Gate ')+x.toGate:''),role:'도착' as const,lat:Number(x.toLat),lon:Number(x.toLon)},...(x.hasStopover?[{label:ui('경유: ','Stopover: ')+(x.stopoverMapLabel||x.stopover)+(x.stopoverGate?' · '+ui('탑승 게이트 ','Boarding gate ')+x.stopoverGate:''),role:'경유' as const,lat:Number(x.stopoverLat),lon:Number(x.stopoverLon)}]:[])].filter(p=>p.label.split(': ')[1]&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)))}/><div className="flight-ticket-groups">{(['outbound','return'] as const).map(direction=><section className={`flight-direction ${direction}`} key={direction}><div className="flight-direction-heading"><span>{direction==='outbound'?'OUTBOUND':'RETURN'}</span><h2><Plane size={20}/> {direction==='outbound'?ui('가는 항공편','Outbound flight'):ui('돌아오는 항공편','Return flight')}</h2></div>{content.flights.filter(x=>x.direction===direction).map(x=><div className="flight-itinerary" key={x.id}>{(x.hasStopover?[{leg:1,from:x.from,to:x.stopover,airline:x.airline,flightNo:x.flightNo,depart:x.depart,arrive:x.stopoverArrive,fromGate:x.fromGate,toGate:''},{leg:2,from:x.stopover,to:x.to,airline:x.stopoverAirline||'',flightNo:x.stopoverFlightNo,depart:x.stopoverDepart,arrive:x.arrive,fromGate:x.stopoverGate,toGate:x.toGate}]:[{leg:1,from:x.from,to:x.to,airline:x.airline,flightNo:x.flightNo,depart:x.depart,arrive:x.arrive,fromGate:x.fromGate,toGate:x.toGate}]).map(segment=><article className="flight-ticket" key={segment.leg}><div className="flight-ticket-top"><span>{direction==='outbound'?ui('가는 항공편','Outbound flight'):ui('돌아오는 항공편','Return flight')} · {x.hasStopover?`${segment.leg}${ui('구간',' leg')}`:ui('직항','Direct')}</span><span>BOARDING PASS</span></div><div className="flight-ticket-route"><div className="flight-airport"><strong>{segment.from||ui('출발지 미정','Departure TBD')}</strong><small>{ui('출발 공항','Departure airport')}</small></div><div className="flight-route-track"><Plane size={21}/><i/></div><div className="flight-airport destination"><strong>{segment.to||ui('도착지 미정','Arrival TBD')}</strong><small>{ui('도착 공항','Arrival airport')}</small></div></div><div className="flight-ticket-details"><div><small>{ui('항공사','Airline')}</small><b>{segment.airline||ui('미정','TBD')}</b></div><div><small>{ui('항공편명','Flight number')}</small><b>{segment.flightNo||ui('미정','TBD')}</b></div><div><small>{ui('출발','Departure')}</small><b>{segment.depart||ui('미정','TBD')}</b></div><div><small>{ui('도착','Arrival')}</small><b>{segment.arrive||ui('미정','TBD')}</b></div><div><small>{ui('출발 게이트','Departure gate')}</small><b>{segment.fromGate||ui('미정','TBD')}</b></div><div><small>{ui('도착 게이트','Arrival gate')}</small><b>{segment.toGate||ui('미정','TBD')}</b></div></div></article>)}{x.hasStopover&&<div className="flight-transfer"><span/><div><b>{x.stopover||ui('경유지','Stopover')} {ui('환승','transfer')}</b><small>{ui('경유지 도착 ','Stopover arrival ')}{x.stopoverArrive||ui('미정','TBD')} · {ui('다음 항공편 출발 ','Next flight departure ')}{x.stopoverDepart||ui('미정','TBD')}</small></div><span/></div>}{x.note&&<p className="flight-note">{x.note}</p>}</div>)}{!content.flights.some(x=>x.direction===direction)&&<p className="muted">{ui('항공편 정보 추후 등록','Flight information will be added later.')}</p>}</section>)}</div></>)}
{page==='about'&&wrap('About Tacloban',ui('필리핀 레이테섬의 도시, 타클로반.','Tacloban, a city on Leyte Island in the Philippines.'),<><MapView/><div className="cards three">{content.about.slice().sort((a,b)=>a.order-b.order).map(x=><article key={x.id}>{x.image&&<img className="about-image" src={x.image} alt=""/>}<small>{x.category}</small><h3>{x.title}</h3><p>{x.body}</p></article>)}</div></>)}
{page==='schedule'&&wrap(ui('선교 일정','Mission schedule'),ui('관리자가 등록한 날짜별 일정을 표시합니다.','Daily schedule provided by the administrator.'),<><div className="daybar"><button disabled={activeDayIndex<=0} onClick={()=>setDay(dayRange[activeDayIndex-1])}><ChevronLeft/></button><div><small>MISSION DAY</small><h2>DAY {String(activeDay).padStart(2,'0')}</h2></div><button disabled={activeDayIndex<0||activeDayIndex>=dayRange.length-1} onClick={()=>setDay(dayRange[activeDayIndex+1])}><ChevronRight/></button></div><div className="day-picker" aria-label={ui('일차 선택','Select mission day')}>{dayRange.map(dayNumber=><button key={dayNumber} className={dayNumber===activeDay?'active':''} aria-pressed={dayNumber===activeDay} onClick={()=>setDay(dayNumber)}>DAY {dayNumber}</button>)}</div><div className="surface timeline">{content.schedule.filter(x=>x.day===activeDay) .sort((a,b)=>(a.startTime||a.time||'').localeCompare(b.startTime||b.time||'')).map(x=><div className="timeline-row" key={x.id}><b className="timeline-time"><span>{x.startTime||x.time||ui('시간 미정','Time TBD')}</span>{x.endTime&&<span className="timeline-time-end">- {x.endTime}</span>}</b><div>{x.title}<small>{x.location}{x.description?' · '+x.description:''}</small></div></div>)}{!content.schedule.some(x=>x.day===activeDay)&&<p className="muted">{ui('이 날짜의 일정은 아직 등록되지 않았습니다.','No schedule has been added for this day yet.')}</p>}</div></>)}
{page==='packing'&&wrap(ui('준비물 체크리스트','Packing checklist'),ui('체크 상태는 이 기기에 자동 저장됩니다.','Your checklist progress is saved on this device.'),<div className="surface"><h2>{ui('나의 준비물','My packing list')} <span className="count">{checked.length}/{content.packing.length}</span></h2><div className="progress"><i style={{width:(checked.length/Math.max(content.packing.length,1)*100)+'%'}}/></div>{content.packing.map(item=><label className={'check '+(checked.includes(item.id)?'done':'')} key={item.id}><input type="checkbox" checked={checked.includes(item.id)} onChange={e=>{const n=e.target.checked?[...checked,item.id]:checked.filter(x=>x!==item.id);setChecked(n);put('tm-checks',n)}}/><span><Check size={14}/></span>{item.name}<small className="packing-category">{item.category}</small></label>)}</div>)}
{page==='language'&&wrap(ui('언어 배우기','Learn local languages'),ui('현지에서 먼저 건네는 인사 한마디.','Learn a few phrases to connect with the local community.'),<><div className="tabs"><button className={lang==='en'?'selected':''} onClick={()=>setLang('en')}>ENGLISH</button><button className={lang==='waray'?'selected':''} onClick={()=>setLang('waray')}>WARAY</button></div><div className="cards words">{content.words.filter(v=>v.language===lang).map(v=><article key={v.id}><small>{v.category} · {v.partOfSpeech}</small><h2>{v.word}</h2><p>{v.meaning}</p>{v.pronunciation&&<p className="muted">{ui('발음: ','Pronunciation: ')}{v.pronunciation}</p>}{v.example&&<p className="muted">{v.example}</p>}</article>)}</div><p className="muted">Waray spelling may vary by region and speaker; review by a local speaker is recommended.</p></>)}
{page==='qa'&&wrap(ui('자주 묻는 질문','Frequently asked questions'),ui('선교 준비 중 궁금한 내용을 확인하세요.','Find answers to common questions about preparing for the mission.'),<div className="surface">{content.qa.filter(x=>x.published).map((item,i)=><div className="faq" key={item.id}><button onClick={()=>setFaq(faq===i?null:i)}>{item.question}<b>{faq===i?'−':'+'}</b></button>{faq===i&&<p>{item.answer}</p>}</div>)}</div>)}
{page==='gallery'&&wrap(ui('선교 갤러리','Mission gallery'),ui('함께한 순간을 사진으로 기록합니다.','A collection of moments from the mission.'),<><div className="surface upload"><Images/><h2>{ui('사진 추가','Add photos')}</h2><p>{ui('현재 미리보기는 사진을 이 브라우저에만 저장합니다.','Photos in this preview are stored only in this browser.')}</p><label className="btn primary" >{ui('사진 선택','Choose photos')}<input hidden type="file" multiple accept="image/*" onChange={e=>upload(e.target.files)}/></label></div><div className="gallery">{gallery.map((src,i)=><img key={i} src={src} alt={ui('선교 사진 ','Mission photo ')+i}/>)}</div></>)}
{page==='music'&&wrap(ui('CCM 플레이리스트','CCM playlist'),ui('관리자가 등록한 찬양을 감상합니다.','Listen to songs added by the administrator.'),<div className="music-list">{content.songs.map(song=><article className="surface song-card" key={song.id}>{song.cover?<MediaAsset src={song.cover} kind="image" className="song-cover" alt={song.title}/>:<div className="song-cover album"><Music2/></div>}<div className="song-info"><h2>{song.title}</h2><p>{song.composer&&ui('작곡: ','Composer: ')+song.composer}{song.artist?' · '+song.artist:''}</p>{song.lyricist&&<small>{ui('작사: ','Lyrics: ')}{song.lyricist}</small>}{song.audio&&<MediaAsset src={song.audio} kind="audio"/>}{song.lyrics&&<details><summary>{ui('가사 보기','View lyrics')}</summary><p className="lyrics">{song.lyrics}</p></details>}</div></article>)}{!content.songs.length&&<div className="surface empty"><Music2 size={42}/><h2>{ui('등록된 찬양이 없습니다.','No songs have been added.')}</h2><p>{ui('관리자 모드에서 곡을 추가할 수 있습니다.','Songs can be added in administrator mode.')}</p></div>}</div>)}
{page==='emergency'&&wrap(ui('비상 연락망','Emergency contacts'),ui('긴급 상황에서는 현지 긴급 번호와 팀 책임자에게 연락하세요.','In an emergency, contact local emergency services and the team leader.'),<div className="cards contacts">{[[ui('선교팀장','Mission team leader'),ui('번호 미등록','Not registered')],[ui('담당 목사님','Pastor in charge'),ui('번호 미등록','Not registered')],[ui('현지 선교사님','Local missionary'),ui('번호 미등록','Not registered')],[ui('주필리핀 대한민국 대사관','Embassy of the Republic of Korea in the Philippines'),ui('공식 연락처 확인','Check official contact details')],[ui('현지 병원','Local hospital'),ui('번호 미등록','Not registered')],[ui('현지 경찰','Local police'),'911']].map(v=><a href={v[1]==='911'?'tel:911':undefined} key={v[0]}><Phone/><span><b>{v[0]}</b><small>{v[1]}</small></span><ArrowRight/></a>)}</div>)}
{page==='weather'&&wrap(ui('날씨','Weather'),ui('날씨 기능은 추후 개발 예정입니다.','Weather information is coming soon.'),<div className="surface empty"><CloudSun size={48}/><h2>{ui('타클로반 현지 날씨','Tacloban local weather')}</h2><p>{ui('기상 API 연결 후 현재 날씨와 예보를 표시합니다.','Current conditions and forecasts will appear after a weather API is connected.')}</p></div>)}
{page==='settings'&&wrap(siteLanguage==='ko'?'설정':'Settings',siteLanguage==='ko'?'사이트 환경과 오프라인 데이터를 관리합니다.':'Manage site preferences and offline data.',<div className="settings-layout">
  <nav className={`settings-tabs ${settingsSection==='home'?'':'mobile-hidden'}`} aria-label={siteLanguage==='ko'?'설정 항목':'Settings sections'}>
    <button type="button" className={settingsSection==='language'?'active':''} aria-pressed={settingsSection==='language'} onClick={()=>setSettingsSection('language')}><Languages/><span>{siteLanguage==='ko'?'현재 언어 설정':'Language'}</span><ChevronRight/></button>
    <button type="button" className={settingsSection==='display'?'active':''} aria-pressed={settingsSection==='display'} onClick={()=>setSettingsSection('display')}><Sun/><span>{siteLanguage==='ko'?'디스플레이 설정':'Display'}</span><ChevronRight/></button>
    <button type="button" className={settingsSection==='about'?'active':''} aria-pressed={settingsSection==='about'} onClick={()=>setSettingsSection('about')}><Info/><span>{siteLanguage==='ko'?'사이트 정보':'About this site'}</span><ChevronRight/></button>
    <button type="button" className={settingsSection==='pwa'?'active':''} aria-pressed={settingsSection==='pwa'} onClick={()=>setSettingsSection('pwa')}><WifiOff/><span>{siteLanguage==='ko'?'오프라인 데이터 및 PWA':'Offline data & PWA'}</span><ChevronRight/></button>
  </nav>
  <div className="settings-detail">
    <div className="settings-mobile-heading"><button type="button" onClick={()=>setSettingsSection('home')} aria-label={siteLanguage==='ko'?'Back to settings':'Back to settings'}><ChevronLeft/></button><h2>{settingsSection==='language'?(siteLanguage==='ko'?'현재 언어 설정':'Language'):settingsSection==='display'?(siteLanguage==='ko'?'디스플레이 설정':'Display'):settingsSection==='about'?(siteLanguage==='ko'?'사이트 정보':'About this site'):(siteLanguage==='ko'?'오프라인 데이터 및 PWA':'Offline data & PWA')}</h2></div>
    {settingsSection==='display'&&<section className="surface settings-panel"><div className="settings-panel-heading"><Sun/><div><h2>{siteLanguage==='ko'?'디스플레이 설정':'Display settings'}</h2><p>{siteLanguage==='ko'?'화면 모드와 사이트 테마를 설정합니다.':'Choose a display mode and color theme.'}</p></div></div><h3>{siteLanguage==='ko'?'화면 모드':'Appearance'}</h3><div className="display-mode-options"><button type="button" className={displayMode==='light'?'selected':''} aria-pressed={displayMode==='light'} onClick={()=>setDisplayMode('light')}><Sun/><b>{siteLanguage==='ko'?'라이트 모드':'Light mode'}</b><small>{siteLanguage==='ko'?'기본 밝은 테마':'Default light appearance'}</small></button><button type="button" className={displayMode==='dark'?'selected':''} aria-pressed={displayMode==='dark'} onClick={()=>setDisplayMode('dark')}><Moon/><b>{siteLanguage==='ko'?'다크 모드':'Dark mode'}</b><small>{siteLanguage==='ko'?'어두운 화면':'Dark appearance'}</small></button><button type="button" className={displayMode==='system'?'selected':''} aria-pressed={displayMode==='system'} onClick={()=>setDisplayMode('system')}><Monitor/><b>{siteLanguage==='ko'?'시스템 설정 따르기':'Use system setting'}</b><small>{siteLanguage==='ko'?'기기의 화면 모드에 맞춥니다.':'Follow your device appearance.'}</small></button></div><h3>{siteLanguage==='ko'?'테마 색상':'Color theme'}</h3><p className="display-theme-description">{siteLanguage==='ko'?'원하는 색상 테마를 선택하세요. 라이트 모드에서 기본 테마는 Tropical입니다.':'Choose a color palette. Tropical is the default light theme.'}</p><div className="display-theme-grid">{(['tropical','ocean','youth','pastel'] as Theme[]).map(t=><button type="button" key={t} className={theme===t?'chosen':''} aria-pressed={theme===t} onClick={()=>setTheme(t)}><span className="display-theme-swatches">{colors[t].map((color,i)=><i key={i} style={{backgroundColor:color}}/>)}</span><b>{t==='youth'?'Youth':t[0].toUpperCase()+t.slice(1)}</b><small>{theme===t?(siteLanguage==='ko'?'선택됨':'Selected'):(siteLanguage==='ko'?'테마 선택':'Select theme')}</small></button>)}</div><small className="settings-hint">{siteLanguage==='ko'?'화면 모드와 테마 선택은 이 기기에 저장됩니다.':'Display mode and theme are saved on this device.'}</small></section>}
    {settingsSection==='language'&&<section className="surface settings-panel"><div className="settings-panel-heading"><Languages/><div><h2>{siteLanguage==='ko'?'언어 설정':'Language'}</h2><p>{siteLanguage==='ko'?'사이트에서 사용할 기본 언어를 선택합니다.':'Choose your preferred site language.'}</p></div></div><div className="settings-language-options"><button type="button" className={siteLanguage==='ko'?'selected':''} aria-pressed={siteLanguage==='ko'} onClick={()=>setSiteLanguage('ko')}>한국어</button><button type="button" className={siteLanguage==='en'?'selected':''} aria-pressed={siteLanguage==='en'} onClick={()=>setSiteLanguage('en')}>English</button></div><small className="settings-hint">{siteLanguage==='ko'?'선택한 언어 설정은 이 기기에 저장됩니다. 관리자가 입력한 콘텐츠는 원문 그대로 표시됩니다.':'Your language preference is saved on this device. Administrator-provided content remains in its original language.'}</small></section>}
    {settingsSection==='about'&&<section className="surface settings-panel"><div className="settings-panel-heading"><Info/><div><h2>{siteLanguage==='ko'?'사이트 정보':'About this site'}</h2><p>{siteLanguage==='ko'?'타클로반 미션 사이트의 제작 및 업데이트 기록':'Creation date and release history.'}</p></div></div><dl className="settings-info-list"><div><dt>{siteLanguage==='ko'?'최초 제작일':'Created'}</dt><dd>2026년 12월 23일</dd></div><div><dt>{siteLanguage==='ko'?'최근 업데이트':'Last updated'}</dt><dd>2026년 12월 24일</dd></div></dl><h3>{siteLanguage==='ko'?'주요 업데이트 이력':'Major updates'}</h3><div className="history-view-switch" role="group" aria-label={siteLanguage==='ko'?'업데이트 이력 보기 방식':'Update history view'}><button type="button" className={historyView==='list'?'active':''} aria-pressed={historyView==='list'} onClick={()=>setHistoryView('list')}>{siteLanguage==='ko'?'나열식으로 보기':'List view'}</button><button type="button" className={historyView==='calendar'?'active':''} aria-pressed={historyView==='calendar'} onClick={()=>setHistoryView('calendar')}>{siteLanguage==='ko'?'달력으로 보기':'Calendar view'}</button></div>{historyView==='list'?<ol className="settings-history">{updateHistory.map(group=><li className="settings-history-day" key={group.date}><b>{group.date.replaceAll('-','.')}</b><ul>{group.items[siteLanguage].map(item=><li key={item}>{item}</li>)}</ul></li>)}</ol>:<div className="history-calendar-layout"><div className="history-calendar"><div className="history-calendar-head"><button type="button" aria-label={siteLanguage==='ko'?'이전 달':'Previous month'} onClick={()=>setHistoryMonth(v=>{const [y,m]=v.split('-').map(Number);const d=new Date(y,m-2,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')})}><ChevronLeft size={17}/></button><b>{historyYear}{siteLanguage==='ko'?'년 ':' / '}{String(historyMonthNumber).padStart(2,'0')}{siteLanguage==='ko'?'월':''}</b><button type="button" aria-label={siteLanguage==='ko'?'다음 달':'Next month'} onClick={()=>setHistoryMonth(v=>{const [y,m]=v.split('-').map(Number);const d=new Date(y,m,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')})}><ChevronRight size={17}/></button></div><div className="history-calendar-grid history-weekdays">{(siteLanguage==='ko'?['일','월','화','수','목','금','토']:['Sun','Mon','Tue','Wed','Thu','Fri','Sat']).map(day=><span key={day}>{day}</span>)}</div><div className="history-calendar-grid">{historyCalendarCells.map((day,index)=>{if(day===null)return <span className="history-calendar-empty" key={'empty-'+index}/>;const dateKey=historyYear+'-'+String(historyMonthNumber).padStart(2,'0')+'-'+String(day).padStart(2,'0');const hasUpdate=historyDates.has(dateKey);return <button type="button" key={dateKey} className={['history-calendar-day',hasUpdate?'has-update':'',selectedHistoryDate===dateKey?'selected':''].filter(Boolean).join(' ')} disabled={!hasUpdate} aria-pressed={selectedHistoryDate===dateKey} onClick={()=>setSelectedHistoryDate(dateKey)}>{day}</button>})}</div></div><div className="history-calendar-results">{historySelected?<><h4>{historySelected.date.replaceAll('-','.')}{siteLanguage==='ko'?' 업데이트':' updates'}</h4><ul>{historySelected.items[siteLanguage].map(item=><li key={item}>{item}</li>)}</ul></>:<p className="history-calendar-empty-note">{siteLanguage==='ko'?'색상으로 표시된 날짜를 선택하면 해당 날짜의 업데이트 이력이 표시됩니다.':'Select a highlighted date to view its updates.'}</p>}</div></div>}<small className="settings-hint">{siteLanguage==='ko'?'같은 날짜에 진행된 업데이트는 날짜별로 묶어 표시합니다.':'Updates made on the same date are grouped together.'}</small></section>}
    {settingsSection==='pwa'&&<section className="surface settings-panel"><div className="settings-panel-heading"><WifiOff/><div><h2>{siteLanguage==='ko'?'오프라인 데이터 및 PWA':'Offline data & PWA'}</h2><p>{siteLanguage==='ko'?'기기에 저장된 사이트 버전을 확인하고 관리합니다.':'Check and manage the version stored on this device.'}</p></div></div><dl className="settings-info-list"><div><dt>{siteLanguage==='ko'?'연결 상태':'Connection'}</dt><dd>{online?(siteLanguage==='ko'?'온라인':'Online'):(siteLanguage==='ko'?'오프라인':'Offline')}</dd></div><div><dt>{siteLanguage==='ko'?'서비스 워커':'Service worker'}</dt><dd>{pwaStatus}</dd></div><div><dt>{siteLanguage==='ko'?'저장된 캐시 버전':'Cached version'}</dt><dd>{pwaVersion}</dd></div><div><dt>{siteLanguage==='ko'?'앱 기준 버전':'App cache target'}</dt><dd>tacloban-static-v4</dd></div></dl><div className="settings-actions"><button type="button" className="btn primary" onClick={checkAndUpdatePwa} disabled={pwaBusy}>{pwaBusy?(siteLanguage==='ko'?'처리 중…':'Working…'):(siteLanguage==='ko'?'최신 버전 확인 및 업데이트':'Check for updates & install')}</button><button type="button" className="btn danger-outline" onClick={clearOfflineData} disabled={pwaBusy}>{siteLanguage==='ko'?'오프라인 데이터 삭제':'Delete offline data'}</button></div>{pwaMessage&&<p className="settings-feedback" role="status">{pwaMessage}</p>}<small className="settings-hint">{siteLanguage==='ko'?'업데이트는 온라인 연결이 필요합니다. 오프라인 데이터를 삭제하면 다음 온라인 방문 전까지 오프라인 접속이 불가능합니다.':'Updating requires internet access. Deleting offline data disables offline access until the next online visit.'}</small></section>}
  </div>
</div>)}
{page==='admin'&&wrap(ui('관리자','Administrator'),'사이트 콘텐츠 관리',!admin?<div className="surface login"><ShieldCheck size={36}/><h2>관리자 로그인</h2><p>현재 0000은 로컬 미리보기용 데모 비밀번호이며 실제 인증이 아닙니다.</p><input type="password" placeholder="데모 비밀번호 0000" value={pw} onChange={e=>setPw(e.target.value)}/><button className="btn primary full" onClick={()=>pw==='0000'?(setAdmin(true),setPw('')):setNote('비밀번호를 확인하세요.')}>로그인</button></div>:<><div className="surface admin-home-editor"><h2>홈 화면 설정</h2><label>홈 제목<input value={heading} onChange={e=>setHeading(e.target.value)}/></label><label>슬로건<input value={slogan} onChange={e=>setSlogan(e.target.value)}/></label><label>출국 날짜<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label>배경 이미지<input type="file" accept="image/*" onChange={e=>{const file=e.target.files?.[0];if(file){const reader=new FileReader();reader.onload=()=>setBg(String(reader.result));reader.readAsDataURL(file)}}}/></label><button className="btn primary" onClick={save}>홈 설정 저장</button></div><AdminPanel value={content} onChange={setContent} notify={setNote} onLogout={()=>setAdmin(false)} siteLanguage={siteLanguage}/></>)}
{note&&<div className="notice">{note}<button onClick={()=>setNote('')}>확인</button></div>}
</main><footer><b>TM<span>·</span></b><p>ONE TEAM · ONE MISSION · ONE HEART</p><small>© {new Date().getFullYear()} TACLOBAN MISSION</small></footer>
<BottomDock page={page} siteLanguage={siteLanguage} onNavigate={go}/>
</div>}
