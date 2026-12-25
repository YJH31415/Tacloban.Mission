import {useState} from 'react';
import {ArrowRight,X,Settings} from 'lucide-react';
import {menus,type Page} from '../../app/navigation';
type Props={page:Page;onNavigate:(page:Page)=>void;onClose:()=>void;siteLanguage:'ko'|'en'|'waray'};
const EXIT_DURATION=380;
const labels:Record<Page,string>={emergency:'Mga kontak ha emerhensya',home:'Balay',weather:'Panahon',notices:'Mga pahibaro',details:'Detalye han misyon',apply:'Aplikasyon',flight:'Impormasyon han biyahe',about:'Mahitungod han Tacloban',schedule:'Eskedyul',packing:'Mga kinahanglan dad-on',language:'Pag-aram hin pinulongan',qa:'Mga pakiana',gallery:'Mga retrato han misyon',music:'Mga kanta han pagdayaw',admin:'Administrador',settings:'Mga setting'};
export default function SideMenu({page,onNavigate,onClose,siteLanguage}:Props){
  const [closing,setClosing]=useState(false);
  const closeThen=(action:()=>void)=>{if(closing)return;setClosing(true);window.setTimeout(action,EXIT_DURATION)};
  return <div className={'scrim'+(closing?' drawer-closing':'')} onClick={()=>closeThen(onClose)}>
    <aside className="drawer glass-drawer" aria-label={siteLanguage==='ko'?'주 메뉴':siteLanguage==='waray'?'Panguna nga menu':'Main menu'} onClick={e=>e.stopPropagation()}>
      <div className="glass-drawer__inner"><div className="drawer-head">
        <button type="button" className="drawer-settings" aria-label={siteLanguage==='ko'?'설정':siteLanguage==='waray'?'Mga setting':'Settings'} title={siteLanguage==='ko'?'설정':'Settings'} onClick={()=>closeThen(()=>onNavigate('settings'))}><Settings size={16}/></button><div className="drawer-brand"><span className="eyebrow">MISSION MENU</span><h2>Tacloban</h2><small className="drawer-subtitle">ONE TEAM · ONE MISSION</small></div>
        <button className="glass-icon dark" aria-label={siteLanguage==='ko'?'메뉴 닫기':siteLanguage==='waray'?'Sirad-i an menu':'Close menu'} onClick={()=>closeThen(onClose)}><X/></button>
      </div><div className="drawer-list">{menus.map(([id,label,Icon],i)=><button className={'nav '+(page===id?'active':'')+(i===0?' urgent':'')} key={id} onClick={()=>closeThen(()=>onNavigate(id))}><Icon size={18}/>{siteLanguage==='ko'?label:labels[id]}<ArrowRight size={14}/></button>)}</div><small className="drawer-foot">TACLOBAN · LEYTE · PHILIPPINES</small></div>
    </aside>
  </div>
}