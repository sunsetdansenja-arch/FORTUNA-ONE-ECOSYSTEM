// Fortuna Laundry — dashboard print / PDF module
// Uses the browser print dialog so users can print physically or choose "Save as PDF".

function printMoney(v){
  const n=Number(String(v ?? '').replace(/[^0-9.-]/g,''))||0;
  return rupiah(n);
}

function printEscape(v){
  const s=String(v ?? '');
  return typeof esc==='function' ? esc(s) : s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function openPrintDocument(title, subtitle, bodyHtml, note){
  const w=window.open('','_blank','width=1100,height=800');
  if(!w){ toast('Popup diblokir browser. Izinkan popup untuk Fortuna.',false); return; }

  w.document.open();
  w.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8">
<title>${printEscape(title)}</title>
<style>
:root{--fs:11px;--fs-lg:12px}
@page{size:A4 landscape;margin:9mm 10mm}
*{box-sizing:border-box}
body{font-family:Arial,Helvetica,sans-serif;color:#17201c;margin:0;font-size:var(--fs);line-height:1.15}
h1{font-size:var(--fs-lg);margin:0 0 2px;font-weight:800}
.meta{color:#64748b;font-size:var(--fs);margin-bottom:6px}
table{width:100%;border-collapse:collapse}
thead{display:table-header-group}
tr{page-break-inside:avoid}
th{background:#f1f5f3;text-align:left;font-size:var(--fs);text-transform:uppercase;letter-spacing:0;color:#475569}
th,td{border:1px solid #dfe5e1;padding:1.5px 4px;vertical-align:top;font-size:var(--fs)}
tr.paid td{background:#dcfce7 !important}
td.amount,th.amount{text-align:right;white-space:nowrap}
td.no,th.no{width:24px;text-align:center;white-space:nowrap}
td.tgl{white-space:nowrap}
.total{margin-top:6px;display:flex;justify-content:flex-end;font-size:var(--fs-lg);font-weight:800}
.note{margin-top:8px;border:1px solid #dfe5e1;border-radius:3px;padding:4px 6px;page-break-inside:avoid}
.note b{display:block;font-size:var(--fs);margin-bottom:2px}
.note div{white-space:pre-wrap;font-size:var(--fs)}
.footer{margin-top:8px;color:#94a3b8;font-size:var(--fs)}\n.kg-report{margin-top:14px;page-break-inside:auto}.kg-report h2{font-size:12px;margin:0 0 2px;font-weight:800}.kg-meta{font-size:9px;color:#64748b;margin-bottom:5px}.kg-table{table-layout:fixed}.kg-table th,.kg-table td{padding:4px 6px;font-size:10px}.kg-table th{text-align:left}.kg-table td.center{text-align:center}.kg-table td.nowrap{white-space:nowrap}.kg-table td.kg-note{white-space:pre-wrap;overflow-wrap:anywhere}.kg-total{text-align:right;font-weight:800;font-size:11px;margin-top:5px}
@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style></head><body>
<h1>${printEscape(title)}</h1><div class="meta">${printEscape(subtitle)}</div>
${bodyHtml}
${note?`<div class="note"><b>Keterangan</b><div>${printEscape(note)}</div></div>`:''}
<div class="footer">Dicetak dari Fortuna Laundry Dashboard • ${new Date().toLocaleString('id-ID')}</div>
</body></html>`);
  w.document.close();
  w.focus();
  setTimeout(()=>{w.print();},250);
}

function collectPrintOrders(){
  const q=String($('search')?.value||'').trim().toLowerCase();
  const dateFrom=$('orderDateFrom')?.value||'';
  const dateTo=$('orderDateTo')?.value||'';
  const activeMode=typeof orderListMode!=='undefined'?orderListMode:'REGULER';
  const list=(orders||[]).filter(o=>{
    const items=o.items||[];
    const identity=typeof getOrderType==='function'?getOrderType(o):{type:'REGULER',instansi:''};
    const orderDate=typeof orderDateFilterValue==='function'?orderDateFilterValue(o):'';
    const matchesMode=activeMode==='ALL'||identity.type===activeMode;
    const matchesStatus=statusFilter==='ALL'||items.some(i=>String(i.STATUS||'').toUpperCase()===statusFilter);
    const matchesSearch=(String(o.ORDER_ID||'')+' '+identity.type+' '+identity.instansi+' '+String(o.NAMA||'')+' '+String(o.PAKET||'')+' '+items.map(i=>i.PAKET).join(' ')).toLowerCase().includes(q);
    const matchesDate=(!dateFrom||(orderDate&&orderDate>=dateFrom))&&(!dateTo||(orderDate&&orderDate<=dateTo));
    return matchesMode&&matchesStatus&&matchesSearch&&matchesDate;
  });

  const filterLabel=statusFilter==='ALL'?'Semua status':statusFilter;
  const modeLabel=activeMode==='ALL'?'Semua (Reguler + Instansi)':activeMode==='INSTANSI'?'Instansi':'Reguler';
  const instansiNames=[...new Set(list.map(o=>typeof getOrderType==='function'?getOrderType(o).instansi:'').filter(Boolean))];
  const scopeLabel=activeMode==='INSTANSI'&&instansiNames.length?instansiNames.join(', '):modeLabel;
  return {list,q,dateFrom,dateTo,filterLabel,scopeLabel};
}

// Langkah 1: tombol "Cetak / PDF" -> pop up isi keterangan
async function printOrders(){
  const mode=typeof orderListMode!=='undefined'?orderListMode:'REGULER';
  if((mode==='INSTANSI'||mode==='ALL')&&typeof loadKgTracker==='function')await loadKgTracker();
  const c=collectPrintOrders();
  const sum=$('printNoteSummary');
  if(sum)sum.textContent=c.list.length+' order • Mode: '+c.scopeLabel+' • Filter: '+c.filterLabel+(c.dateFrom||c.dateTo?' • Tanggal: '+(c.dateFrom||'awal')+' s/d '+(c.dateTo||'sekarang'):'')+(c.q?' • Pencarian: '+c.q:'');
  const ta=$('printNoteText');
  if(ta)ta.value='';
  $('printNoteModal').classList.add('show');
  setTimeout(()=>ta&&ta.focus(),60);
}

// Langkah 2: tombol "Lanjut Cetak" di pop up -> preview/cetak dengan keterangan di bagian bawah
function confirmPrintOrders(){
  const note=String($('printNoteText')?.value||'').trim();
  closeModal('printNoteModal');
  renderOrdersPrint(note);
}

function renderOrdersPrint(note){
  const {list,q,dateFrom,dateTo,filterLabel,scopeLabel}=collectPrintOrders();
  const rows=list.map((o,idx)=>{
    const items=(o.items||[]).map(i=>`${printEscape(typeof packageDisplayName==='function'?packageDisplayName(i.PAKET):i.PAKET)} (${printEscape(i.BERAT)} ${printEscape(typeof getOrderUnit==='function'?getOrderUnit(o,i.PAKET):'kg')})`).join('<br>');
    const method=String(o.METODE_TRANSAKSI||'').trim();
    const methodLabel=!method||method.toUpperCase()==='BELUM LUNAS'?'Belum ditentukan':method;
    const paymentStatus=String(o.STATUS_PEMBAYARAN||'').trim()||(method.toUpperCase()==='BELUM LUNAS'?'BELUM LUNAS':'-');
    const isPaid=paymentStatus.toUpperCase()==='LUNAS';
    return `<tr class="${isPaid?'paid':''}">
      <td class="no">${idx+1}</td>
      <td>#${printEscape(o.ORDER_ID)}</td>
      <td class="tgl">${printEscape(typeof orderDateFilterValue==='function'&&o.START?receiptFormatDate(receiptParseDate(o.START)):'-')}</td>
      <td><b>${printEscape(o.NAMA)}</b><br>${printEscape(o.NO_WA)}</td>
      <td>${items||'-'}</td>
      <td>${printEscape(methodLabel)}</td>
      <td>${printEscape(paymentStatus)}</td>
      <td class="amount">${printMoney(typeof getOrderTotalAmount==='function'?getOrderTotalAmount(o):o.TOTAL_TAGIHAN)}</td>
    </tr>`;
  }).join('')||'<tr><td colspan="8" style="text-align:center">Tidak ada order yang cocok.</td></tr>';

  const showKg=scopeLabel!=='Reguler';
  const kgRows=showKg&&Array.isArray(kgTrackerRows)?kgTrackerRows
    .filter(r=>(!dateFrom||r.TANGGAL>=dateFrom)&&(!dateTo||r.TANGGAL<=dateTo))
    .sort((a,b)=>b.TANGGAL.localeCompare(a.TANGGAL)||a.INSTANSI.localeCompare(b.INSTANSI)):[];
  const kgTotal=kgRows.reduce((sum,r)=>sum+(Number(r.TOTAL_BERAT)||0),0);
  const kgHtml=showKg?`<section class="kg-report"><h2>Rekap KG Tracker Instansi</h2><div class="kg-meta">${kgRows.length} catatan • Urutan tanggal terbaru ke terlama</div><table class="kg-table"><thead><tr><th style="width:34px">No</th><th style="width:100px">Tanggal</th><th style="width:115px">Instansi</th><th style="width:105px;text-align:right">Total Berat</th><th>Keterangan</th></tr></thead><tbody>${kgRows.map((r,i)=>`<tr><td class="center">${i+1}</td><td class="nowrap">${printEscape(typeof kgDateLabel==='function'?kgDateLabel(r.TANGGAL):r.TANGGAL)}</td><td><b>${printEscape(r.INSTANSI)}</b></td><td class="amount">${printEscape(typeof kgFormat==='function'?kgFormat(r.TOTAL_BERAT):r.TOTAL_BERAT)} KG</td><td class="kg-note">${printEscape(r.KETERANGAN||'—')}</td></tr>`).join('')||'<tr><td colspan="5" class="center">Tidak ada catatan KG pada rentang tanggal ini.</td></tr>'}</tbody></table><div class="kg-total">Total berat tercatat: ${typeof kgFormat==='function'?kgFormat(kgTotal):kgTotal} KG</div></section>`:'';
  openPrintDocument(
    'Daftar Order — Fortuna Laundry',
    `${list.length} order • Mode: ${scopeLabel} • Filter: ${filterLabel}${dateFrom||dateTo?' • Tanggal: '+(dateFrom||'awal')+' s/d '+(dateTo||'sekarang'):''}${q?' • Pencarian: '+q:''}`,
    `${kgHtml}<table><thead><tr><th class="no">No</th><th>Order</th><th>Tanggal</th><th>Pelanggan</th><th>Paket</th><th>Metode Pembayaran</th><th>Status Pembayaran</th><th class="amount">Total</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="total">Total nominal: ${printMoney(list.reduce((s,o)=>s+(typeof getOrderTotalAmount==='function'?getOrderTotalAmount(o):(Number(String(o.TOTAL_TAGIHAN||'').replace(/[^0-9.-]/g,''))||0)),0))}</div>`,
    note
  );
}
// Laporan harian keuangan (PDF/cetak) dari daftar expense yang sedang terfilter.
// Debit = pemasukan (per metode), Kredit = pengeluaran. Semua angka dihitung dari data; tidak ada input baru.
function expenseReportAmount(v){
  return typeof receiptParseMoney==='function'?receiptParseMoney(v):(Number(String(v??'').replace(/[^0-9.-]/g,''))||0);
}
function expenseReportDay(v){
  const raw=String(v??'').trim();
  if(/^\d{4}-\d{2}-\d{2}/.test(raw))return raw.slice(0,10);
  const d=new Date(raw);
  return isNaN(d.getTime())?'':d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}
function expenseReportDate(day){return day?day.slice(8,10)+'/'+day.slice(5,7)+'/'+day.slice(0,4):'-'}

function openExpenseReport(html,title){
  const w=window.open('','_blank','width=1000,height=800');
  if(!w){ toast('Popup diblokir browser. Izinkan popup untuk Fortuna.',false); return; }
  w.document.open();
  w.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${printEscape(title)}</title>
<style>
@page{size:A4 landscape;margin:8mm}
*{box-sizing:border-box}
body{font-family:Arial,Helvetica,sans-serif;color:#000;margin:0;font-size:10px;line-height:1.2}
h1{font-size:14px;text-align:center;margin:0 0 10px;font-weight:800}
.report-head{margin-bottom:6px}
.period{font-size:9px;color:#475569;margin-bottom:5px}
.kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:5px}
.kpi{border:1px solid #cbd5d1;padding:4px 7px;display:flex;justify-content:space-between;align-items:center;gap:8px}
.kpi b{font-size:9px;white-space:nowrap}.kpi strong{font-size:10px;white-space:nowrap;font-variant-numeric:tabular-nums}
.kpi.balance{background:#f1f5f3;border-color:#64756d}
.method-summary{width:100%;border-collapse:collapse;font-size:8.5px;margin-bottom:7px}
.method-summary td{padding:2px 5px;border-bottom:1px solid #e5e7eb}
.method-summary td:nth-child(2),.method-summary td:nth-child(5){text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.method-summary td:nth-child(3){width:12px;border:0}
table.rep{width:100%;border-collapse:collapse;table-layout:fixed}
table.rep th,table.rep td{border:1px solid #000;padding:3px 5px;vertical-align:middle;overflow-wrap:anywhere}
table.rep th{background:#f1f1f1;text-align:center;font-weight:700}
table.rep thead{display:table-header-group}
table.rep tr{page-break-inside:avoid}
td.c{text-align:center}td.a{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.note{margin-top:10px;border:1px solid #000;padding:4px 6px}
.foot{margin-top:8px;color:#666;font-size:9px}
@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style></head><body>${html}</body></html>`);
  w.document.close();
  w.focus();
  setTimeout(()=>{w.print();},250);
}

function printExpenses(){
  const list=getFilteredExpenses();
  const R=n=>rupiah(n), E=printEscape;
  const methods=['CASH','QRIS','TRANSFER'];
  const debitBy={CASH:0,QRIS:0,TRANSFER:0}, creditBy={CASH:0,QRIS:0,TRANSFER:0};
  let debitOther=0,creditOther=0;
  const isDebit=x=>String(x.KATEGORI||'').toUpperCase()==='DEBIT';
  list.forEach(x=>{
    const n=expenseReportAmount(x.NOMINAL), m=String(x.METODE_TRANSAKSI||'').toUpperCase();
    const target=isDebit(x)?debitBy:creditBy;
    if(Object.prototype.hasOwnProperty.call(target,m))target[m]+=n;
    else if(isDebit(x))debitOther+=n; else creditOther+=n;
  });
  const totalDebit=Object.values(debitBy).reduce((s,n)=>s+n,0)+debitOther;
  const totalCredit=Object.values(creditBy).reduce((s,n)=>s+n,0)+creditOther;
  const saldo=totalDebit-totalCredit;

  const days=[...new Set(list.map(x=>expenseReportDay(x.TANGGAL)).filter(Boolean))].sort();
  const MONTHS=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  const uniq=a=>[...new Set(a)];
  const years=uniq(days.map(d=>d.slice(0,4))), monthsLabel=uniq(days.map(d=>MONTHS[+d.slice(5,7)-1]));
  const dayNums=days.length>1?days[0].slice(8,10)+' - '+days[days.length-1].slice(8,10):(days[0]||'-').slice(8,10)||'-';
  const info=[['Tahun',years.join(' - ')||'-'],['Bulan',monthsLabel.join(' - ')||'-'],['Tanggal',dayNums]];
  const methodRows=[
    ['Cash',debitBy.CASH,creditBy.CASH],['QRIS',debitBy.QRIS,creditBy.QRIS],['Transfer',debitBy.TRANSFER,creditBy.TRANSFER],
    ...(debitOther||creditOther?[['Lainnya',debitOther,creditOther]]:[])
  ];
  const rows=list.map((x,i)=>{
    const n=expenseReportAmount(x.NOMINAL), debit=isDebit(x), m=String(x.METODE_TRANSAKSI||'').toUpperCase();
    const cells=methods.map(k=>`<td class="a">${m===k?R(n):''}</td>`).join('');
    const other=methods.includes(m)?'':R(n);
    return `<tr><td class="c">${i+1}</td><td class="c">${expenseReportDate(expenseReportDay(x.TANGGAL))}</td><td>${E(x.EXPENSE_ID||'-')}</td><td>${E(x.KETERANGAN||'-')}</td>
      <td class="c">${debit?'DEBIT':''}</td><td class="c">${debit?'':'KREDIT'}</td>${cells}<td class="a">${other}</td></tr>`;
  }).join('')||'<tr><td colspan="10" class="c">Tidak ada transaksi yang cocok.</td></tr>';
  const html=`<h1>Laporan Harian Keuangan Fortuna Laundry</h1>
  <div class="report-head">
    <div class="period">Periode: ${E(monthsLabel.join(' / ')||'-')} ${E(years.join(' / ')||'')} · Tanggal: ${E(dayNums)}</div>
    <div class="kpis">
      <div class="kpi"><b>TOTAL DEBIT</b><strong>${R(totalDebit)}</strong></div>
      <div class="kpi"><b>TOTAL KREDIT</b><strong>${R(totalCredit)}</strong></div>
      <div class="kpi balance"><b>SALDO BERSIH</b><strong>${R(saldo)}</strong></div>
    </div>
    <table class="method-summary"><tbody>${methodRows.map(r=>`<tr><td>Debit — ${r[0]}</td><td>${R(r[1])}</td><td></td><td>Kredit — ${r[0]}</td><td>${R(r[2])}</td></tr>`).join('')}</tbody></table>
  </div>
  <table class="rep"><thead>
    <tr><th rowspan="2">No</th><th rowspan="2">Tanggal</th><th rowspan="2">ID</th><th rowspan="2">Keterangan</th><th colspan="2">Kategori</th><th colspan="4">Metode/Nominal</th></tr>
    <tr><th>DEBIT</th><th>KREDIT</th>${methods.map(k=>`<th>${k}</th>`).join('')}<th>LAINNYA</th></tr>
  </thead><tbody>${rows}</tbody></table>
  <div class="foot">Dicetak dari Fortuna Laundry Dashboard • ${new Date().toLocaleString('id-ID')}</div>`;
  openExpenseReport(html,'Laporan Harian Keuangan — Fortuna Laundry');
}

function printKgReport(){
  const data=buildKgExportData();
  if(!data.rows.length){toast('Tidak ada data KG sesuai filter.',false);return;}
  const from=$('kgDateFrom')?.value||'',to=$('kgDateTo')?.value||'',inst=$('kgInstitutionFilter')?.value||'ALL';
  const rows=data.rows.map((r,i)=>'<tr><td class="no">'+(i+1)+'</td><td class="tgl">'+printEscape(kgDateLabel(r.TANGGAL))+'</td><td>'+printEscape(r.INSTANSI)+'</td><td class="amount">'+printEscape(kgFormat(r.TOTAL_BERAT))+' KG</td><td>'+printEscape(r.KETERANGAN||'—')+'</td></tr>').join('');
  const subtitle=data.rows.length+' catatan • Instansi: '+inst+' • Periode: '+(from?kgDateLabel(from):'Awal')+' s/d '+(to?kgDateLabel(to):'Sekarang');
  openPrintDocument('Laporan Total Kilogram — Fortuna Laundry',subtitle,'<table><thead><tr><th class="no">No</th><th>Tanggal</th><th>Instansi</th><th class="amount">Total Berat</th><th>Keterangan</th></tr></thead><tbody>'+rows+'</tbody></table><div class="total">Total berat: '+printEscape(kgFormat(data.total))+' KG</div>','');
}
