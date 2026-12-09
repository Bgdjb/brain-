import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Home, Users, BookOpen, Layers, Settings, ListTodo, CalendarDays, Timer, BarChart3, UsersRound, GraduationCap, Wallet, CalendarRange, FileText, Palette, Languages, Menu, X, Image as ImageIcon } from 'lucide-react';
import { useT, type Key } from '../utils/i18n';
import { useSettings } from '../stores/settings';
import { InstallButton } from './InstallButton';
const items: { to:string; key:Key; icon:typeof Home }[] = [
 {to:'/',key:'home',icon:Home},{to:'/study',key:'study',icon:BookOpen},{to:'/tasks',key:'tasks',icon:ListTodo},
 {to:'/cards',key:'cards',icon:Layers},{to:'/planner',key:'planner',icon:CalendarDays},{to:'/focus',key:'focus',icon:Timer},
 {to:'/analytics',key:'analytics',icon:BarChart3},{to:'/teacher',key:'teacher',icon:Users},{to:'/groups',key:'groups',icon:UsersRound},
 {to:'/exams',key:'exams',icon:GraduationCap},{to:'/calendar',key:'calendar',icon:CalendarRange},{to:'/reports',key:'reports',icon:FileText},
 {to:'/finance',key:'finance',icon:Wallet},{to:'/creative',key:'creative',icon:Palette},{to:'/photoshop',key:'photoshop',icon:ImageIcon},{to:'/settings',key:'settings',icon:Settings},
];
export function Layout(){
 const t=useT();const {lang,setLang}=useSettings();const [menuOpen,setMenuOpen]=useState(false);
 const link=({to,key,icon:Icon}:{to:string;key:Key;icon:typeof Home})=><NavLink key={to} to={to} end={to==='/'} onClick={()=>setMenuOpen(false)} className={({isActive})=>'nav-link'+(isActive?' active':'')}><Icon size={19} aria-hidden/><span>{t(key)}</span></NavLink>;
 return <div className="shell"><nav className={'nav'+(menuOpen?' menu-open':'')} aria-label="Main">
  <div className="brand">MEMO <small>LEARN · FOCUS · GROW</small></div>
  <div className="nav-primary">{items.slice(0,5).map(item=>link(item))}</div>
  <div className="nav-extra">{items.slice(5).map(item=>link(item))}</div>
  <button className="nav-more" onClick={()=>setMenuOpen(v=>!v)} aria-expanded={menuOpen}>{menuOpen?<X size={19}/>:<Menu size={19}/>}<span>{menuOpen?'إغلاق القائمة':'كل القوائم'}</span></button>
  <button className="language-switch" onClick={()=>setLang(lang==='ar'?'en':'ar')}><Languages size={18}/><span>{lang==='ar'?'English':'العربية'}</span></button><InstallButton/>
 </nav><main className="main"><Outlet/></main></div>;
}
