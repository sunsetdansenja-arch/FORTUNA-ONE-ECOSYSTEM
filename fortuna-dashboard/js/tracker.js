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
function kgNormalizeRow(r){return {id:r?.id??r?.ID??null,INSTANSI:String(r?.INSTANSI??r?.instansi??r?.NAMA_INSTANSI??'').trim().toUpperCase(),TOTAL_BERAT:Number(String(r?.TOTAL_BERAT??r?.total_berat??r?.BERAT??'0').replace(',','.'))||0,TANGGAL:String(r?.TANGGAL??r?.tanggal??'').slice(0,10),KETERANGAN:String(r?.KETERANGAN??r?.keterangan??'').trim()};}
async function loadKgTracker(){
  const b=$('kgRefreshBtn'),i=$('kgRefreshIcon');if(b)b.disabled=true;if(i)i.className='fa-solid fa-spinner fa-spin mr-1';
  try{
    const response=await api('instansi_weight_read',{});
    kgTrackerRows=kgUnwrapRows(response).map(kgNormalizeRow).filter(r=>KG_INSTITUTIONS.includes(r.INSTANSI)&&r.TANGGAL);kgTrackerLoaded=true;
    renderKgTracker();
  }catch(e){
    console.error('KG Tracker read error:',e);
    if($('kgHistoryRows'))$('kgHistoryRows').innerHTML='<tr><td colspan="5" class="px-4 py-8 text-center text-sm text-red-600">Gagal membaca data KG. Periksa webhook dan response n8n.</td></tr>';
    toast('Gagal memuat KG Tracker: '+e.message,false);
  }finally{if(b)b.disabled=false;if(i)i.className='fa-solid fa-rotate-right mr-1';}
}
let kgTrackerLoaded=false;
let kgTrackerLoading=null;
async function ensureOrderKgSummaryLoaded(force=false){
  if(force)kgTrackerLoaded=false;
  if(kgTrackerLoaded){renderOrderKgSummary();return;}
  if(kgTrackerLoading){await kgTrackerLoading;return;}
  kgTrackerLoading=api('instansi_weight_read',{}).then(response=>{
    kgTrackerRows=kgUnwrapRows(response).map(kgNormalizeRow).filter(r=>KG_INSTITUTIONS.includes(r.INSTANSI)&&r.TANGGAL);
    kgTrackerLoaded=true;
    renderKgTracker();
  }).catch(error=>{
    console.error('Order KG summary read error:',error);
    const breakdown=$('orderKgBreakdown');
    if(breakdown)breakdown.innerHTML='<span class="text-xs text-amber-700">Ringkasan KG gagal dimuat. Daftar order tetap tersedia.</span>';
  }).finally(()=>{kgTrackerLoading=null;});
  await kgTrackerLoading;
}
function renderOrderKgSummary(){
  const panel=$('orderKgSummary');
  if(!panel)return;
  const mode=typeof orderMode==='string'?orderMode:'REGULER';
  const visible=mode==='INSTANSI'||mode==='ALL';
  panel.classList.toggle('hidden',!visible);
  if(!visible)return;
  const from=$('orderDateFrom')?.value||'',to=$('orderDateTo')?.value||'';
  const rows=kgTrackerRows.filter(r=>(!from||r.TANGGAL>=from)&&(!to||r.TANGGAL<=to));
  const totals=Object.fromEntries(KG_INSTITUTIONS.map(name=>[name,0]));
  rows.forEach(r=>{totals[r.INSTANSI]+=r.TOTAL_BERAT;});
  const total=rows.reduce((sum,r)=>sum+r.TOTAL_BERAT,0);
  if($('orderKgTotal'))$('orderKgTotal').textContent=kgFormat(total);
  if($('orderKgPeriod'))$('orderKgPeriod').textContent=(from||to)?'Periode '+kgDateLabel(from||'')+' – '+kgDateLabel(to||''):'Semua periode • mengikuti tanggal pencatatan KG';
  if($('orderKgBreakdown'))$('orderKgBreakdown').innerHTML=KG_INSTITUTIONS.map(name=>'<span class="rounded-lg border border-emerald-100 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700">'+name+' <b class="ml-1 text-emerald-800 tabular-nums">'+kgFormat(totals[name])+' KG</b></span>').join('');
}
function getFilteredKgRows(){
  const from=$('kgDateFrom')?.value||'',to=$('kgDateTo')?.value||'',inst=$('kgInstitutionFilter')?.value||'ALL',sort=$('kgSort')?.value||'DESC';
  return [...kgTrackerRows].filter(r=>(!from||r.TANGGAL>=from)&&(!to||r.TANGGAL<=to)&&(inst==='ALL'||r.INSTANSI===inst)).sort((a,b)=>sort==='ASC'?a.TANGGAL.localeCompare(b.TANGGAL):b.TANGGAL.localeCompare(a.TANGGAL));
}
function resetKgFilters(){['kgDateFrom','kgDateTo'].forEach(id=>{if($(id))$(id).value='';});if($('kgInstitutionFilter'))$('kgInstitutionFilter').value='ALL';if($('kgSort'))$('kgSort').value='DESC';renderKgTracker();}
function renderKgTracker(){
  const totals=Object.fromEntries(KG_INSTITUTIONS.map(n=>[n,0]));let grand=0;
  kgTrackerRows.forEach(r=>{totals[r.INSTANSI]+=r.TOTAL_BERAT;grand+=r.TOTAL_BERAT;});
  if($('kgGrandTotal'))$('kgGrandTotal').textContent=kgFormat(grand);
  if($('kgRecordCount'))$('kgRecordCount').textContent=kgTrackerRows.length+' catatan tersimpan';
  KG_INSTITUTIONS.forEach(n=>{const e=$('kg-total-'+n);if(e)e.textContent=kgFormat(totals[n])+' KG';});
  const rows=getFilteredKgRows();
  if($('kgHistoryCount'))$('kgHistoryCount').textContent=rows.length+' dari '+kgTrackerRows.length+' data • '+kgFormat(rows.reduce((sum,r)=>sum+r.TOTAL_BERAT,0))+' KG';
  renderOrderKgSummary();
  if(!$('kgHistoryRows'))return;
  $('kgHistoryRows').innerHTML=rows.length?rows.map(r=>'<tr class="border-t border-slate-100 align-top"><td class="px-3 sm:px-4 py-3 text-sm whitespace-nowrap">'+esc(kgDateLabel(r.TANGGAL))+'</td><td class="px-3 sm:px-4 py-3 text-sm font-bold whitespace-nowrap">'+esc(r.INSTANSI)+'</td><td class="px-3 sm:px-4 py-3 text-sm text-right font-extrabold tabular-nums whitespace-nowrap">'+kgFormat(r.TOTAL_BERAT)+' KG</td><td class="px-3 sm:px-4 py-3 text-sm text-slate-600 whitespace-pre-wrap break-words min-w-[160px] max-w-[280px]">'+(r.KETERANGAN?esc(r.KETERANGAN):'<span class="text-slate-300">—</span>')+'</td><td class="px-3 sm:px-4 py-3 text-right whitespace-nowrap">'+(r.id!==null&&r.id!==''?'<button type="button" data-kg-delete="'+esc(String(r.id))+'" class="btn inline-flex items-center gap-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg px-3 py-2 text-xs font-extrabold" aria-label="Hapus catatan KG"><i class="fa-solid fa-trash-can"></i><span>Hapus</span></button>':'<span class="text-xs text-slate-400">ID tidak tersedia</span>')+'</td></tr>').join(''):'<tr><td colspan="5" class="px-4 py-8 text-center text-sm text-slate-400">Belum ada catatan KG.</td></tr>';
}
async function deleteKgRecord(id){
  if(id===null||id===undefined||String(id).trim()===''){toast('ID catatan tidak ditemukan.',false);return;}
  const record=kgTrackerRows.find(r=>String(r.id)===String(id));
  if(!record){toast('Catatan tidak ditemukan. Refresh data lalu coba lagi.',false);return;}
  const confirmed=window.confirm('Hapus catatan KG ini?\\n\\n'+record.INSTANSI+' • '+kgFormat(record.TOTAL_BERAT)+' KG • '+kgDateLabel(record.TANGGAL)+'\\n\\nData yang dihapus tidak bisa dikembalikan.');
  if(!confirmed)return;
  try{
    await api('instansi_delete',{id:Number(id)});
    toast('Catatan KG berhasil dihapus.');
    await loadKgTracker();
  }catch(e){
    console.error('KG Tracker delete error:',e);
    toast('Gagal menghapus catatan KG: '+e.message,false);
  }
}
async function saveKgRecord(ev){
  ev.preventDefault();
  const instansi=$('kg-instansi').value,berat=Number(String($('kg-berat').value).replace(',','.')),tanggal=$('kg-tanggal').value,keterangan=String($('kg-keterangan')?.value||'').trim();
  if(!KG_INSTITUTIONS.includes(instansi)||!Number.isFinite(berat)||berat<=0||!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)){toast('Lengkapi instansi, berat, dan tanggal.',false);return;}
  const b=$('kgSaveBtn');b.disabled=true;b.innerHTML='<i class="fa-solid fa-spinner fa-spin mr-1"></i>Menyimpan...';
  try{
    await api('instansi_weight_save',{INSTANSI:instansi,TOTAL_BERAT:berat,TANGGAL:tanggal,KETERANGAN:keterangan});
    $('kg-berat').value='';if($('kg-keterangan'))$('kg-keterangan').value='';toast('Catatan KG berhasil disimpan.');await loadKgTracker();
  }catch(e){console.error('KG Tracker save error:',e);toast('Gagal menyimpan catatan: '+e.message,false);}
  finally{b.disabled=false;b.innerHTML='<i class="fa-solid fa-floppy-disk mr-1"></i>Simpan Catatan';}
}
document.addEventListener('DOMContentLoaded',()=>{
  if($('kg-tanggal'))$('kg-tanggal').value=kgTodayWIB();
  const history=$('kgHistoryRows');
  if(history&&!history.dataset.deleteBound){
    history.dataset.deleteBound='1';
    history.addEventListener('click',event=>{
      const button=event.target.closest('[data-kg-delete]');
      if(!button)return;
      deleteKgRecord(button.dataset.kgDelete);
    });
  }
});
