import {Home,CalendarDays,Backpack,Phone} from 'lucide-react';
import type {Page} from '../../app/navigation';
type Props={page:Page;onNavigate:(page:Page)=>void};
const items=[[Home,'홈','home'],[CalendarDays,'일정','schedule'],[Backpack,'준비물','packing'],[Phone,'긴급','emergency']] as const;
export default function BottomDock({page,onNavigate}:Props){return <nav className="dock" aria-label="빠른 메뉴">{items.map(([Icon,label,id])=><button className={page===id?'on':''} onClick={()=>onNavigate(id)} key={id}><Icon size={19}/><small>{label}</small></button>)}</nav>}
