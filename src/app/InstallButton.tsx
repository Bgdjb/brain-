import {useEffect,useState} from 'react';
import {Download,Smartphone,MonitorDown} from 'lucide-react';
import {useSettings} from '../../stores/settings';
type PromptEvent=Event&{prompt:()=>Promise<void>;userChoice:Promise<{outcome:'accepted'|'dismissed';platform:string}>};
export function InstallButton(){
 const lang=useSettings(s=>s.lang),ar=lang==='ar';
 const [promptEvent,setPromptEvent]=useState<PromptEvent|null>(null),[installed,setInstalled]=useState(false),[help,setHelp]=useState(false);
 useEffect(()=>{setInstalled(window.matchMedia('(display-mode: standalone)').matches);const onPrompt=(e:Event)=>{e.preventDefault();setPromptEvent(e as PromptEvent)};const onInstall=()=>{setInstalled(true);setPromptEvent(null);setHelp(false)};window.addEventListener('beforeinstallprompt',onPrompt);window.addEventListener('appinstalled',onInstall);return()=>{window.removeEventListener('beforeinstallprompt',onPrompt);window.removeEventListener('appinstalled',onInstall)}},[]);
 async function install(){if(!promptEvent){setHelp(v=>!v);return}await promptEvent.prompt();const result=await promptEvent.userChoice;if(result.outcome==='accepted')setPromptEvent(null)}
 if(installed)return <span className="memo-installed"><Smartphone size={15}/>{ar?'MEMO مثبت':'MEMO installed'}</span>;
 return <div className="memo-install-wrap"><button type="button" className="memo-install-button" onClick={install}>{promptEvent?<Download size={16}/>:<MonitorDown size={16}/>}<span>{ar?'تثبيت MEMO كتطبيق':'Install MEMO app'}</span></button>{help&&<div className="memo-install-help">{ar?'على أندرويد: افتح قائمة Chrome ⋮ ثم اختر تثبيت التطبيق أو إضافة إلى الشاشة الرئيسية. على الكمبيوتر: استخدم أيقونة التثبيت بجانب شريط العنوان في Chrome أو Edge.':'Android: open Chrome ⋮ and choose Install app or Add to Home screen. Desktop: use the install icon in Chrome or Edge’s address bar.'}</div>}</div>;
}
