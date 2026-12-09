'use strict';

function parseDateParts(dtStr) {
  // Handles dd-mm-yyyy or dd/mm/yyyy
  const clean = String(dtStr || '').trim().replace(/\//g, '-');
  const p = clean.split('-');
  if (p.length === 3) {
    // Check if yyyy-mm-dd
    if (p[0].length === 4) return { day: p[2], month: p[1].padStart(2, '0'), year: p[0] };
    return { day: p[0].padStart(2, '0'), month: p[1].padStart(2, '0'), year: p[2] };
  }
  return { day: '', month: '', year: '' };
}

function populateHistoryYearDropdown() {
  const sel = document.getElementById('histYearFilter');
  if (!sel) return;
  const currentVal = sel.value || 'all';
  const years = new Set([String(new Date().getFullYear())]);
  (appState.history || []).forEach((h) => {
    const { year } = parseDateParts(h.date);
    if (year && year.length === 4) years.add(year);
  });
  const sorted = Array.from(years).sort().reverse();
  sel.innerHTML = `<option value="all">सभी साल</option>` + sorted.map((y) => `<option value="${y}">${y}</option>`).join('');
  if ([...sel.options].some((o) => o.value === currentVal)) sel.value = currentVal;
}

function setHistViewMode(mode) {
  histViewMode = mode;
  const sBtn = document.getElementById('btnHistSummary');
  const lBtn = document.getElementById('btnHistLog');
  if (sBtn) sBtn.className = `px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${mode === 'summary' ? 'bg-sky-900 text-white shadow-sm' : 'text-slate-600'}`;
  if (lBtn) lBtn.className = `px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer ${mode === 'log' ? 'bg-sky-900 text-white shadow-sm' : 'text-slate-600'}`;
  renderHistoryList();
}

function getFilteredHistory() {
  const clsFilter = document.getElementById('histClassFilter')?.value || 'all';
  const monthFilter = document.getElementById('histMonthFilter')?.value || 'all';
  const yearFilter = document.getElementById('histYearFilter')?.value || 'all';
  const q = (document.getElementById('histSearchInput')?.value || '').trim().toLowerCase();

  return (appState.history || []).filter((h) => {
    if (clsFilter !== 'all' && h.classKey !== clsFilter) return false;
    const { month, year } = parseDateParts(h.date);
    if (monthFilter !== 'all' && month !== monthFilter) return false;
    if (yearFilter !== 'all' && year !== yearFilter) return false;
    if (!q) return true;
    return (
      String(h.name || '').toLowerCase().includes(q) ||
      String(h.date || '').toLowerCase().includes(q) ||
      String(h.haziri || '').toLowerCase().includes(q) ||
      String(h.sabaq || '').toLowerCase().includes(q) ||
      String(h.uniform || '').toLowerCase().includes(q)
    );
  });
}

function buildStudentSummaryRows(filtered) {
  const map = {};
  filtered.forEach((h) => {
    const key = `${h.classKey}|${String(h.name || '').trim().toLowerCase()}`;
    if (!map[key]) {
      map[key] = {
        name: h.name || '',
        className: h.className || '',
        mobile: h.mobile || '',
        absentDays: 0,
        sabaqDays: 0,
        uniformDays: 0,
        totalEntries: 0
      };
    }
    if (h.haziri === 'गैर हाज़िर') map[key].absentDays++;
    if (h.sabaq && h.sabaq.trim()) map[key].sabaqDays++;
    if (h.uniform && h.uniform.trim()) map[key].uniformDays++;
    map[key].totalEntries++;
    if (!map[key].mobile && h.mobile) map[key].mobile = h.mobile;
  });
  return Object.values(map).sort((a, b) => b.absentDays - a.absentDays || b.totalEntries - a.totalEntries);
}

function renderHistoryList() {
  populateHistoryYearDropdown();
  const filtered = getFilteredHistory();

  let totAbs = 0, totSab = 0, totUni = 0;
  filtered.forEach((h) => {
    if (h.haziri === 'गैर हाज़िर') totAbs++;
    if (h.sabaq && h.sabaq.trim()) totSab++;
    if (h.uniform && h.uniform.trim()) totUni++;
  });

  document.getElementById('histCountBadge').textContent = filtered.length;
  document.getElementById('histStatTotal').textContent = filtered.length;
  document.getElementById('histStatAbsent').textContent = totAbs;
  document.getElementById('histStatSabaq').textContent = totSab;
  document.getElementById('histStatUniform').textContent = totUni;

  const container = document.getElementById('historyListContainer');
  if (filtered.length === 0) {
    container.innerHTML = `<div class="bg-white rounded-2xl p-8 text-center border border-dashed border-slate-300 text-slate-500 text-sm">इस महीने / फ़िल्टर में कोई रिकॉर्ड नहीं मिला।</div>`;
    return;
  }

  if (histViewMode === 'summary') {
    const summaryRows = buildStudentSummaryRows(filtered);
    container.innerHTML = `
      <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div class="overflow-x-auto">
          <table class="w-full text-xs sm:text-sm">
            <thead class="bg-sky-950 text-white">
              <tr>
                <th class="px-3 py-2.5 text-left">बच्चे का नाम</th>
                <th class="px-2 py-2.5 text-left">क्लास</th>
                <th class="px-2 py-2.5 text-center">गैर हाज़िर</th>
                <th class="px-2 py-2.5 text-center">सबक कमी</th>
                <th class="px-2 py-2.5 text-center">यूनिफॉर्म</th>
                <th class="px-2 py-2.5 text-right">कॉल</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${summaryRows.map((r) => `
                <tr class="hover:bg-sky-50/60">
                  <td class="px-3 py-2.5 font-extrabold text-slate-900">${escapeHtml(r.name)}</td>
                  <td class="px-2 py-2.5 text-xs text-slate-600">${escapeHtml(r.className)}</td>
                  <td class="px-2 py-2.5 text-center font-extrabold ${r.absentDays > 0 ? 'text-rose-600' : 'text-slate-400'}">${r.absentDays} दिन</td>
                  <td class="px-2 py-2.5 text-center font-bold ${r.sabaqDays > 0 ? 'text-amber-700' : 'text-slate-400'}">${r.sabaqDays}</td>
                  <td class="px-2 py-2.5 text-center font-bold ${r.uniformDays > 0 ? 'text-sky-700' : 'text-slate-400'}">${r.uniformDays}</td>
                  <td class="px-2 py-2.5 text-right">${r.mobile ? `<a href="tel:${escapeHtml(r.mobile)}" class="inline-block px-2 py-1 rounded-lg bg-sky-100 text-sky-800 text-xs font-bold">📞</a>` : '—'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.slice(0, 200).map((h) => {
    const badges = [];
    if (h.haziri) badges.push(`<span class="px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[11px] font-bold">❌ ${escapeHtml(h.haziri)}</span>`);
    if (h.sabaq) badges.push(`<span class="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[11px] font-bold">📖 ${escapeHtml(h.sabaq)}</span>`);
    if (h.uniform) badges.push(`<span class="px-2 py-0.5 rounded bg-sky-100 text-sky-900 text-[11px] font-bold">👔 ${escapeHtml(h.uniform)}</span>`);

    return `
      <div class="bg-white rounded-xl p-3 border border-slate-200 flex items-start justify-between gap-2">
        <div class="min-w-0 space-y-1">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="text-[11px] font-bold px-2 py-0.5 rounded bg-sky-100 text-sky-900">${escapeHtml(h.className || '')}</span>
            <span class="text-[11px] font-mono text-slate-500">📅 ${escapeHtml(h.date || '')}</span>
          </div>
          <p class="text-sm font-bold text-slate-900">${escapeHtml(h.name || '')}</p>
          <div class="flex items-center flex-wrap gap-1">${badges.join('')}</div>
        </div>
        ${h.mobile ? `<a href="tel:${escapeHtml(h.mobile)}" class="px-2.5 py-1.5 rounded-lg bg-sky-100 text-sky-800 text-xs font-bold shrink-0">📞</a>` : ''}
      </div>
    `;
  }).join('');
}

function printMonthlyHistoryReport() {
  const filtered = getFilteredHistory();
  const summaryRows = buildStudentSummaryRows(filtered);
  const school = appState.settings.schoolName || 'अंजुमन मदीना अरबी स्कूल';
  const mSel = document.getElementById('histMonthFilter');
  const mLabel = mSel ? mSel.options[mSel.selectedIndex].text : 'पूरा साल';
  const yLabel = document.getElementById('histYearFilter')?.value || 'all';

  document.getElementById('printOnlyMount').innerHTML = `
    <div class="p-5 border-2 border-sky-900 rounded-xl text-gray-800 space-y-3">
      <div class="text-center border-b-2 border-sky-900 pb-2">
        <h2 class="text-xl font-extrabold text-sky-950">🕌 ${escapeHtml(school)}</h2>
        <p class="text-xs text-gray-600">माहवार बच्चे की हाज़िरी रिपोर्ट — ${escapeHtml(mLabel)} (${yLabel === 'all' ? 'सभी साल' : yLabel})</p>
      </div>
      <table class="w-full text-xs border-collapse border">
        <thead>
          <tr class="bg-sky-900 text-white">
            <th class="p-1.5 border text-left">#</th>
            <th class="p-1.5 border text-left">बच्चे का नाम</th>
            <th class="p-1.5 border text-left">क्लास</th>
            <th class="p-1.5 border">गैर हाज़िर (दिन)</th>
            <th class="p-1.5 border">सबक कमी</th>
            <th class="p-1.5 border">यूनिफॉर्म कमी</th>
          </tr>
        </thead>
        <tbody>
          ${summaryRows.map((r, i) => `
            <tr>
              <td class="p-1.5 border">${i + 1}</td>
              <td class="p-1.5 border font-bold">${escapeHtml(r.name)}</td>
              <td class="p-1.5 border">${escapeHtml(r.className)}</td>
              <td class="p-1.5 border text-center font-bold text-red-700">${r.absentDays}</td>
              <td class="p-1.5 border text-center">${r.sabaqDays}</td>
              <td class="p-1.5 border text-center">${r.uniformDays}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
  window.print();
}
