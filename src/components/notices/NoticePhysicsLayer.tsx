import {useCallback,useEffect,useRef,useState} from 'react';
import {X,EyeOff,Bell,MapPin,CalendarDays,Clock} from 'lucide-react';
import type {NoticeItem} from '../../admin/content';

type Popup={id:string;notice:NoticeItem;x:number;y:number;vx:number;vy:number;w:number;h:number;dragging:boolean;mass:number;lastX:number;lastY:number;lastT:number};
type Props={notices:NoticeItem[];language:'ko'|'en'|'waray'};
const STORAGE_KEY='tm-hidden-home-notices';
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));

export default function NoticePhysicsLayer({notices,language}:Props){
 const [hidden,setHidden]=useState<string[]>(()=>{try{return JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]')}catch{return[]}});
 const [dismissed,setDismissed]=useState<string[]>([]);
 const [items,setItems]=useState<Popup[]>([]);
 const [bounds,setBounds]=useState({w:window.innerWidth,h:window.innerHeight});
 const itemsRef=useRef<Popup[]>([]);
 const frameRef=useRef(0);
 const lastFrame=useRef(0);
 const dragMoved=useRef<Record<string,boolean>>({});
 const tx=(ko:string,en:string,waray:string)=>language==='ko'?ko:language==='waray'?waray:en;
 const active=notices.filter(n=>n.published&&n.important&&!hidden.includes(n.id)&&!dismissed.includes(n.id));
 const sync=(next:Popup[])=>{itemsRef.current=next;setItems(next.map(p=>({...p})))};

 useEffect(()=>{
  const resize=()=>{const w=window.innerWidth,h=window.innerHeight;setBounds({w,h});const next=itemsRef.current.map(p=>({...p,x:clamp(p.x,8,Math.max(8,w-p.w-8)),y:clamp(p.y,78,Math.max(78,h-p.h-12))}));sync(next)};
  window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize);
 },[]);

 useEffect(()=>{
  const activeIds=new Set(active.map(n=>n.id));
  const current=itemsRef.current.filter(p=>activeIds.has(p.id));
  const known=new Set(current.map(p=>p.id));
  const fresh=active.filter(n=>!known.has(n.id));
  if(current.length===itemsRef.current.length&&!fresh.length)return;
  const w=window.innerWidth,h=window.innerHeight;
  const next=[...current];
  fresh.forEach((notice,index)=>{
   const width=Math.min(320,w-28),extraRows=Number(!!(notice.locationEnabled&&notice.locationName))+Number(!!(notice.dateEnabled&&notice.startDate&&notice.endDate))+Number(!!(notice.timeEnabled&&notice.startTime&&notice.endTime)),height=Math.min(250,Math.max(160,112+Math.min(notice.body.length,100)*.65+extraRows*20));
   let x=Math.max(14,w-width-24-(index%2)*18),y=Math.max(82,h-height-26-Math.floor(index/2)*(height+14));
   for(let tries=0;tries<24;tries++){
    const overlap=next.some(p=>x<p.x+p.w+12&&x+width+12>p.x&&y<p.y+p.h+12&&y+height+12>p.y);
    if(!overlap)break;
    x=Math.max(12,x-width-18);if(x<12){x=Math.max(12,w-width-20);y=Math.max(82,y-height-18)}
   }
   next.push({id:notice.id,notice,x,y,vx:(Math.random()-.5)*90,vy:-35-Math.random()*45,w:width,h:height,dragging:false,mass:Math.max(1,width*height/45000),lastX:x,lastY:y,lastT:0});
  });
  sync(next);
 },[notices,hidden,dismissed]);

 const remove=(id:string)=>sync(itemsRef.current.filter(p=>p.id!==id));
 const hideForever=(id:string)=>{const next=[...hidden,id];setHidden(next);localStorage.setItem(STORAGE_KEY,JSON.stringify(next));remove(id)};
 const fling=(id:string)=>{sync(itemsRef.current.map(p=>p.id===id?{...p,vx:(Math.random()>.5?1:-1)*(260+Math.random()*180),vy:-260-Math.random()*180}:p))};
 const startDrag=(id:string,e:React.PointerEvent<HTMLDivElement>)=>{
  if((e.target as HTMLElement).closest('button'))return;
  const p=itemsRef.current.find(v=>v.id===id);if(!p)return;
  dragMoved.current[id]=false;
  (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
  sync(itemsRef.current.map(v=>v.id===id?{...v,dragging:true,lastX:e.clientX-p.x,lastY:e.clientY-p.y,lastT:performance.now(),vx:0,vy:0}:v));
 };
 const moveDrag=(id:string,e:React.PointerEvent<HTMLDivElement>)=>{
  const p=itemsRef.current.find(v=>v.id===id&&v.dragging);if(!p)return;
  dragMoved.current[id]=true;
  const x=clamp(e.clientX-p.lastX,0,bounds.w-p.w),y=clamp(e.clientY-p.lastY,68,bounds.h-p.h);
  const dt=Math.max(1,performance.now()-p.lastT);
  sync(itemsRef.current.map(v=>v.id===id?{...v,x,y,vx:clamp((x-v.x)/dt*1000,-900,900),vy:clamp((y-v.y)/dt*1000,-900,900),lastT:performance.now()}:v));
 };
 const endDrag=(id:string)=>sync(itemsRef.current.map(p=>p.id===id?{...p,dragging:false}:p));

 const simulate=useCallback((now:number)=>{
  if(!lastFrame.current)lastFrame.current=now;
  const dt=Math.min((now-lastFrame.current)/1000,.032);lastFrame.current=now;
  const next=itemsRef.current.map(p=>({...p}));
  for(let i=0;i<next.length;i++){
   const p=next[i];if(p.dragging)continue;
   p.vy+=110*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
   const maxX=Math.max(0,bounds.w-p.w),maxY=Math.max(68,bounds.h-p.h);
   if(p.x<0){p.x=0;p.vx=Math.abs(p.vx)*.88}
   if(p.x>maxX){p.x=maxX;p.vx=-Math.abs(p.vx)*.88}
   if(p.y<68){p.y=68;p.vy=Math.abs(p.vy)*.88}
   if(p.y>maxY){p.y=maxY;p.vy=-Math.abs(p.vy)*.88}
   p.vx*=Math.pow(.994,dt*60);p.vy*=Math.pow(.994,dt*60);
  }
  for(let i=0;i<next.length;i++)for(let j=i+1;j<next.length;j++){
   const a=next[i],b=next[j];
   const dx=(b.x+b.w/2)-(a.x+a.w/2),dy=(b.y+b.h/2)-(a.y+a.h/2);
   const ox=(a.w+b.w)/2-Math.abs(dx),oy=(a.h+b.h)/2-Math.abs(dy);
   if(ox<=0||oy<=0)continue;
   let nx=0,ny=0,penetration=0;
   if(ox<oy){nx=dx>=0?1:-1;penetration=ox}else{ny=dy>=0?1:-1;penetration=oy}
   const invA=a.dragging?0:1/a.mass,invB=b.dragging?0:1/b.mass,total=invA+invB;
   if(total===0)continue;
   const correction=Math.max(0,penetration-.2)*.82/total;
   a.x-=nx*correction*invA;a.y-=ny*correction*invA;
   b.x+=nx*correction*invB;b.y+=ny*correction*invB;
   const rvx=b.vx-a.vx,rvy=b.vy-a.vy,along=rvx*nx+rvy*ny;
   if(along<0){const impulse=-(1.72*along)/total;
    if(!a.dragging){a.vx-=impulse*invA*nx;a.vy-=impulse*invA*ny}
    if(!b.dragging){b.vx+=impulse*invB*nx;b.vy+=impulse*invB*ny}
   }
  }
  sync(next);
  frameRef.current=requestAnimationFrame(simulate);
 },[bounds]);
 useEffect(()=>{frameRef.current=requestAnimationFrame(simulate);return()=>{cancelAnimationFrame(frameRef.current);lastFrame.current=0}},[simulate]);

 if(!active.length&&!items.length)return null;
 return <div className="notice-physics-layer" aria-label={tx('중요 공지 팝업','Important notice popups','Importante nga mga pahibaro')}>
  {items.map(p=><div key={p.id} className={'notice-physics-popup'+(p.dragging?' is-dragging':'')} style={{transform:`translate3d(${p.x}px,${p.y}px,0)`,width:p.w,minHeight:p.h}} onPointerDown={e=>startDrag(p.id,e)} onPointerMove={e=>moveDrag(p.id,e)} onPointerUp={()=>endDrag(p.id)} onPointerCancel={()=>endDrag(p.id)} onClick={()=>{if(!dragMoved.current[p.id])fling(p.id);dragMoved.current[p.id]=false}}>
   <div className="notice-physics-head"><span><Bell size={13}/>{tx('중요 공지','IMPORTANT','Importante nga pahibaro')}</span><button type="button" aria-label={tx('닫기','Close','Isira')} onClick={()=>remove(p.id)}><X size={15}/></button></div>
   <strong>{p.notice.title}</strong><p>{p.notice.body}</p>
   {(p.notice.locationEnabled||p.notice.dateEnabled||p.notice.timeEnabled)&&<div className="notice-physics-info">{p.notice.locationEnabled&&p.notice.locationName&&<span><MapPin size={12}/>{p.notice.locationName}</span>}{p.notice.dateEnabled&&p.notice.startDate&&p.notice.endDate&&<span><CalendarDays size={12}/>{new Date(p.notice.startDate+'T00:00:00').toLocaleDateString(language==='ko'?'ko-KR':'en-US')}{p.notice.endDate!==p.notice.startDate?' – '+new Date(p.notice.endDate+'T00:00:00').toLocaleDateString(language==='ko'?'ko-KR':'en-US'):''}</span>}{p.notice.timeEnabled&&p.notice.startTime&&p.notice.endTime&&<span><Clock size={12}/>{p.notice.startTime} – {p.notice.endTime}</span>}</div>}
   <div className="notice-physics-foot"><span>{tx('클릭하거나 드래그해 보세요','Click or drag me','I-click o guyura ako')}</span><button type="button" onClick={()=>hideForever(p.id)}><EyeOff size={12}/>{tx('다시 보지 않기','Don’t show again','Ayaw na ipakita utro')}</button></div>
  </div>)}
 </div>;
}
