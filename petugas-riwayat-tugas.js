// RIWAYAT TUGAS PETUGAS - SUMBER DATA DATABASE
document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('sipkj_token');
    const role = localStorage.getItem('sipkj_role');
    if (!token || role !== 'petugas') {
        window.location.href = '../auth/login.html';
        return;
    }
    normalizeStatusFilter();
    await loadPetugasProfile();
    await loadRiwayatTugas();

    // ✅ Event: tombol Cari + auto-apply saat dropdown bulan/status/prioritas berubah
    document.getElementById('btnFilter')?.addEventListener('click', filterHistory);
    ['dateFilter', 'statusFilter', 'priorityFilter'].forEach(id => {
        document.getElementById(id)?.addEventListener('change', filterHistory);
    });
});

function normalizeStatusFilter() {
    const sel = document.getElementById('statusFilter');
    if (!sel) return;
    sel.removeAttribute('disabled');
    sel.innerHTML = '<option value="semua">Semua Status</option><option value="selesai" selected>Selesai</option>';
}
function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
}
async function loadPetugasProfile() {
    try {
        const r = await API.get(API_CONFIG.ENDPOINTS.GET_PROFILE);
        if (!r.success) throw new Error(r.message || 'Profil gagal dimuat');
        const u = r.data;
        API.setUserData(u);
        ['petugasName','userName','topbarUserName'].forEach(id => {
            const el=document.getElementById(id); if(el) el.textContent=u.username || 'Petugas';
        });
    } catch(e) { console.error('Profil petugas:',e); }
}

// ========================================
// IKON SVG
// ========================================
const ICON_WARNING = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" width="13" height="13" style="flex-shrink:0;"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
const ICON_DOT = '<svg viewBox="0 0 24 24" fill="currentColor" width="10" height="10" style="flex-shrink:0;"><circle cx="12" cy="12" r="6"/></svg>';
const ICON_CHECK_CIRCLE = '<svg viewBox="0 0 24 24" fill="none" width="14" height="14" style="flex-shrink:0;"><circle cx="12" cy="12" r="10" fill="#07966c"/><polyline points="8 12 11 15 16 9" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function getPriorityInfo(value) {
    const v = String(value || 'sedang').toLowerCase();
    if (v === 'tinggi') return { text: 'Prioritas Tinggi', label: 'Prioritas Tinggi', cls: 'high',   icon: ICON_WARNING, color: '#e11d48', bg: '#fff0f2', border: '#ffdae1' };
    if (v === 'rendah') return { text: 'Prioritas Rendah', label: 'Rendah',          cls: 'low',    icon: ICON_DOT,     color: '#059669', bg: '#eafff5', border: '#cdf5e3' };
    return { text: 'Prioritas Sedang', label: 'Sedang', cls: 'medium', icon: ICON_DOT, color: '#c17a00', bg: '#fff8e8', border: '#ffedc5' };
}

