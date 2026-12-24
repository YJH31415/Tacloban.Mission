import {useState} from 'react';
import {ArrowRight,X,Settings} from 'lucide-react';
import {menus,type Page} from '../../app/navigation';
type Props={page:Page;onNavigate:(page:Page)=>void;onClose:()=>void};
const EXIT_DURATION=380;
export default function SideMenu({page,onNavigate,onClose}:Props){
  const [closing,setClosing]=useState(false);
  const closeThen=(action:()=>void)=>{
    if(closing)return;
    setClosing(true);
    window.setTimeout(action,EXIT_DURATION);
  };
  return <div className={'scrim'+(closing?' drawer-closing':'')} onClick={()=>closeThen(onClose)}>
    <aside className="drawer glass-drawer" aria-label="주 메뉴" onClick={e=>e.stopPropagation()}>
      <div className="glass-drawer__inner">
        <div className="drawer-head">
          <button type="button" className="drawer-settings" aria-label="설정" title="설정" onClick={()=>closeThen(()=>onNavigate('settings'))}><Settings size={16}/></button><div className="drawer-brand"><span className="eyebrow">MISSION MENU</span><h2>Tacloban</h2><small className="drawer-subtitle">ONE TEAM · ONE MISSION</small></div>
          <button className="glass-icon dark" aria-label="메뉴 닫기" onClick={()=>closeThen(onClose)}><X/></button>
        </div>
        <div className="drawer-list">{menus.map(([id,label,Icon],i)=><button className={'nav '+(page===id?'active':'')+(i===0?' urgent':'')} key={id} onClick={()=>closeThen(()=>onNavigate(id))}><Icon size={18}/>{label}<ArrowRight size={14}/></button>)}</div>
        <small className="drawer-foot">TACLOBAN · LEYTE · PHILIPPINES</small>
      </div>
    </aside>
  </div>
}