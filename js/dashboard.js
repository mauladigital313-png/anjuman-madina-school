'use strict';

function computeSchoolStats() {
  let total = 0, present = 0, absent = 0, sabaqIssues = 0, uniformIssues = 0;
  const byClass = {};

  CLASSES.forEach((c) => {
    const list = appState.classes[c.key] || [];
    let cPresent = 0, cAbsent = 0, cSabaq = 0, cUniform = 0;
    list.forEach((st) => {
      if (st.haziri === 'गैर हाज़िर') cAbsent++;
      else cPresent++;
      if (st.sabaq && st.sabaq.trim()) cSabaq++;
      if (st.uniform && st.uniform.trim()) cUniform++;
    });
    const cPct = list.length > 0 ? Math.round((cPresent / list.length) * 100) : 0;
    byClass[c.key] = { total: list.length, present: cPresent, absent: cAbsent, sabaq: cSabaq, uniform: cUniform, pct: cPct };
    total += list.length;
    present += cPresent;
    absent += cAbsent;
    sabaqIssues += cSabaq;
    uniformIssues += cUniform;
  });

  const pct = total > 0 ? Math.round((present / total) * 100) : 0;
  return { total, present, absent, sabaqIssues, uniformIssues, pct, byClass };
}

function buildDailyWhatsAppSummary() {
  const s = computeSchoolStats();
  const school = appState.settings.schoolName || 'अंजुमन मदीना अरबी स्कूल';
  const hijri = getHijriDateDisplay();
  const dt = getSelectedDateDDMMYYYY();

  const classLines = CLASSES.map((c) => {
    const cs = s.byClass[c.key];
    return `• *${c.label}:* कुल ${cs.total} | हाज़िर ${cs.present} | गैर हाज़िर ${cs.absent}${cs.sabaq ? ` | सबक ${cs.sabaq}` : ''}${cs.uniform ? ` | यूनिफॉर्म ${cs.uniform}` : ''}`;
  }).join('\n');

  return (
    `🕌 *${school} — रोज़ाना हाज़िरी रिपोर्ट*\n` +
    `📅 तारीख़: ${dt}${hijri ? ` (${hijri})` : ''}\n\n` +
    `👥 कुल तलबा: *${s.total}*\n` +
    `✅ कुल हाज़िर: *${s.present}* (${s.pct}%)\n` +
    `❌ कुल गैर हाज़िर: *${s.absent}*\n` +
    `📖 सबक कमी: *${s.sabaqIssues}* | 👔 यूनिफॉर्म कमी: *${s.uniformIssues}*\n\n` +
    `📚 *क्लास के हिसाब से तफ़्सीलात:*\n${classLines}`
  );
}

function shareDailySummaryWhatsApp() {
  window.open(`https://wa.me/?text=${encodeURIComponent(buildDailyWhatsAppSummary())}`, '_blank');
}

