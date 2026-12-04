import {choices, defaults} from './design.js';
import {render} from './room.js';
import {statuses} from './statuses.js';

const byId = id => document.getElementById(id);
const orderForm = byId('order-form');
const canvas = byId('room');
const originalView = {yaw:.62,pitch:.58,zoom:1};
const view = {...originalView};
let design = {...defaults};
try {
  const saved = JSON.parse(localStorage.getItem('interiors-design'));
  for (const [key, option] of Object.entries(choices)) {
    const value = saved?.[key];
    if (option.values?.includes(value) || (option.color && /^#[\da-f]{6}$/i.test(value)) ||
        (option.min && typeof value === 'number' && value >= option.min && value <= option.max)) design[key] = value;
  }
} catch {}
const draw = () => render(canvas,design,view);
function route() {
  const requested = location.hash.slice(1);
  const page = requested === 'order-form' ? 'studio' :
    ['home','studio','about','contact','admin'].includes(requested) ? requested : 'home';
  for (const section of document.querySelectorAll('.page')) section.hidden = section.id !== page;
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === '#' + page) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  if (page === 'studio') draw();
  if (requested === 'order-form') requestAnimationFrame(() => orderForm.scrollIntoView());
  else window.scrollTo(0,0);
}
let group;
for (const [index,[key, option]] of Object.entries(choices).entries()) {
  if (index % 2 === 0) {
    group = document.createElement('div');
    group.className='control-row';
    byId('controls').append(group);
  }
  const label = document.createElement('label');
  label.textContent=option.label;
  const input=document.createElement(option.values ? 'select' : 'input');
  input.id='control-'+key;
  if (option.values) for (const value of option.values) input.add(new Option(value,value));
  else if (option.color) input.type='color';
  else {
    input.type='number'; input.min=option.min; input.max=option.max; input.step=.1;
  }
  input.value=design[key];
  input.addEventListener('input', () => {
    if (!input.validity.valid || input.value === '') return;
    design[key] = option.min ? Number(input.value) : input.value;
    try { localStorage.setItem('interiors-design',JSON.stringify(design)); } catch {}
    draw();
  });
  input.addEventListener('change', () => { input.value = design[key]; });
  label.append(input); group.append(label);
}
byId('reset').onclick=() => {
  design={...defaults};
  try { localStorage.removeItem('interiors-design'); } catch {}
  for (const key of Object.keys(design)) byId('control-'+key).value=design[key];
  draw();
};
for (const [id,step] of [['left',-.22],['right',.22]]) byId(id).onclick=() => { view.yaw+=step; draw(); };
for (const [id,step] of [['zoom-in',.12],['zoom-out',-.12]]) byId(id).onclick=() => {
  view.zoom=Math.max(.55,Math.min(1.6,view.zoom+step)); draw();
};
byId('reset-view').onclick=()=>{ Object.assign(view,originalView); draw(); };
let pointer, lastX, lastY;
canvas.onpointerdown = event => { pointer=event.pointerId; lastX=event.clientX; lastY=event.clientY; canvas.setPointerCapture(pointer); };
canvas.onpointermove = event => {
  if (pointer !== event.pointerId) return;
  view.yaw += (event.clientX-lastX)*.012;
  view.pitch = Math.max(.2, Math.min(1.15,view.pitch+(event.clientY-lastY)*.008));
  lastX=event.clientX; lastY=event.clientY;
  draw();
};
canvas.onlostpointercapture=()=>{ pointer=undefined; };

