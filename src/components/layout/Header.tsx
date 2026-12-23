import {Menu,Plane} from 'lucide-react';
import type {Page} from '../../app/navigation';
type Props={onOpenMenu:()=>void;onNavigate:(page:Page)=>void};
export default function Header({onOpenMenu,onNavigate}:Props){return <header className="topbar"><button className="glass-icon" aria-label="메뉴 열기" onClick={onOpenMenu}><Menu/></button><button className="wordmark" onClick={()=>onNavigate('home')}>TM<span>·</span></button><button className="flight-link" onClick={()=>onNavigate('flight')}><Plane size={16}/> 비행 정보</button></header>}
