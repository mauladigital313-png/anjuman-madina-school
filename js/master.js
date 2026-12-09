'use strict';

function renderMasterReport() {
  const container = document.getElementById('masterReportContainer');
  const dt = getSelectedDateDDMMYYYY();
  let totalFlagged = 0;

  const html = CLASSES.map((c) => {
    const flagged = (appState.classes[c.key] || []).filter(isStudentFlagged);
    totalFlagged += flagged.length;
    if (flagged.length === 0) return '';

    const rows = flagged.map((st) => {
      const safeId = escapeHtml(st.id);
      const cleanPhone = String(st.mobile || '').replace(/\D/g, '');
      const hasPhone = cleanPhone.length >= 10;
      const isSent = Boolean(appState.sentToday && appState.sentToday[`${dt}|${st.id}`]);

      const badges = [];
      if (st.haziri) badges.push(`<span class="px-2 py-0.5 rounded-md bg-red-100 text-red-800 text-[11px] font-bold">❌ ${escapeHtml(st.haziri)}</span>`);
      if (st.sabaq) badges.push(`<span class="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[11px] font-bold">📖 ${escapeHtml(st.sabaq)}</span>`);
      if (st.uniform) badges.push(`<span class="px-2 py-0.5 rounded-md bg-sky-100 text-sky-900 text-[11px] font-bold">👔 ${escapeHtml(st.uniform)}</span>`);

      return `
        <div class="p-3 rounded-xl border ${isSent ? 'border-emerald-200 bg-emerald-50/40' : 'border-gray-200 bg-white'} flex items-center justify-between gap-2">
          <div class="min-w-0 space-y-1">
            <p class="text-sm font-extrabold text-gray-900 truncate">${escapeHtml(st.name)}</p>
            <div class="flex items-center flex-wrap gap-1">${badges.join('')}</div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            ${hasPhone ? `<a href="tel:${escapeHtml(cleanPhone)}" class="px-2.5 py-2 rounded-xl bg-sky-100 hover:bg-sky-200 text-sky-800 text-xs font-bold">📞</a>` : ''}
            <button onclick="sendStudentWhatsApp('${c.key}', '${safeId}')"
              class="px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${isSent ? 'bg-emerald-100 text-emerald-800' : 'bg-green-600 hover:bg-green-700 text-white shadow-sm'}">
              ${isSent ? '✓ भेज दिया' : '📲 WhatsApp'}
            </button>
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="bg-white rounded-2xl p-4 shadow-sm border border-emerald-100 space-y-2.5">
        <div class="flex items-center justify-between border-b border-gray-100 pb-2">
          <h3 class="text-base font-extrabold text-emerald-950">${escapeHtml(c.label)} <span class="text-xs font-bold text-red-700">(${flagged.length})</span></h3>
          <button onclick="openClassAttendance('${c.key}')" class="text-xs font-bold text-emerald-700 hover:underline cursor-pointer">क्लास खोलें →</button>
        </div>
        <div class="space-y-2">${rows}</div>
      </div>
    `;
  }).join('');

  document.getElementById('masterTotalFlaggedBadge').textContent = `कुल पैगाम: ${totalFlagged}`;
  container.innerHTML = totalFlagged > 0
    ? html
    : `<div class="bg-white rounded-2xl p-10 text-center border border-dashed border-emerald-200 text-emerald-800 font-bold text-sm">🎉 माशाअल्लाह! आज किसी भी क्लास में कोई गैर हाज़िर या सबक/यूनिफॉर्म कमी दर्ज नहीं है।</div>`;
}
