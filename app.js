(() => {
  const cfg = window.MLPR_CONFIG || {};
  const configured = cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_URL.includes('ใส่ ') && !cfg.SUPABASE_ANON_KEY.includes('ใส่ ');
  const $ = (id) => document.getElementById(id);
  const staff = ['ปอร์','แนน','ปาล์ม','ซัน'];
  const types = ['MLPR','MNPR','Reconfirm','LOG','TXN Manual','CCTV (Audit)','Temp สอบถาม','รถขบวนเสด็จ','QC'];
  const months = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
  let supabase = null, entries = [], holidayOverrides = {}, isAdmin = false, calYear = 2027, calMonth = 0;
  const fmt = (n) => Number(n || 0).toLocaleString('th-TH');
  const dateStr = (y,m,d) => `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  const selectedYear = () => Number($('yearSelect').value);
  const selectedMonth = () => Number($('monthSelect').value);
  const inSelectedMonth = (s) => s.startsWith(`${selectedYear()}-${String(selectedMonth()+1).padStart(2,'0')}-`);
  const isDefaultOff = (date) => [0,1].includes(new Date(`${date}T12:00:00`).getDay());
  function setupOptions(){
    months.forEach((m,i)=>$('monthSelect').add(new Option(m,i)));
    $('monthSelect').value = 0;
    staff.forEach(n=>{$('entryEmployee').add(new Option(n,n));$('employeeFilter').add(new Option(n,n));});
    types.forEach(n=>$('entryType').add(new Option(n,n)));
    $('entryDate').value = '2027-01-01';
  }
  function say(id,msg,err=false){$(id).textContent=msg;$(id).style.color=err?'#b74337':'#2563a8';}
  async function loadData(){
    if(!supabase){render();return;}
    const start = `${selectedYear()}-${String(selectedMonth()+1).padStart(2,'0')}-01`;
    const endDate = new Date(selectedYear(),selectedMonth()+1,0).getDate();
    const end = dateStr(selectedYear(),selectedMonth(),endDate);
    const [{data,error},{data:holidays,error:he}] = await Promise.all([
      supabase.from('work_entries').select('*').gte('work_date',start).lte('work_date',end).order('work_date',{ascending:false}).order('created_at',{ascending:false}),
      supabase.from('holidays').select('*').gte('work_date',start).lte('work_date',end)
    ]);
    if(error){say('formMessage','โหลดข้อมูลไม่สำเร็จ: '+error.message,true);return;}
    if(he){say('formMessage','อ่านวันหยุดไม่สำเร็จ: '+he.message,true);}
    entries=data||[]; holidayOverrides={}; (holidays||[]).forEach(h=>holidayOverrides[h.work_date]=h.is_holiday);
    render(); if(isAdmin) renderCalendar();
  }
  function render(){
    const emp=$('employeeFilter').value;
    const visible=entries.filter(e=>emp==='ทั้งหมด'||e.employee===emp);
    const total=visible.reduce((a,e)=>a+Number(e.quantity),0);
    $('totalMonth').textContent=fmt(total); $('countMonth').textContent=fmt(visible.length);
    $('activeStaff').textContent=`${new Set(visible.map(e=>e.employee)).size}/4`;
    $('recordCount').textContent=`${visible.length} รายการ`;
    $('typeSummary').innerHTML=types.map(t=>{const n=visible.filter(e=>e.work_type===t).reduce((a,e)=>a+Number(e.quantity),0);return `<div class="type-row"><span>${t}</span><strong>${fmt(n)}</strong></div>`;}).join('');
    $('recordsBody').innerHTML=visible.length?visible.map(e=>`<tr><td>${new Date(e.work_date+'T12:00:00').toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'2-digit'})}</td><td>${esc(e.employee)}</td><td>${esc(e.work_type)}</td><td class="num">${fmt(e.quantity)}</td><td class="admin-col">${isAdmin?`<button class="record-action" data-edit="${e.id}">แก้ไข</button> <button class="record-action" data-delete="${e.id}">ลบ</button>`:'—'}</td></tr>`).join(''):'<tr><td colspan="5" class="empty">ยังไม่มีข้อมูลในเดือนนี้</td></tr>';
    document.body.classList.toggle('is-admin',isAdmin);
  }
  function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  async function submitEntry(ev){ev.preventDefault();if(!supabase){say('formMessage','ยังไม่ได้เชื่อมต่อฐานข้อมูล กรุณาตั้งค่า config.js ก่อน',true);return;}
    const row={work_date:$('entryDate').value,employee:$('entryEmployee').value,work_type:$('entryType').value,quantity:Number($('entryQty').value)};
    const {error}=await supabase.from('work_entries').insert(row);if(error){say('formMessage','บันทึกไม่สำเร็จ: '+error.message,true);return;}
    $('entryQty').value='';say('formMessage','บันทึกข้อมูลเรียบร้อยแล้ว');await loadData();
  }
  async function login(ev){ev.preventDefault();if(!supabase){say('loginMessage','ยังไม่ได้ตั้งค่าฐานข้อมูล',true);return;}
    const {data,error}=await supabase.auth.signInWithPassword({email:$('adminEmail').value,password:$('adminPassword').value});
    if(error){say('loginMessage','เข้าสู่ระบบไม่สำเร็จ กรุณาตรวจสอบอีเมลและรหัสผ่าน',true);return;}
    const role=data.user?.app_metadata?.role;if(role!=='admin'){await supabase.auth.signOut();say('loginMessage','บัญชีนี้ยังไม่ได้รับสิทธิ์ Admin',true);return;}
    isAdmin=true;$('adminDialog').close();$('adminPanel').classList.remove('hidden');await loadData();
  }
  async function logout(){await supabase.auth.signOut();isAdmin=false;$('adminPanel').classList.add('hidden');render();}
  async function deleteEntry(id){if(!confirm('ยืนยันลบรายการนี้ใช่หรือไม่?'))return;const {error}=await supabase.from('work_entries').delete().eq('id',id);if(error){alert('ลบไม่สำเร็จ: '+error.message);return;}await loadData();}
  async function editEntry(id){const row=entries.find(x=>String(x.id)===String(id));if(!row)return;const quantity=prompt('แก้ไขจำนวนยอด',String(row.quantity));if(quantity===null)return;const n=Number(quantity);if(!Number.isInteger(n)||n<1){alert('กรุณาระบุจำนวนเต็มตั้งแต่ 1 ขึ้นไป');return;}const {error}=await supabase.from('work_entries').update({quantity:n}).eq('id',id);if(error){alert('แก้ไขไม่สำเร็จ: '+error.message);return;}await loadData();}
  function holidayStatus(date){return Object.prototype.hasOwnProperty.call(holidayOverrides,date)?holidayOverrides[date]:isDefaultOff(date);}
  function renderCalendar(){
    $('calendarLabel').textContent=`${months[calMonth]} ${calYear+543}`;
    const first=new Date(calYear,calMonth,1).getDay(), days=new Date(calYear,calMonth+1,0).getDate();
    const heads=['อา','จ','อ','พ','พฤ','ศ','ส'].map(x=>`<div class="day-head">${x}</div>`).join('');
    let cells='';for(let i=0;i<first;i++)cells+='<div></div>';
    for(let d=1;d<=days;d++){const date=dateStr(calYear,calMonth,d),off=holidayStatus(date);cells+=`<button class="day-cell ${off?'off':'work'}" data-holiday="${date}"><b>${d}</b><small>${off?'วันหยุด':'วันทำงาน'}</small></button>`;}
    $('holidayCalendar').innerHTML=heads+cells;
  }
  async function toggleHoliday(date){const next=!holidayStatus(date);const payload={work_date:date,is_holiday:next,note:'ปรับโดย Admin'};const {error}=await supabase.from('holidays').upsert(payload,{onConflict:'work_date'});if(error){say('adminMessage','บันทึกวันหยุดไม่สำเร็จ: '+error.message,true);return;}holidayOverrides[date]=next;renderCalendar();say('adminMessage',`${date} เปลี่ยนเป็น${next?'วันหยุด':'วันทำงาน'}แล้ว`);}
  function wire(){
    $('entryForm').addEventListener('submit',submitEntry);$('adminLoginForm').addEventListener('submit',login);
    $('adminOpen').onclick=()=>$('adminDialog').showModal();$('closeDialog').onclick=()=>$('adminDialog').close();$('adminLogout').onclick=logout;
    $('monthSelect').onchange=loadData;$('yearSelect').onchange=loadData;$('employeeFilter').onchange=render;$('refreshBtn').onclick=loadData;
    $('recordsBody').addEventListener('click',e=>{const del=e.target.closest('[data-delete]');const edit=e.target.closest('[data-edit]');if(del&&isAdmin)deleteEntry(del.dataset.delete);if(edit&&isAdmin)editEntry(edit.dataset.edit);});
    $('holidayCalendar').addEventListener('click',e=>{const b=e.target.closest('[data-holiday]');if(b&&isAdmin)toggleHoliday(b.dataset.holiday);});
    $('prevMonth').onclick=()=>{calMonth--;if(calMonth<0){calMonth=11;calYear--;}renderCalendar();};$('nextMonth').onclick=()=>{calMonth++;if(calMonth>11){calMonth=0;calYear++;}renderCalendar();};
  }
  setupOptions();wire();
  if(!configured){$('setupNotice').classList.remove('hidden');say('formMessage','รอการตั้งค่า Supabase ก่อนเริ่มบันทึกข้อมูล');render();return;}
  supabase=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
  supabase.auth.getSession().then(({data})=>{if(data.session?.user?.app_metadata?.role==='admin'){isAdmin=true;$('adminPanel').classList.remove('hidden');}loadData();});
})();
