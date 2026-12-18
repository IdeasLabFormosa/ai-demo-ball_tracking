export function enableTags({current,redraw,notice}){
 const $=id=>document.getElementById(id);
 const reviewLabels={unlabeled:'Unlabeled',good:'Good',problematic:'Problematic'};
 const keys={g:'good',b:'problematic',u:'unlabeled'};
 let videoTagMenu=null;
 function closeVideoTagMenu(){videoTagMenu?.remove();videoTagMenu=null;}
 const feedback=document.createElement('div');feedback.className='tag-feedback';feedback.setAttribute('role','status');feedback.hidden=true;document.body.append(feedback);
 let feedbackTimer;
 async function save(history,video,tag){

  try{
   const response=await fetch('/__dev/tags',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({history:history.name,video,tag})});
   if(!response.ok)throw Error();
   const tags=await response.json();
   const active=current().history;
   if(active?.name===history.name){active.tags=tags;redraw();
    feedback.textContent='Video marked '+tag+'.';feedback.hidden=false;
    clearTimeout(feedbackTimer);feedbackTimer=setTimeout(()=>feedback.hidden=true,1600);}
  }catch{notice('Could not save the tag. Check the local server and tag.json.');}
 }
$('stage').addEventListener('contextmenu',event=>{
  if(!current().history||!current().selected||event.target.closest('.legend,.video-controls'))return;
  event.preventDefault();closeVideoTagMenu();
  const context=current().history;
  const videoId=current().selected?.name,menu=document.createElement('div');videoTagMenu=menu;
  menu.className='video-tag-menu';menu.setAttribute('role','menu');menu.setAttribute('aria-label','Mark video');
  const heading=document.createElement('strong');heading.textContent='Mark video';menu.append(heading);
  for(const [status,label] of Object.entries(reviewLabels)){
    const button=document.createElement('button');button.type='button';button.setAttribute('role','menuitemradio');
    button.setAttribute('aria-checked',String((context.tags[videoId]||'unlabeled')===status));button.dataset.status=status;button.title=`Shift+${{good:'G',problematic:'B',unlabeled:'U'}[status]}`;
    const swatch=document.createElement('i');swatch.setAttribute('aria-hidden','true');button.append(swatch,document.createTextNode(label));
    button.onclick=async()=>{
      if(videoTagMenu!==menu)return;
      if(current().selected?.name!==videoId||current().history!==context){closeVideoTagMenu();return;}
      for(const option of menu.querySelectorAll('button'))option.disabled=true;
      try{await save(context,videoId,status);}
      finally{if(videoTagMenu===menu)closeVideoTagMenu();}
    };
    menu.append(button);
  }
  menu.addEventListener('keydown',event=>{
    const items=[...menu.querySelectorAll('button')],index=items.indexOf(document.activeElement);
    if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
      event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?items.length-1:(index+(event.key==='ArrowUp'?-1:1)+items.length)%items.length;items[next].focus();
    }
  });
  document.body.append(menu);const box=menu.getBoundingClientRect();
  menu.style.left=`${Math.max(8,Math.min(event.clientX,innerWidth-box.width-8))}px`;
  menu.style.top=`${Math.max(8,Math.min(event.clientY,innerHeight-box.height-8))}px`;
  menu.querySelector('[aria-checked=true]').focus();
});
document.addEventListener('pointerdown',event=>{if(videoTagMenu&&!videoTagMenu.contains(event.target))closeVideoTagMenu();});
window.addEventListener('keydown',event=>{
  if(videoTagMenu&&event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();closeVideoTagMenu();$('stage').focus({preventScroll:true});}
},{capture:true});
window.addEventListener('resize',closeVideoTagMenu);
document.addEventListener('scroll',closeVideoTagMenu,true);
 window.addEventListener('blur',closeVideoTagMenu);
 window.addEventListener('keydown',e=>{
  const tag=keys[e.key.toLowerCase()];
  if(!tag||!e.shiftKey||e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.isComposing||e.target.closest('input,textarea,[contenteditable=true],dialog'))return;
  const {history,selected}=current();
  if(history&&selected){e.preventDefault();closeVideoTagMenu();save(history,selected.name,tag);}
 },true);
 const help=document.createElement('p');
 help.textContent='Right-click the main video to tag it. Shift + G marks Good, Shift + B marks Problematic, and Shift + U clears the label.';
 document.querySelector('#shortcuts form').before(help);
}
