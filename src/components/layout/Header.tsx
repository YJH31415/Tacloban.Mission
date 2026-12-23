import {Menu,Plane} from 'lucide-react';
import type {Page} from '../../app/navigation';
type Props={onOpenMenu:()=>void;onNavigate:(page:Page)=>void};
export default function Header({onOpenMenu,onNavigate}:Props){return <header className="topbar"><div className="glass-nav"><span className="glass-nav__back" aria-hidden="true"/><button className="glass-icon" aria-label="메뉴 열기" onClick={onOpenMenu}><Menu/></button><button className="wordmark" onClick={()=>onNavigate('home')}>TM<span>·</span></button><button className="flight-link" onClick={()=>onNavigate('flight')}><Plane size={16}/> <span>비행 정보</span></button><span className="glass-nav__shine" aria-hidden="true"/></div></header>}
