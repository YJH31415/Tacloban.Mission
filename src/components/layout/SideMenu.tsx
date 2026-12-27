import {useState} from 'react';
import {ArrowRight,X,Settings} from 'lucide-react';
import {menus,type Page} from '../../app/navigation';
import {navigationLabel,translate as t,type SiteLanguage} from '../../i18n';
type Props={page:Page;onNavigate:(page:Page)=>void;onClose:()=>void;siteLanguage:SiteLanguage};
const EXIT_DURATION=380;
export default function SideMenu({page,onNavigate,onClose,siteLanguage}:Props){
  const [closing,setClosing]=useState(false);
  const closeThen=(action:()=>void)=>{if(closing)return;setClosing(true);window.setTimeout(action,EXIT_DURATION)};
  return <div className={'scrim'+(closing?' drawer-closing':'')} onClick={()=>closeThen(onClose)}>
    <aside className="drawer glass-drawer" aria-label={t(siteLanguage,'주 메뉴','Main menu')} onClick={e=>e.stopPropagation()}>
      <div className="glass-drawer__inner"><div className="drawer-head">
        <button type="button" className="drawer-settings" aria-label={t(siteLanguage,'설정','Settings')} title={t(siteLanguage,'설정','Settings')} onClick={()=>closeThen(()=>onNavigate('settings'))}><Settings size={16}/></button><div className="drawer-brand"><span className="eyebrow">MISSION MENU</span><h2>Tacloban</h2><small className="drawer-subtitle">ONE TEAM · ONE MISSION</small></div>
        <button className="glass-icon dark" aria-label={t(siteLanguage,'메뉴 닫기','Close menu')} onClick={()=>closeThen(onClose)}><X/></button>
      </div><div className="drawer-list">{menus.map(([id,,Icon],i)=><button className={'nav '+(page===id?'active':'')+(i===0?' urgent':'')} key={id} onClick={()=>closeThen(()=>onNavigate(id))}><Icon size={18}/>{navigationLabel(siteLanguage,id)}<ArrowRight size={14}/></button>)}</div><small className="drawer-foot">TACLOBAN · LEYTE · PHILIPPINES</small></div>
    </aside>
  </div>
}