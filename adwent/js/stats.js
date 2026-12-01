(function(){
  'use strict';
  const ENDPOINT='https://manager.familock.pl/api/adwent/metrics';
  const HOSTS=['familock.pl','www.familock.pl'];
  function optedOut(){
    if(navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||window.doNotTrack==='1')return true;
    try{
      const c=JSON.parse(localStorage.getItem('familock_cookie_consent_v6')||'null');
      return c?.version===6&&c.analytics===false&&Date.now()-Date.parse(c.updatedAt)<180*86400000;
    }catch{return false;}
  }
  function source(){
    const match=(s,domain)=>s===domain||s.endsWith('.'+domain);
    const classify=s=>{
      if(['fb','facebook','fb.com','fb.me','meta'].includes(s)||match(s,'facebook.com'))return 'facebook';
      if(['ig','instagram'].includes(s)||match(s,'instagram.com'))return 'instagram';
      if(s==='google'||/(^|\.)google\.[a-z.]+$/.test(s))return 'google';
      if(match(s,'familock.pl'))return 'internal';
      return '';
    };
    const utm=new URLSearchParams(location.search).get('utm_source');
    if(utm)return classify(utm.trim().toLowerCase())||'other';
    if(!document.referrer)return 'direct';
    try{return classify(new URL(document.referrer).hostname.toLowerCase())||'other';}catch{return 'other';}
  }
  function device(){
    const ua=navigator.userAgent||'';
    if(/iPad|Tablet/i.test(ua)||(/Macintosh/i.test(ua)&&navigator.maxTouchPoints>1))return 'tablet';
    if(navigator.userAgentData?.mobile||/Mobile|iPhone|iPod|Windows Phone/i.test(ua))return 'mobile';
    // Instagram's user agent can contain a second Android token AFTER Mobile.
    // Test the whole string first; use coarse screen size for ambiguous Android devices.
    if(/Android/i.test(ua)){
      const narrow=Math.min(Number(window.screen?.width)||Infinity,Number(window.screen?.height)||Infinity)<600;
      return narrow?'mobile':'tablet';
    }
    return ua?'desktop':'other';
  }
  function send(event,day){
    try{
      if(location.protocol!=='https:'||!HOSTS.includes(location.hostname)||!/^\/adwent\/?(?:index\.html)?$/.test(location.pathname)||optedOut())return;
      const payload={event,day};
      if(event==='view'){payload.source=source();payload.device=device();}
      fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(payload),keepalive:true,credentials:'omit',referrerPolicy:'no-referrer',mode:'cors'}).catch(()=>{});
    }catch{}
  }
  let viewed=false,waiting=false;
  function view(){
    if(viewed)return;
    // Do not count links prerendered or opened in the background until visible.
    if(document.prerendering||document.visibilityState==='hidden'){
      if(!waiting){
        waiting=true;
        document.addEventListener('visibilitychange',view);
        document.addEventListener('prerenderingchange',view);
      }
      return;
    }
    viewed=true;
    if(waiting){
      document.removeEventListener('visibilitychange',view);
      document.removeEventListener('prerenderingchange',view);
    }
    send('view',0);
  }
  window.AdwentStats={
    view,
    open(day){send('open',day);},
    solved(day){send('solved',day);}
  };
})();
