/* Prayer alert controls and a local schedule based on the displayed prayer times. */
const PrayerAlerts = (() => {
 const bridge=window.HayatiPrayer;
 const modeKey='hayati.alerts.v1', lastKey='hayati.alerts.last.v1';
 const files=['3-adhan.mp3','4-adhan_fajr.mp3'];
 let mode='off', preview=null, timer=0, plan=null, planId='', sentId='', deciding=false;
 let audioStatus='';
 const modes=['off','silent','adhan'];
 try{const m=localStorage.getItem(modeKey);if(modes.includes(m))mode=m}catch(e){}
 function dateParts(now,loc) {
  if(loc.mode==='auto')return [now.getFullYear(),now.getMonth(),now.getDate()];
  const kw=new Date(+now+10800000);return [kw.getUTCFullYear(),kw.getUTCMonth(),kw.getUTCDate()];
 }
 function schedule(now,loc,method,days=45) {
  const [y,m,d]=dateParts(now,loc), out=[];
  for(let i=0;i<days;i++) {
   const day=new Date(y,m,d+i,12), tz=loc.mode==='auto'?-day.getTimezoneOffset()/60:3;
   const t=PT.compute(day,loc.lat,loc.lng,tz,method,isRamadan(day));
   const zero=Date.UTC(day.getFullYear(),day.getMonth(),day.getDate())-tz*3600000;
   PN.forEach(([k],p)=>{const min=Math.round(t[k]*60);if(Number.isFinite(min)&&min>=0&&min<1440)out.push([zero+min*60000,p]);});
  }
  return out.sort((a,b)=>a[0]-b[0]);
 }
 function getPlan() {
  const n=new Date(),l=S.loc, key=JSON.stringify([dateParts(n,l),l.mode,l.lat,l.lng,S.method,n.getTimezoneOffset(),Intl.DateTimeFormat().resolvedOptions().timeZone]);
  if(key!==planId){planId=key;plan=schedule(n,l,S.method);}
  return plan;
 }
 function nativeState(){try{return JSON.parse(bridge.status());}catch(e){return {};}}
 function sync() {
  if(bridge){
   try{
    if(mode==='off'){if(sentId!=='off'){bridge.disable();sentId='off';}return;}
    const entries=getPlan();
    const id=mode+planId;
    if(id!==sentId || !nativeState().next){bridge.schedule(mode,JSON.stringify(entries),S.loc.mode==='auto');sentId=id;}
   }catch(e){}
   return;
  }
  clearTimeout(timer);if(mode==='off'||document.hidden)return;
  const now=Date.now(), next=getPlan().find(([t])=>t>=now-45000&&t>lastFired());
  timer=setTimeout(tick,next?Math.max(20,Math.min(30000,next[0]-now)):30000);
 }
 function lastFired(){try{return +localStorage.getItem(lastKey)||0;}catch(e){return 0;}}
 function mark(t){try{localStorage.setItem(lastKey,String(t));}catch(e){}}
 async function tick() {
  if(deciding||mode==='off'||document.hidden)return;
  const now=Date.now(), evt=getPlan().find(([t])=>t<=now&&t>=now-45000&&t>lastFired());
  if(evt){
   deciding=true;
   try{
    const fire=async()=>{
     if(mode==='off'||document.hidden||evt[0]<=lastFired())return;
     mark(evt[0]);
     const n=PN[evt[1]][1], msg='حان وقت صلاة '+n;
     if(mode==='adhan')play(evt[1]===0,false);
     banner(msg);
     if('Notification' in window && Notification.permission==='granted'){
      try{const r=await navigator.serviceWorker.getRegistration();if(r)await r.showNotification(msg,{tag:'hayati-prayer-'+evt[0],silent:true});}catch(e){}
     }
    };
    if(navigator.locks)await navigator.locks.request('hayati-prayer-alert',fire);else await fire();
   }finally{deciding=false;}
  }
  sync();
 }
 function banner(msg){
  let b=$('#prayer-toast');if(!b){b=document.createElement('div');b.id='prayer-toast';b.setAttribute('role','status');document.body.append(b);}
  b.textContent=msg;setTimeout(()=>{if(b.textContent===msg)b.remove()},14000);
 }
 function stop(){if(bridge){bridge.stop();return;}if(preview){preview.pause();preview=null;}}
 async function play(fajr,test){
  if(bridge){bridge.preview(fajr);return true;}
  stop();const audio=new Audio(files[fajr?1:0]);preview=audio;
  audio.onended=()=>{if(preview===audio)preview=null;};
  try{await audio.play();if(preview===audio)audioStatus='';}
  catch(e){if(preview===audio){preview=null;audioStatus=test?'مقدرتش أشغّل الصوت. جرّب تاني.':'المتصفح منع تشغيل الصوت تلقائيًا. افتح التنبيهات وجرب الصوت.';if(!test)banner(audioStatus);}}
  return preview===audio;
 }
 function set(m) {
  if(!modes.includes(m))return;mode=m;audioStatus='';stop();
  try{localStorage.setItem(modeKey,m);}catch(e){}
  sync();open();
 }
 function permit(){
  if(bridge){bridge.notificationPermission();return;}
  if('Notification' in window&&Notification.permission==='default')Notification.requestPermission().then(open,open);
 }
 function btn(label,act,other=''){return `<button class="btn ghost" data-act="${act}" ${other}>${label}</button>`;}
 function open() {
  sync();
  let text='', buttons='';
  if(bridge){
   const st=nativeState();
   if(mode!=='off'){
    if(!st.notifications){text='لازم تسمح بالإشعارات عشان التنبيه يوصلك.';buttons+=btn('السماح بالإشعارات','alertpermit');}
    else if(!st.channel){text='قناة التنبيه مقفولة أو الصوت مقفول في إعدادات أندرويد.';buttons+=btn('إعدادات صوت التنبيه','alertchannel');}
    else if(!st.exact){text='التنبيه ممكن يتأخر. اسمح بالمنبّهات الدقيقة عشان يوصلك في ميعاده.';buttons+=btn('السماح بالمنبّهات الدقيقة','alertexact');}
    else if(!st.next){text='مفيش تنبيه مجدول دلوقتي.';}
    else text='التنبيه متفعّل. الصوت حسب إعدادات الموبايل.';
   }
  }else{
   text='في المتصفح، التنبيه بيشتغل والصفحة مفتوحة وظاهرة بس. الصوت ممكن يحتاج تفاعل منك بعد كل فتح.';
   if(mode!=='off'&&'Notification' in window&&Notification.permission==='default')buttons+=btn('السماح بالإشعارات','alertpermit');
  }
  const evt=getPlan().find(([at])=>at>Date.now());
  const next=evt&&new Intl.DateTimeFormat('ar-EG-u-nu-latn',{weekday:'long',hour:'numeric',minute:'2-digit',...(S.loc.mode==='fixed'?{timeZone:'Asia/Kuwait'}:{})}).format(evt[0]);
  sheet(`<h3>${IC(BELL)}تنبيهات الصلاة</h3><p class="alert-copy">خمس صلوات حسب مواقيت «حياتي». ${esc(locLabel())} · ${esc(PT.METHODS[S.method]?.name||PT.METHODS.ummalqura.name)}</p><div class="alert-options">${[['adhan','مقطع أذان وتنبيه'],['silent','تنبيه من غير صوت'],['off','إيقاف']].map(([id,name])=>`<button class="opt ${mode===id?'on':''}" data-act="alertmode" data-m="${id}" aria-pressed="${mode===id}">${name}</button>`).join('')}</div>${next?`<p class="alert-next">الصلاة الجاية: ${PN[evt[1]][1]} · ${next}</p>`:''}<p class="alert-copy" aria-live="polite">${text} ${esc(audioStatus)}</p>${buttons?`<div class="row">${buttons}</div>`:''}<div class="row">${btn('جرّب مقطع الأذان','alertdemo')}${btn('جرّب مقطع الفجر','alertfajr')}${btn('إيقاف الصوت','alertstop')}</div>${bridge&&mode!=='off'?'<p class="alert-copy">افتح «حياتي» مرة كل شهر عشان يجدّد المواعيد، وبعد السفر لو بتستخدم الموقع الحالي.</p>':''}<p class="alert-credit">مقاطع قصيرة من أذان المدينة (ejaz215) والفجر في مسجد مالمو (المركز الإسلامي في مالمو، بسيم عظيمي) · ${bridge?'CC BY 3.0':`<a href="audio-credits.txt" target="_blank" rel="noopener">المصادر والترخيص</a>`}</p><div class="row"><button class="btn" data-act="close">تم</button></div>`);
 }
 function stopIfPreview(){stop();}
 function resume(){sync();if($('#sheet.show [data-act=alertmode]'))open();}
 const actions={alerts:open,alertmode:e=>set(e.dataset.m),alertpermit:permit,alertexact:()=>bridge?.exactPermission(),alertchannel:()=>bridge?.channelSettings(),alertdemo:()=>play(false,true).then(ok=>{if(!ok&&$('#sheet.show [data-act=alertmode]'))open()}),alertfajr:()=>play(true,true).then(ok=>{if(!ok&&$('#sheet.show [data-act=alertmode]'))open()}),alertstop:stopIfPreview};
 document.addEventListener('visibilitychange',sync);
 window.addEventListener('storage',e=>{if(e.key===modeKey&&modes.includes(e.newValue)){mode=e.newValue;sync();}});
 window.hayatiPrayerResume=resume;
 return { sync,resume,actions,schedule,dateParts };
})();

window.hayatiInit();
