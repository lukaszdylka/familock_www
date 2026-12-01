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
    if(/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)||(/Macintosh/i.test(ua)&&navigator.maxTouchPoints>1))return 'tablet';
    if(navigator.userAgentData?.mobile||/Mobile|iPhone|iPod|Android|Windows Phone/i.test(ua))return 'mobile';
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
  let viewed=false;
  window.AdwentStats={
    view(){if(viewed)return;viewed=true;send('view',0);},
    open(day){send('open',day);},
    solved(day){send('solved',day);}
  };
})();