function printDailyMasterReport() {
  const s = computeSchoolStats();
  const school = appState.settings.schoolName || 'अंजुमन मदीना अरबी स्कूल';
  const dt = getSelectedDateDDMMYYYY();
  const hijri = getHijriDateDisplay();

  const classTableRows = CLASSES.map((c) => {
    const cs = s.byClass[c.key];
    return `<tr>
      <td class="p-1.5 border font-bold">${escapeHtml(c.label)}</td>
      <td class="p-1.5 border text-center">${cs.total}</td>
      <td class="p-1.5 border text-center font-bold text-emerald-700">${cs.present}</td>
      <td class="p-1.5 border text-center font-bold text-red-700">${cs.absent}</td>
      <td class="p-1.5 border text-center">${cs.sabaq}</td>
      <td class="p-1.5 border text-center">${cs.uniform}</td>
      <td class="p-1.5 border text-center font-bold">${cs.pct}%</td>
    </tr>`;
  }).join('');

  document.getElementById('printOnlyMount').innerHTML = `
    <div class="p-5 border-2 border-sky-900 rounded-xl text-gray-800 space-y-4">
      <div class="text-center border-b-2 border-sky-900 pb-2">
        <h2 class="text-xl font-extrabold text-sky-950">🕌 ${escapeHtml(school)}</h2>
        <p class="text-xs text-gray-600">रोज़ाना क्लासवार हाज़िरी रिपोर्ट — तारीख़: ${dt}${hijri ? ` • 🌙 ${escapeHtml(hijri)}` : ''}</p>
      </div>
      <table class="w-full text-xs border-collapse border">
        <thead>
          <tr class="bg-sky-900 text-white">
            <th class="p-1.5 border text-left">क्लास</th>
            <th class="p-1.5 border">कुल</th>
            <th class="p-1.5 border">हाज़िर</th>
            <th class="p-1.5 border">गैर हाज़िर</th>
            <th class="p-1.5 border">सबक</th>
            <th class="p-1.5 border">यूनिफॉर्म</th>
            <th class="p-1.5 border">%</th>
          </tr>
        </thead>
        <tbody>
          ${classTableRows}
          <tr class="bg-sky-50 font-extrabold">
            <td class="p-1.5 border">कुल मीज़ान</td>
            <td class="p-1.5 border text-center">${s.total}</td>
            <td class="p-1.5 border text-center text-emerald-800">${s.present}</td>
            <td class="p-1.5 border text-center text-red-700">${s.absent}</td>
            <td class="p-1.5 border text-center">${s.sabaqIssues}</td>
            <td class="p-1.5 border text-center">${s.uniformIssues}</td>
            <td class="p-1.5 border text-center">${s.pct}%</td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
  window.print();
}

function renderDashboard() {
  const s = computeSchoolStats();
  document.getElementById('heroPresentPct').textContent = `${s.pct}%`;
  document.getElementById('heroPresentCounts').textContent = `${s.present} हाज़िर / ${s.total} कुल तलबा`;
  document.getElementById('heroDatePill').textContent = `📅 ${getSelectedDateDDMMYYYY()}`;

  document.getElementById('kpiTotalStudents').textContent = s.total;
  document.getElementById('kpiAbsentCount').textContent = s.absent;
  document.getElementById('kpiSabaqCount').textContent = s.sabaqIssues;
  document.getElementById('kpiUniformCount').textContent = s.uniformIssues;

  // 1. Complete Class-Wise Table (क्लास के हिसाब से मुकम्मल तालिका)
  const tbody = document.getElementById('dashboardClassTableBody');
  if (tbody) {
    tbody.innerHTML = CLASSES.map((c) => {
      const cs = s.byClass[c.key];
      return `
        <tr onclick="openClassAttendance('${c.key}')" class="hover:bg-sky-50/70 transition cursor-pointer">
          <td class="px-3 py-2.5 font-extrabold text-slate-900 whitespace-nowrap">
            <span class="inline-block w-2.5 h-2.5 rounded-full mr-1.5" style="background:${c.accent}"></span>${escapeHtml(c.label)}
          </td>
          <td class="px-2 py-2.5 text-center font-bold text-slate-700">${cs.total}</td>
          <td class="px-2 py-2.5 text-center font-extrabold text-emerald-700">${cs.present}</td>
          <td class="px-2 py-2.5 text-center font-extrabold text-rose-600">${cs.absent}</td>
          <td class="px-2 py-2.5 text-center font-bold text-amber-700">${cs.sabaq}</td>
          <td class="px-2 py-2.5 text-center font-bold text-sky-700">${cs.uniform}</td>
          <td class="px-3 py-2.5 text-right font-extrabold text-sky-900">${cs.pct}%</td>
        </tr>
      `;
    }).join('') + `
      <tr class="bg-sky-950 text-white font-extrabold">
        <td class="px-3 py-2.5">कुल मीज़ान (Total)</td>
        <td class="px-2 py-2.5 text-center">${s.total}</td>
        <td class="px-2 py-2.5 text-center text-emerald-300">${s.present}</td>
        <td class="px-2 py-2.5 text-center text-rose-300">${s.absent}</td>
        <td class="px-2 py-2.5 text-center text-amber-300">${s.sabaqIssues}</td>
        <td class="px-2 py-2.5 text-center text-sky-300">${s.uniformIssues}</td>
        <td class="px-3 py-2.5 text-right text-amber-300">${s.pct}%</td>
      </tr>
    `;
  }

  // 2. 4 Individual Class Mini-Table Bento Cards
  const grid = document.getElementById('dashboardClassCards');
  if (grid) {
    grid.innerHTML = CLASSES.map((c) => {
      const cs = s.byClass[c.key];
      return `
        <div onclick="openClassAttendance('${c.key}')" class="bento-card rounded-2xl p-4 cursor-pointer space-y-3 border-t-4" style="border-top-color:${c.accent}">
          <div class="flex items-center justify-between gap-2">
            <div>
              <h4 class="text-base font-extrabold text-slate-900">${escapeHtml(c.label)}</h4>
              <span class="text-[11px] font-bold text-slate-500">${c.badge} • हाज़िरी ${cs.pct}%</span>
            </div>
            <span class="px-3 py-1.5 rounded-xl bg-sky-900 text-white text-xs font-bold shrink-0">हाज़िरी लें →</span>
          </div>
          <table class="w-full text-xs border border-slate-100 rounded-lg overflow-hidden">
            <tr class="bg-slate-50 text-slate-500">
              <th class="py-1 font-semibold">कुल</th>
              <th class="py-1 font-semibold">हाज़िर</th>
              <th class="py-1 font-semibold">गैर हाज़िर</th>
              <th class="py-1 font-semibold">सबक</th>
              <th class="py-1 font-semibold">यूनिफॉर्म</th>
            </tr>
            <tr class="text-center font-extrabold text-sm">
              <td class="py-1.5 text-slate-800">${cs.total}</td>
              <td class="py-1.5 text-emerald-700">${cs.present}</td>
              <td class="py-1.5 text-rose-600">${cs.absent}</td>
              <td class="py-1.5 text-amber-600">${cs.sabaq}</td>
              <td class="py-1.5 text-sky-700">${cs.uniform}</td>
            </tr>
          </table>
          <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div class="h-full rounded-full" style="width:${cs.pct}%; background:${c.accent}"></div>
          </div>
        </div>
      `;
    }).join('');
  }
}

function openClassAttendance(classKey) {
  activeClassKey = classKey;
  switchTab('attendance');
}
