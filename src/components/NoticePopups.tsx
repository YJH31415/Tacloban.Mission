import {useEffect,useRef,useState} from 'react';
import type {PointerEvent as ReactPointerEvent} from 'react';
import {Bell,ExternalLink,X,MapPin,CalendarDays,Clock} from 'lucide-react';
import type {NoticeItem} from '../admin/content';
import {translate,type SiteLanguage} from '../i18n';


type Props={notices:NoticeItem[];siteLanguage:SiteLanguage;enabled:boolean;motionEnabled:boolean;onOpenNotice:(id:string)=>void};
type Body={id:string;x:number;y:number;vx:number;vy:number;width:number;height:number;dragging:boolean;lastX:number;lastY:number;lastTime:number};
const HIDDEN_KEY='tm-notice-popups-hidden';
const readIds=(key:string,storage:Storage):string[]=>{try{const value=JSON.parse(storage.getItem(key)||'[]');return Array.isArray(value)?value.filter((x):x is string=>typeof x==='string'):[]}catch{return []}};
const saveIds=(key:string,ids:string[],storage:Storage)=>{try{storage.setItem(key,JSON.stringify(ids))}catch{}};
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
const MAX_SPEED=820;
const RESTITUTION=.78;
const MASS=1;

export default function NoticePopups({notices,siteLanguage,enabled,motionEnabled,onOpenNotice}:Props){
 const [permanentlyHidden,setPermanentlyHidden]=useState<string[]>(()=>readIds(HIDDEN_KEY,localStorage));
 const [sessionDismissed,setSessionDismissed]=useState<string[]>([]);
 const bodies=useRef(new Map<string,Body>());
 const cards=useRef(new Map<string,HTMLElement>());
 const frame=useRef<number|null>(null);
 const openRef=useRef(onOpenNotice);
 const text={tag:translate(siteLanguage,'중요 공지','Important notice'),open:translate(siteLanguage,'공지사항 확인','View notice'),hide:translate(siteLanguage,'다시 보지 않기','Don’t show again'),close:translate(siteLanguage,'닫기','Close'),date:(d:string)=>formatDate(d)};
 useEffect(()=>{openRef.current=onOpenNotice},[onOpenNotice]);
 const formatDate=(value:string)=>{const [y,m,d]=value.slice(0,10).split('-').map(Number);const date=new Date(y,m-1,d);const weekday=siteLanguage==='ko'?['일','월','화','수','목','금','토'][date.getDay()]:siteLanguage==='waray'?['Dominggo','Lunes','Martes','Miyerkules','Huwebes','Biyernes','Sabado'][date.getDay()]:date.toLocaleDateString(siteLanguage==='tl'?'fil-PH':siteLanguage==='ja'?'ja-JP':siteLanguage,{weekday:'short'});if(siteLanguage==='waray')return `${d} ${['Enero','Pebrero','Marso','Abril','Mayo','Hunyo','Hulyo','Agosto','Setyembre','Oktubre','Nobyembre','Disyembre'][m-1]} ${y} (${weekday})`;return date.toLocaleDateString(siteLanguage==='ko'?'ko-KR':siteLanguage==='tl'?'fil-PH':siteLanguage==='ja'?'ja-JP':'en-US',{year:'numeric',month:'short',day:'numeric'})+' ('+weekday+')'};
 const active=enabled?notices.filter(n=>n.published&&n.important&&!permanentlyHidden.includes(n.id)&&!sessionDismissed.includes(n.id)):[];
 const activeKey=active.map(n=>`${n.id}:${n.title}:${n.body}:${n.createdAt}`).join('|');

 useEffect(()=>{
  const width=window.innerWidth,height=window.innerHeight;
  const margin=20,gap=12;
  const activeIds=new Set(active.map(n=>n.id));
  for(const id of bodies.current.keys())if(!activeIds.has(id))bodies.current.delete(id);
  const entries=active.map(notice=>({notice,element:cards.current.get(notice.id)})).filter((entry):entry is {notice:NoticeItem;element:HTMLElement}=>!!entry.element);

  // Keep every surviving body's position and velocity. Only newly added notices
  // receive an initial position; dismissing one card must not reset the others.
  entries.forEach(({notice,element})=>{
   const rect=element.getBoundingClientRect();
   const w=rect.width||Math.min(360,width-32);
   const h=rect.height||180;
   const existing=bodies.current.get(notice.id);
   if(existing){
    existing.width=w;existing.height=h;
    existing.x=clamp(existing.x,0,Math.max(0,width-w));
    existing.y=clamp(existing.y,0,Math.max(0,height-h));
    element.style.left='0px';element.style.top='0px';
    element.style.transform=`translate3d(${existing.x}px,${existing.y}px,0)`;
    return;
   }
   const candidates:{x:number;y:number}[]=[];
   // Try the bottom-right first, then work upward and into adjacent columns.
   for(let col=0;col<Math.max(1,Math.ceil(width/(w+gap)));col++){
    const x=clamp(width-margin-w-col*(w+gap),margin,Math.max(margin,width-w-margin));
    for(let row=0;row<Math.max(1,Math.ceil(height/(h+gap)));row++){
     candidates.push({x,y:clamp(height-margin-h-row*(h+gap),margin,Math.max(margin,height-h-margin))});
    }
   }
   const overlaps=(candidate:{x:number;y:number})=>[...bodies.current.values()].some(other=>
    candidate.x<other.x+other.width+gap&&candidate.x+w+gap>other.x&&
    candidate.y<other.y+other.height+gap&&candidate.y+h+gap>other.y
   );
   const position=candidates.find(candidate=>!overlaps(candidate))||candidates[candidates.length-1]||{x:margin,y:margin};
   const index=bodies.current.size;
   const body:Body={id:notice.id,x:position.x,y:position.y,vx:(index%2===0?1:-1)*(18+index%3*5),vy:(index%2===0?-1:1)*(13+index%4*4),width:w,height:h,dragging:false,lastX:0,lastY:0,lastTime:0};
   bodies.current.set(notice.id,body);
   element.style.left='0px';element.style.top='0px';
   element.style.transform=`translate3d(${body.x}px,${body.y}px,0)`;
  });

  if(!motionEnabled){
   const layoutStatic=()=>{let right=window.innerWidth-margin,bottom=window.innerHeight-margin,columnWidth=0;entries.forEach(({notice,element})=>{const body=bodies.current.get(notice.id);if(!body)return;if(bottom-body.height<margin){right-=columnWidth+gap;columnWidth=0;bottom=window.innerHeight-margin;}body.x=clamp(right-body.width,margin,Math.max(margin,window.innerWidth-body.width-margin));body.y=clamp(bottom-body.height,margin,Math.max(margin,window.innerHeight-body.height-margin));body.vx=0;body.vy=0;body.dragging=false;element.style.left='0px';element.style.top='0px';element.style.transform=`translate3d(${body.x}px,${body.y}px,0)`;bottom=body.y-gap;columnWidth=Math.max(columnWidth,body.width)});};
   layoutStatic();window.addEventListener('resize',layoutStatic);return()=>window.removeEventListener('resize',layoutStatic);
  }
  const updateElement=(body:Body)=>{const el=cards.current.get(body.id);if(el)el.style.transform=`translate3d(${body.x}px,${body.y}px,0)`};
  let previous=performance.now();
  let alive=true;
  const wall=(body:Body)=>{
   const maxX=Math.max(0,window.innerWidth-body.width),maxY=Math.max(0,window.innerHeight-body.height);
   if(body.x<0){body.x=0;body.vx=Math.abs(body.vx)*RESTITUTION}
   else if(body.x>maxX){body.x=maxX;body.vx=-Math.abs(body.vx)*RESTITUTION}
   if(body.y<0){body.y=0;body.vy=Math.abs(body.vy)*RESTITUTION}
   else if(body.y>maxY){body.y=maxY;body.vy=-Math.abs(body.vy)*RESTITUTION}
  };
  const collide=(a:Body,b:Body)=>{
   const overlapX=Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x);
   const overlapY=Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y);
   if(overlapX<=0||overlapY<=0)return;
   let nx=0,ny=0,penetration=0;
   const acx=a.x+a.width/2,acy=a.y+a.height/2,bcx=b.x+b.width/2,bcy=b.y+b.height/2;
   if(overlapX<overlapY){nx=bcx>=acx?1:-1;penetration=overlapX}
   else{ny=bcy>=acy?1:-1;penetration=overlapY}
   const invA=a.dragging?0:1/MASS,invB=b.dragging?0:1/MASS,total=invA+invB;
   if(total===0)return;
   const relative=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
   if(relative<0){
    const impulse=-(1+RESTITUTION)*relative/total;
    a.vx-=impulse*invA*nx;a.vy-=impulse*invA*ny;
    b.vx+=impulse*invB*nx;b.vy+=impulse*invB*ny;
   }
   const correction=Math.max(penetration-.5,0)*.82/total;
   a.x-=correction*invA*nx;a.y-=correction*invA*ny;
   b.x+=correction*invB*nx;b.y+=correction*invB*ny;
  };
  const tick=(now:number)=>{
   if(!alive)return;
   const elapsed=Math.min(.032,Math.max(.001,(now-previous)/1000));previous=now;
   const all=[...bodies.current.values()];
   const fastest=Math.max(0,...all.map(b=>Math.hypot(b.vx,b.vy)));
   const steps=clamp(Math.ceil(fastest*elapsed/7),1,8);
   const dt=elapsed/steps;
   for(let step=0;step<steps;step++){
    for(const body of all){if(!body.dragging){body.x+=body.vx*dt;body.y+=body.vy*dt}}
    for(let pass=0;pass<3;pass++){
     for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)collide(all[i],all[j]);
     all.forEach(wall);
    }
   }
   all.forEach(body=>{
    if(!body.dragging){
     const damping=Math.pow(.994,elapsed*60);
     body.vx*=damping;body.vy*=damping;
     const speed=Math.hypot(body.vx,body.vy);
     if(speed>MAX_SPEED){body.vx=body.vx/speed*MAX_SPEED;body.vy=body.vy/speed*MAX_SPEED}
    }
    updateElement(body);
   });
   frame.current=requestAnimationFrame(tick);
  };
  frame.current=requestAnimationFrame(tick);
  const resize=()=>{bodies.current.forEach(body=>{body.x=clamp(body.x,0,Math.max(0,window.innerWidth-body.width));body.y=clamp(body.y,0,Math.max(0,window.innerHeight-body.height));updateElement(body)})};
  window.addEventListener('resize',resize);
  return()=>{alive=false;if(frame.current!==null)cancelAnimationFrame(frame.current);window.removeEventListener('resize',resize)};
 },[activeKey,active.length,motionEnabled]);
 const dismiss=(id:string)=>{setSessionDismissed(current=>current.includes(id)?current:[...current,id]);bodies.current.delete(id)};
 const hideForever=(id:string)=>{const next=[...permanentlyHidden,id];setPermanentlyHidden(next);saveIds(HIDDEN_KEY,next,localStorage);bodies.current.delete(id)};
 const startDrag=(event:ReactPointerEvent<HTMLElement>,id:string)=>{
  if(!motionEnabled)return;
  if((event.target as HTMLElement).closest('button,a'))return;
  const body=bodies.current.get(id);if(!body)return;
  event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);
  body.dragging=true;body.lastX=event.clientX;body.lastY=event.clientY;body.lastTime=performance.now();body.vx=0;body.vy=0;
  (event.currentTarget as HTMLElement).dataset.dragging='true';
 };
 const moveDrag=(event:ReactPointerEvent<HTMLElement>,id:string)=>{
  if(!motionEnabled)return;
  const body=bodies.current.get(id);if(!body?.dragging)return;
  const now=performance.now(),dt=Math.max(.008,(now-body.lastTime)/1000);
  const dx=event.clientX-body.lastX,dy=event.clientY-body.lastY;
  body.x=clamp(body.x+dx,0,Math.max(0,window.innerWidth-body.width));
  body.y=clamp(body.y+dy,0,Math.max(0,window.innerHeight-body.height));
  body.vx=clamp(dx/dt,-MAX_SPEED,MAX_SPEED);body.vy=clamp(dy/dt,-MAX_SPEED,MAX_SPEED);
  body.lastX=event.clientX;body.lastY=event.clientY;body.lastTime=now;
 };
 const endDrag=(event:ReactPointerEvent<HTMLElement>,id:string)=>{
  if(!motionEnabled)return;
  const body=bodies.current.get(id);if(!body)return;
  body.dragging=false;
  if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
  delete (event.currentTarget as HTMLElement).dataset.dragging;
 };
 if(active.length===0)return null;
 return <div className="notice-physics-layer" aria-label={text.tag}>
  {active.map(notice=><article key={notice.id} ref={el=>{if(el)cards.current.set(notice.id,el);else cards.current.delete(notice.id)}} className={'notice-float-card '+(!motionEnabled?'is-static':'')} onPointerDown={e=>startDrag(e,notice.id)} onPointerMove={e=>moveDrag(e,notice.id)} onPointerUp={e=>endDrag(e,notice.id)} onPointerCancel={e=>endDrag(e,notice.id)} aria-label={notice.title}>
   <div className="notice-float-heading"><span className="notice-float-icon"><Bell size={16}/></span><span className="notice-float-label">{text.tag}</span><time dateTime={notice.createdAt}>{text.date(notice.createdAt)}</time><button type="button" className="notice-float-close" aria-label={text.close} title={text.close} onPointerDown={e=>e.stopPropagation()} onClick={()=>dismiss(notice.id)}><X size={16}/></button></div>
   <h3>{notice.title}</h3>
   <p>{notice.body.length>150?notice.body.slice(0,150)+'…':notice.body}</p>
   {notice.placeEnabled&&notice.place?.name&&<div className="notice-float-meta"><MapPin size={13}/><span>{notice.place.name}</span></div>}
   {notice.dateEnabled&&notice.timeEnabled&&notice.scheduleType!=='daily'&&notice.startDate&&notice.endDate&&notice.startTime&&notice.endTime?<div className="notice-float-meta"><CalendarDays size={13}/><span>{formatDate(notice.startDate)+' '+notice.startTime+' – '+formatDate(notice.endDate)+' '+notice.endTime}</span></div>:<>{notice.dateEnabled&&notice.startDate&&notice.endDate&&<div className="notice-float-meta"><CalendarDays size={13}/><span>{notice.startDate===notice.endDate?formatDate(notice.startDate):(new Date(notice.startDate+'T00:00:00').toLocaleDateString(siteLanguage==='ko'?'ko-KR':'en-US')+' – '+formatDate(notice.endDate))}</span></div>}
   {notice.timeEnabled&&notice.startTime&&notice.endTime&&<div className="notice-float-meta"><Clock size={13}/><span>{(notice.scheduleType==='daily'?translate(siteLanguage,'매일 ','Daily '):'')+notice.startTime+' – '+notice.endTime}</span></div>}</>}
   <div className="notice-float-actions"><button type="button" className="notice-float-open" onPointerDown={e=>e.stopPropagation()} onClick={()=>openRef.current(notice.id)}>{text.open}<ExternalLink size={13}/></button><button type="button" className="notice-float-hide" onPointerDown={e=>e.stopPropagation()} onClick={()=>hideForever(notice.id)}>{text.hide}</button></div>
  </article>)}
 </div>;
}
