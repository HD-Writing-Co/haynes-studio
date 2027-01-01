"use strict";
const settings=window.STUDIO_CONFIG||{};
const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
$$('[data-brand]').forEach(e=>e.textContent=settings.brand||'Back2Life Designs');
$$('[data-year]').forEach(e=>e.textContent=new Date().getFullYear());
$$('[data-founder-first]').forEach(e=>e.textContent=(settings.founder||'Billy').split(' ')[0]+'.');
if(settings.brand)document.title=document.title.replace('Back2Life Designs',settings.brand);
const menu=$('#navigation'),menuButton=$('.menu-button');
menuButton?.addEventListener('click',()=>{const open=menu.classList.toggle('open');menuButton.setAttribute('aria-expanded',String(open));});
function closeMenu(){menu?.classList.remove('open');menuButton?.setAttribute('aria-expanded','false');}
menu?.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu?.classList.contains('open')){closeMenu();menuButton.focus();}});
if(settings.customProjectsOpen){$$('[data-custom-label]').forEach(e=>e.textContent='Custom projects — inquiries welcome');$$('[data-custom-copy]').forEach(e=>e.textContent='Have an idea beyond a template? Tell me what you need. We’ll confirm fit, scope, and availability before work begins.');$$('[data-custom-faq]').forEach(e=>e.textContent='Yes. Send a custom-project inquiry with your goals and requirements. We’ll discuss scope, budget, and availability before booking.');}
$('#business-preview')?.addEventListener('input',e=>{$('#sample-logo').textContent=e.target.value.trim()||'YOUR BUSINESS';});
$$('[data-color]').forEach(b=>b.addEventListener('click',()=>{$('#style-preview').dataset.palette=b.dataset.color;$$('[data-color]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));}));
$$('[data-price]').forEach(e=>{const item=settings.products?.[e.dataset.price];if(item)e.textContent=item.priceLabel||'Pricing announced at launch';});
function validHttps(url){try{return new URL(url).protocol==='https:';}catch{return false;}}
const product=settings.products?.ridgeline;
if($('#checkout-link')&&product?.checkoutUrl&&validHttps(product.checkoutUrl)){$('#checkout-link').href=product.checkoutUrl;$('#checkout-link').hidden=false;$('#checkout-notice').textContent='Secure checkout and file delivery are handled by the linked store. Review the final price and license there.';$('#launch-link').hidden=true;$('.purchase-panel small').textContent='Customization, hosting, and domains are separate unless the product listing explicitly includes them.';}
$$('[data-device]').forEach(b=>b.addEventListener('click',()=>{$('#template-frame').classList.toggle('mobile',b.dataset.device==='mobile');$$('[data-device]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));}));
const form=$('#inquiry-form'),dialog=$('#draft-dialog'),status=$('#form-status');
if(form){
 const select=$('#interest');const params=new URLSearchParams(location.search);
 if(params.get('interest')==='customization')select.value='Template customization';
 const auditPackage=params.get('audit');
 if(auditPackage==='basic')select.value='Basic website audit';
 if(auditPackage==='standard')select.value='Standard website audit';
 if(params.get('template')&&form.elements.order)form.elements.order.value=params.get('template').slice(0,150);
 $$('[data-inquiry]').forEach(a=>a.addEventListener('click',()=>{select.value=a.dataset.inquiry;}));
 const endpoint=settings.formEndpoint?.trim();const email=settings.email?.trim();
 const liveEndpoint=!!endpoint&&(endpoint==='/api/inquiry'||validHttps(endpoint)), hasEmail=!!email&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
 const submit=$('#submit-inquiry');submit.disabled=false;
 if(liveEndpoint){submit.firstChild.textContent='Send inquiry ';$('#contact-mode').textContent='Your inquiry is sent securely to the studio.';}
 else if(hasEmail){submit.firstChild.textContent='Prepare email ';$('#contact-mode').textContent='Prepare an email draft, then review and send it in your email app.';}
 if(hasEmail){const link=$('#email-link');link.hidden=false;link.textContent=email;link.href='mailto:'+email;}
 const directDraft=$('#email-draft');
 if(directDraft)directDraft.hidden=!(liveEndpoint&&hasEmail);
 let draft='', lastAttempt='', sending=false;
 function allowNewInquiry(){
   lastAttempt='';
   submit.disabled=false;
   status.textContent='';
   form.removeEventListener('input',allowNewInquiry);
 }
 form.addEventListener('submit',async e=>{e.preventDefault();if(sending)return;if(!form.reportValidity())return;if(form.elements._gotcha.value)return;const data=new FormData(form);
 draft=`Name: ${data.get('name')}\nEmail: ${data.get('email')}\nInterest: ${data.get('interest')}\nBusiness: ${data.get('business')||'Not supplied'}\nBudget: ${data.get('budget')||'Not sure yet'}\nDeadline: ${data.get('deadline')||'Flexible / not supplied'}\nPlatform: ${data.get('platform')||'Not supplied'}\nContent: ${data.get('content')||'Not supplied'}\nReferences: ${data.get('references')||'Not supplied'}\nRequirements: ${data.get('requirements')||'Not supplied'}\nTemplate / order: ${data.get('order')||'Not supplied'}\n\n${data.get('message')}`;
 function offerDraft(note) {
   $('#draft-text').value=draft;
   $('#draft-note').textContent=note;
   const send=$('#send-email');
   send.hidden=!hasEmail;
   if(hasEmail){
     const link='mailto:'+email+'?subject='+encodeURIComponent('Website inquiry: '+data.get('interest'));
     const full=link+'&body='+encodeURIComponent(draft);
     send.href=full.length>1900?link:full;
     if(full.length>1900) $('#draft-note').textContent+=' Copy the long draft before opening your email app, then paste it in.';
   }
   $('#copy-status').textContent='';
   dialog.showModal();
 }
 if(!liveEndpoint||e.submitter?.id==="email-draft"){
   offerDraft(hasEmail?'Review your draft, then send it from your email app.':'Preview only. You can copy this draft.');
   status.textContent='Draft prepared. Nothing has been sent.';
   return;
 }
 if(lastAttempt===draft)return;
 sending=true;
 submit.disabled=true;
 if(directDraft)directDraft.disabled=true;
 status.textContent='Sending your inquiry…';
 const controller=new AbortController();
 const slow=setTimeout(()=>{
   status.textContent='Still waiting for confirmation. Please keep this page open. There’s no need to send again.';
 },10000);
 const timeout=setTimeout(()=>controller.abort(),60000);
 try{
   const payload=Object.fromEntries(data.entries());
   delete payload._gotcha;
   payload._url=location.origin+location.pathname;
   payload._subject='New contact form submission — Back2Life Designs';
   payload._replyto=data.get('email');
   const result=await fetch(endpoint,{
     method:'POST',body:JSON.stringify(payload),
     headers:{'Content-Type':'application/json',Accept:'application/json'},
     signal:controller.signal
   });
   const response=await result.json();
   if(result.ok && String(response.success)==='true'){
     status.textContent='Thank you. Your inquiry was submitted successfully.';
     form.reset();
     form.dispatchEvent(new Event('inquiryaccepted'));
   }else if(String(response.success)==='false'){
     status.textContent='The form service couldn’t accept your inquiry. Your details are still here. Please try again or use email.';
   }else{
     throw new Error('No confirmation');
   }
 }catch{
   // The service may have accepted the request even if its reply was lost.
   lastAttempt=draft;
   status.textContent='Your inquiry may already be on its way. We haven’t received confirmation yet. No need to send it twice. If you don’t hear back, you can follow up by email.';
   form.addEventListener('input',allowNewInquiry);
 }finally{
   sending=false;
   clearTimeout(slow);
   clearTimeout(timeout);
   submit.disabled=!!lastAttempt;
   if(directDraft)directDraft.disabled=false;
 }
 });
 $('[data-close-dialog]').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>submit.focus());
 $('#copy-draft').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(draft);$('#copy-status').textContent='Draft copied. Nothing has been sent.';}catch{$('#draft-text').focus();$('#draft-text').select();$('#copy-status').textContent='Select and copy the draft above using your device’s copy command.';}});
}
// Gentle scroll depth on the studio image; disabled for reduced motion and small screens.
(()=>{const image=document.querySelector('.studio-portrait');if(!image||matchMedia('(prefers-reduced-motion: reduce)').matches||innerWidth<761)return;let queued=false;const update=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{const r=image.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)image.style.setProperty('--parallax-y',`${Math.round((r.top-innerHeight/2)*-.035)}px`);queued=false;});};addEventListener('scroll',update,{passive:true});update();})();
