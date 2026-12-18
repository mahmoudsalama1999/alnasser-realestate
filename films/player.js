(()=>{
 const video=document.getElementById('an-film');
 const buttons=[...document.querySelectorAll('.an-cinema li a')];
 const action=document.getElementById('an-action');
 let current=buttons[0];
 video.onplay=()=>current.classList.add('an-playing');
 video.onpause=()=>current.classList.remove('an-playing');
 buttons.forEach((link,i)=>link.addEventListener('click',ev=>{
   if(ev.ctrlKey||ev.shiftKey||ev.metaKey||ev.altKey||!video.canPlayType('video/mp4')) return;
   ev.preventDefault();
   if(current===link&&!video.paused){video.pause();return}
   if(current!==link){
     const captions=video.textTracks[0]?.mode==='showing';
     video.pause();current.removeAttribute('aria-current');current.classList.remove('an-playing');
     current=link;link.setAttribute('aria-current','true');
     video.poster=link.href.replace(/mp4$/,'webp');
     video.setAttribute('aria-label',link.querySelector('strong').textContent);
     const tr=document.createElement('track');
     tr.kind='captions';tr.srclang='ar';tr.label='العربية';tr.default=captions;
     tr.src=link.href.replace(/mp4$/,'vtt');
     video.replaceChildren(tr);video.src=link.href;
     if(captions)tr.track.mode='showing';
     document.getElementById('an-caption').textContent=link.dataset.note;
     action.href=i===3?'investment.html':'consultation.html';
     action.textContent=i===3?'جرّب مختبر الاستثمار':'ابدأ استشارتك';
   }
   if(video.getBoundingClientRect().top<88) video.scrollIntoView({block:'center',behavior:'instant'});
   video.play().catch(()=>{video.controls=true;});
 }));
 if('IntersectionObserver' in window)new IntersectionObserver(es=>{
  if(!es[0].isIntersecting&&!document.fullscreenElement&&!document.pictureInPictureElement&&!video.webkitDisplayingFullscreen)video.pause();
 }).observe(video);
})();