const clip=byId('clip'), reference=byId('reference'), frameButton=byId('frame');
let attachment='', videoUrl, mediaVersion=0;
function saveReference(source,w,h) {
  const thumbnail=document.createElement('canvas');
  const ratio=Math.min(1,1000/Math.max(w,h));
  thumbnail.width=Math.max(1,Math.round(w*ratio)); thumbnail.height=Math.max(1,Math.round(h*ratio));
  thumbnail.getContext('2d').drawImage(source,0,0,thumbnail.width,thumbnail.height);
  attachment=thumbnail.toDataURL('image/jpeg',.78);
  reference.src=attachment;
  reference.hidden=byId('clear').hidden=false;
  byId('media-status').textContent='Reference ready to send.';
}
function clearMedia() {
  mediaVersion++;
  if (videoUrl) URL.revokeObjectURL(videoUrl);
  videoUrl=undefined;
  clip.removeAttribute('src'); clip.load();
  clip.hidden=frameButton.hidden=reference.hidden=byId('clear').hidden=true;
  reference.removeAttribute('src'); attachment='';
  byId('photo').value=byId('video').value='';
  byId('media-status').textContent='';
}
byId('photo').onchange=async event=>{
  const file=event.target.files[0];
  if (!file) return;
  clearMedia();
  const version=mediaVersion;
  try {
    const bitmap=await createImageBitmap(file);
    try { if (version === mediaVersion) saveReference(bitmap,bitmap.width,bitmap.height); }
    finally { bitmap.close(); }
  } catch { if (version === mediaVersion) byId('media-status').textContent='This photo could not be opened. Try JPEG or PNG.'; }
};
byId('video').onchange=event=>{
  const file=event.target.files[0];
  if (!file) return;
  clearMedia();
  videoUrl=URL.createObjectURL(file); clip.src=videoUrl;
  clip.hidden=frameButton.hidden=false;
  byId('media-status').textContent='Pause on a frame you want to share, then select Use current frame.';
};
clip.onerror=()=>{ if (videoUrl) byId('media-status').textContent='This video could not be opened. Try MP4 or WebM.'; };
frameButton.onclick=()=>{
  if (clip.readyState>=2 && !clip.seeking) saveReference(clip,clip.videoWidth,clip.videoHeight);
  else byId('media-status').textContent='Wait for the video frame to load and try again.';
};
byId('clear').onclick=clearMedia;
async function api(method, body, key, id) {
  const headers={};
  if (body) headers['Content-Type']='application/json';
  if (key) headers.Authorization='Bearer '+key;
  const response=await fetch('./api/requests'+(id ? '?id='+encodeURIComponent(id) : ''),{method,headers,body:body ? JSON.stringify(body) : undefined});
  const data=await response.json();
  if (!response.ok) throw new Error(data.error || 'The request could not be completed.');
  return data;
}
for (const [form, type] of [[orderForm,'design'],[byId('contact-form'),'contact']]) {
  form.onsubmit=async event=>{
    event.preventDefault();
    const result=form.querySelector('.result'), button=form.querySelector('[type=submit]');
    button.disabled=true; result.textContent='Sending…';
    try {
      const payload={...Object.fromEntries(new FormData(form)),type};
      if (type === 'design') Object.assign(payload,{design,attachment});
      const response=await api('POST',payload);
      result.textContent='Received. Your reference is '+response.id+'.';
      form.reset(); if (type === 'design') clearMedia();
    } catch (error) { result.textContent=error.message; }
    finally { button.disabled=false; }
  };
}
const addText=(parent,tag,value)=>{
  const el=document.createElement(tag); el.textContent=value; parent.append(el); return el;
};
byId('admin-form').onsubmit=async event=>{
  event.preventDefault();
  const form=event.currentTarget, result=form.querySelector('.result');
  const button=form.querySelector('[type=submit]'), list=byId('requests'), key=form.elements.key.value.trim();
  button.disabled=true; result.textContent='Loading…'; list.replaceChildren();
  byId('request-filter').value='All'; byId('dashboard-tools').hidden=true;
  try {
    const {records}=await api('GET',null,key);
    result.textContent=records.length ? records.length+' recent requests' : 'No requests yet.'; byId('request-count').textContent=records.length+' shown';
    byId('dashboard-tools').hidden=false;
    for (const record of records) {
      const card=document.createElement('article'); card.className='card'; list.append(card);
      addText(card,'h2',record.name+' · '+record.type);
      addText(card,'p',record.email+' · '+new Date(record.created).toLocaleString()+' · '+record.id);
      addText(card,'p',record.notes).className='request-notes';
      card.dataset.status=record.status;
      const label=addText(card,'label','Request status');
      const select=document.createElement('select');
      for (const status of statuses) select.add(new Option(status,status));
      select.value=record.status;
      label.append(select);
      const message=addText(card,'small','');
      message.setAttribute('role','status');
      select.onchange=async()=>{
        select.disabled=true;
        try {
          const updated=await api('PATCH',{status:select.value},key,record.id);
          card.dataset.status=updated.status;
          message.textContent='Status saved.';
          filterRequests();
        } catch (error) {
          select.value=card.dataset.status;
          message.textContent=error.message;
        } finally { select.disabled=false; }
      };
      if (record.design) addText(card,'p',Object.entries(record.design).map(([k,v])=>choices[k].label+': '+v).join(' / '));
      if (record.hasAttachment) {
        const viewButton=addText(card,'button','Load room reference');
        viewButton.onclick=async()=>{
          viewButton.disabled=true;
          try {
            const response=await fetch('./api/requests?id='+encodeURIComponent(record.id),{headers:{Authorization:'Bearer '+key}});
            if (!response.ok) throw new Error();
            const {attachment}=await response.json();
            const image=document.createElement('img'); image.alt='Room reference from '+record.name;
            image.src=attachment; card.append(image); viewButton.remove();
          } catch { viewButton.textContent='Retry loading room reference'; viewButton.disabled=false; }
        };
      }
    }
  } catch (error) { result.textContent=error.message; }
  finally { button.disabled=false; }
};
function filterRequests() {
  const filter=byId('request-filter').value;
  let count=0;
  for (const card of byId('requests').children) {
    card.hidden=filter!=='All' && filter!==card.dataset.status;
    if (!card.hidden) count++;
  }
  byId('request-count').textContent=count+' shown';
}
byId('request-filter').onchange=filterRequests;
byId('admin-form').addEventListener('submit',()=>{byId('request-count').textContent='';});
fetch('./contact.json').then(response=>response.json()).then(contact=>{
  const element=byId('studio-contact');
  element.textContent=[contact.email,contact.phone].filter(Boolean).join(' · ');
  element.hidden=!element.textContent;
}).catch(()=>{});
window.addEventListener('hashchange',route);
route();
