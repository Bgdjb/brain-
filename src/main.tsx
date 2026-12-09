import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './app/App';
import './styles/global.css';

class MemoErrorBoundary extends React.Component<React.PropsWithChildren, { failed: boolean; message: string }> {
  state = { failed: false, message: '' };
  static getDerivedStateFromError(error: Error) { return { failed: true, message: error?.message || 'Unknown interface error' }; }
  componentDidCatch(error: Error) { console.error('MEMO render error:', error); }
  render() {
    if (this.state.failed) return <main dir="rtl" style={{minHeight:'100vh',display:'grid',placeItems:'center',padding:24,background:'#0b1530',color:'#fff',fontFamily:'system-ui'}}>
      <section style={{maxWidth:520,textAlign:'center',padding:28,borderRadius:22,background:'#172344',border:'1px solid #39466d'}}>
        <div style={{fontSize:42}}>✦</div><h1>MEMO محتاج إعادة تحميل</h1>
        <p style={{lineHeight:1.9,color:'#cbd5e1'}}>حصل خطأ أثناء تشغيل الواجهة. بيانات المذاكرة المحلية لم يتم حذفها.</p>
        <button onClick={()=>window.location.reload()} style={{padding:'12px 20px',border:0,borderRadius:12,background:'#7c6cf0',color:'#fff',fontWeight:800}}>إعادة تحميل التطبيق</button>
        <p style={{fontSize:11,color:'#94a3b8',direction:'ltr',overflowWrap:'anywhere'}}>{this.state.message}</p>
      </section></main>;
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><MemoErrorBoundary><App /></MemoErrorBoundary></React.StrictMode>
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { updateViaCache: 'none' }).then(registration => {
      void registration.update();
      window.addEventListener('focus', () => void registration.update());
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void registration.update();
      });
    }).catch(() => {});
  });
}