// ========================================
// ✅ BARU: Helper kunci bulan "YYYY-MM"
// ========================================
function getMonthKey(dateStr) {
    if (!dateStr) return null;
    const d = new Date(String(dateStr).replace(' ', 'T'));
    if (isNaN(d.getTime())) return null;
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// Tanggal utama sebuah item riwayat (untuk filter bulan)
function getItemDate(item) {
    return item.status_selesai_at || item.updated_at || item.created_at;
}

// ========================================
// ✅ BARU: Bangun opsi bulan dari data riwayat
// ========================================
function buildMonthOptions() {
    const sel = document.getElementById('dateFilter');
    if (!sel) return;

    const keys = new Set();
    riwayatData.forEach(item => {
        const k = getMonthKey(getItemDate(item));
        if (k) keys.add(k);
    });

    // Urutkan terbaru di atas
    const sorted = [...keys].sort().reverse();

    sel.innerHTML = '<option value="semua">Semua Bulan</option>' +
        sorted.map(k => {
            const [y, m] = k.split('-');
            const label = new Date(y, m - 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
            return `<option value="${k}">${label}</option>`;
        }).join('');
}

let riwayatData = [];
async function loadRiwayatTugas() {
    const tbody=document.getElementById('historyTable');
    const empty=document.getElementById('emptyMessage');
    if(!tbody) return;
    tbody.innerHTML='<tr><td colspan="7" style="text-align:center;padding:35px">Memuat riwayat dari database...</td></tr>';
    try {
        const r=await API.get(API_CONFIG.ENDPOINTS.PETUGAS_RIWAYAT);
        if(!r.success) throw new Error(r.message||'Gagal mengambil riwayat');
        riwayatData=Array.isArray(r.data)?r.data:[];
        buildMonthOptions();          // ✅ isi dropdown bulan
        renderRiwayat(riwayatData);
    } catch(e) {
        console.error(e);
        buildMonthOptions();          // tetap bangun opsi (kosong) agar rapi
        tbody.innerHTML=`<tr><td colspan="7" style="text-align:center;padding:35px;color:#dc2626">Gagal memuat riwayat tugas.<br><small>${escapeHTML(e.message)}</small></td></tr>`;
        if(empty) empty.hidden=true;
    }
}

// ========================================
// renderRiwayat (INLINE-STYLE, ANTI CACHE CSS)
// ========================================
function renderRiwayat(data) {
    const tbody = document.getElementById('historyTable');
    const empty = document.getElementById('emptyMessage');
    if (!tbody) return;
    tbody.innerHTML = '';

    if (!data.length) {
        if (empty) empty.hidden = false;
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:35px;color:#94a3b8">Belum ada tugas yang cocok dengan filter.</td></tr>';
        return;
    }
    if (empty) empty.hidden = true;

    const priorityStyles = {
        tinggi:  { bg: '#fff0f2', color: '#e11d48', border: '#ffdae1', label: 'Prioritas Tinggi', icon: ICON_WARNING },
        sedang:  { bg: '#fff8e8', color: '#c17a00', border: '#ffedc5', label: 'Sedang',          icon: ICON_DOT },
        rendah:  { bg: '#eafff5', color: '#07966c', border: '#cdf5e3', label: 'Rendah',          icon: ICON_DOT }
    };

    data.forEach((item, index) => {
        const pKey = String(item.prioritas || 'sedang').toLowerCase();
        const p = priorityStyles[pKey] || priorityStyles.sedang;

        const date = new Date(String(getItemDate(item)).replace(' ', 'T'));
        const dateText = isNaN(date) ? '-' : date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
        const timeText = isNaN(date) ? '' : date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

        const tr = document.createElement('tr');
        tr.dataset.id = item.id;
        tr.dataset.priority = p.label;

        const priorityBadge = `
            <span style="display:inline-flex;align-items:center;gap:6px;
                         padding:6px 12px;border-radius:30px;
                         font-size:11px;font-weight:600;white-space:nowrap;
                         background:${p.bg};color:${p.color};border:1px solid ${p.border};">
                ${p.icon}
                ${p.label}
            </span>`;

        const statusBadge = `
            <span style="display:inline-flex;align-items:center;gap:6px;
                         padding:6px 12px;border-radius:30px;
                         font-size:11px;font-weight:600;white-space:nowrap;
                         background:#e9fff6;color:#07966c;border:1px solid #c9f4e2;">
                ${ICON_CHECK_CIRCLE}
                Selesai
            </span>`;

        tr.innerHTML = `
            <td style="padding:16px">${index + 1}</td>
            <td style="padding:16px;font-weight:600">${escapeHTML(item.judul)}</td>
            <td style="padding:16px">${escapeHTML(item.lokasi)}</td>
            <td style="padding:16px">${priorityBadge}</td>
            <td style="padding:16px">${statusBadge}</td>
            <td style="padding:16px">${dateText}<small style="display:block;color:#94a3b8">${timeText}</small></td>
            <td style="padding:16px;text-align:center">
                <button type="button" onclick="viewDetail(${Number(item.id)})">Lihat</button>
            </td>`;
        tbody.appendChild(tr);
    });
}

// ========================================
// ✅ DIPERBAIKI: filterHistory gabungan (Bulan + Status + Prioritas)
// ========================================
function filterHistory() {
    const bulan    = document.getElementById('dateFilter')?.value    || 'semua';
    const status   = document.getElementById('statusFilter')?.value  || 'semua';
    const priority = document.getElementById('priorityFilter')?.value || 'semua';

    let filtered = riwayatData;

    // 1. Filter bulan
    if (bulan !== 'semua') {
        filtered = filtered.filter(x => getMonthKey(getItemDate(x)) === bulan);
    }

    // 2. Filter status
    if (status !== 'semua') {
        filtered = filtered.filter(x => String(x.status || '').toLowerCase() === status);
    }

    // 3. Filter prioritas (tetap kompatibel dengan logika lama)
    if (priority !== 'semua') {
        filtered = filtered.filter(x => getPriorityInfo(x.prioritas).text.replace('Prioritas ', '') === priority);
    }

    renderRiwayat(filtered);
}

function viewDetail(id) { window.location.href=`p-detail-pengaduan.html?id=${encodeURIComponent(id)}`; }
function handleLogout() {
    if(confirm('Apakah Anda yakin ingin logout?')) {
        localStorage.removeItem('sipkj_token'); localStorage.removeItem('sipkj_user'); localStorage.removeItem('sipkj_role');
        window.location.href='../auth/login.html';
    }
}
function toggleSidebar() { document.querySelector('.sidebar')?.classList.toggle('active'); }