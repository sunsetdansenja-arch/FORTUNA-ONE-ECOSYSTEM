// Fortuna Laundry — KG Tracker
const KG_INSTITUTIONS=['SECATA','SECABA','PUSPOMAD','DIKTUBASUS','CABAREG'];
let kgTrackerRows=[];
function kgTodayWIB(){
  const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  const o=Object.fromEntries(p.map(x=>[x.type,x.value]));
  return o.year+'-'+o.month+'-'+o.day;
}
function kgFormat(v){return new Intl.NumberFormat('id-ID',{maximumFractionDigits:2}).format(Number(v)||0);}
function kgDateLabel(v){if(!v)return '-';const p=String(v).slice(0,10).split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:v;}
function kgUnwrapRows(v){
  for(let i=0;i<5;i++){
    if(Array.isArray(v))return v.flatMap(x=>x&&typeof x==='object'&&'json' in x?kgUnwrapRows(x.json):[x]);
    if(!v||typeof v!=='object')return [];
    if(Array.isArray(v.data)){v=v.data;continue;}
    if(Array.isArray(v.rows)){v=v.rows;continue;}
    if(Array.isArray(v.items)){v=v.items;continue;}
    if(v.json&&typeof v.json==='object'){v=v.json;continue;}
    if(v.data&&typeof v.data==='object'){v=v.data;continue;}
    return [v];
  }
  return [];
}
function kgNormalizeRow(r){return {INSTANSI:String(r?.INSTANSI??r?.instansi??r?.NAMA_INSTANSI??'').trim().toUpperCase(),TOTAL_BERAT:Number(String(r?.TOTAL_BERAT??r?.total_berat??r?.BERAT??'0').replace(',','.'))||0,TANGGAL:String(r?.TANGGAL??r?.tanggal??'').slice(0,10)};}
async function loadKgTracker(){
  const b=$('kgRefreshBtn'),i=$('kgRefreshIcon');if(b)b.disabled=true;if(i)i.className='fa-solid fa-spinner fa-spin mr-1';
  try{
    const response=await api('instansi_weight_read',{});
    kgTrackerRows=kgUnwrapRows(response).map(kgNormalizeRow).filter(r=>KG_INSTITUTIONS.includes(r.INSTANSI)&&r.TANGGAL);
    renderKgTracker();
  }catch(e){
    console.error('KG Tracker read error:',e);
    if($('kgHistoryRows'))$('kgHistoryRows').innerHTML='<tr><td colspan="3" class="px-4 py-8 text-center text-sm text-red-600">Gagal membaca data KG. Periksa webhook dan response n8n.</td></tr>';
    toast('Gagal memuat KG Tracker: '+e.message,false);
  }finally{if(b)b.disabled=false;if(i)i.className='fa-solid fa-rotate-right mr-1';}
}
function renderKgTracker(){
  const totals=Object.fromEntries(KG_INSTITUTIONS.map(n=>[n,0]));let grand=0;
  kgTrackerRows.forEach(r=>{totals[r.INSTANSI]+=r.TOTAL_BERAT;grand+=r.TOTAL_BERAT;});
  if($('kgGrandTotal'))$('kgGrandTotal').textContent=kgFormat(grand);
  if($('kgRecordCount'))$('kgRecordCount').textContent=kgTrackerRows.length+' catatan tersimpan';
  KG_INSTITUTIONS.forEach(n=>{const e=$('kg-total-'+n);if(e)e.textContent=kgFormat(totals[n])+' KG';});
  const rows=[...kgTrackerRows].sort((a,b)=>b.TANGGAL.localeCompare(a.TANGGAL));
  if($('kgHistoryCount'))$('kgHistoryCount').textContent=rows.length+' data';
  if(!$('kgHistoryRows'))return;
  $('kgHistoryRows').innerHTML=rows.length?rows.map(r=>'<tr class="border-t border-slate-100"><td class="px-4 py-3 text-sm whitespace-nowrap">'+esc(kgDateLabel(r.TANGGAL))+'</td><td class="px-4 py-3 text-sm font-bold">'+esc(r.INSTANSI)+'</td><td class="px-4 py-3 text-sm text-right font-extrabold tabular-nums">'+kgFormat(r.TOTAL_BERAT)+' KG</td></tr>').join(''):'<tr><td colspan="3" class="px-4 py-8 text-center text-sm text-slate-400">Belum ada catatan KG.</td></tr>';
}
async function saveKgRecord(ev){
  ev.preventDefault();
  const instansi=$('kg-instansi').value,berat=Number(String($('kg-berat').value).replace(',','.')),tanggal=$('kg-tanggal').value;
  if(!KG_INSTITUTIONS.includes(instansi)||!Number.isFinite(berat)||berat<=0||!/^\\d{4}-\\d{2}-\\d{2}$/.test(tanggal)){toast('Lengkapi instansi, berat, dan tanggal.',false);return;}
  const b=$('kgSaveBtn');b.disabled=true;b.innerHTML='<i class="fa-solid fa-spinner fa-spin mr-1"></i>Menyimpan...';
  try{
    await api('instansi_weight_save',{INSTANSI:instansi,TOTAL_BERAT:berat,TANGGAL:tanggal});
    $('kg-berat').value='';toast('Catatan KG berhasil disimpan.');await loadKgTracker();
  }catch(e){console.error('KG Tracker save error:',e);toast('Gagal menyimpan catatan: '+e.message,false);}
  finally{b.disabled=false;b.innerHTML='<i class="fa-solid fa-floppy-disk mr-1"></i>Simpan Catatan';}
}
document.addEventListener('DOMContentLoaded',()=>{if($('kg-tanggal'))$('kg-tanggal').value=kgTodayWIB();});
