// ========================================
// DETAIL PENGADUAN - JavaScript (DATABASE MODE)
// ========================================

const STATUS_ORDER = ['diajukan', 'verifikasi', 'proses', 'selesai'];
const STATUS_LABELS = {
    'diajukan': 'Diajukan', 'baru': 'Diajukan', 'verifikasi': 'Verifikasi',
    'proses': 'Proses', 'selesai': 'Selesai', 'ditolak': 'Ditolak'
};
const KATEGORI_LABELS = {
    'permukaan': 'Permukaan Jalan', 'drainase': 'Drainase',
    'fasilitas': 'Fasilitas Jalan', 'marka': 'Marka Jalan', 'lainnya': 'Lainnya'
};

(function() {
    const token = localStorage.getItem('sipkj_token');
    if (!token) {
        window.location.href = '../auth/login.html';
        return;
    }
})();

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    if (sidebar) sidebar.classList.toggle('open');
    if (overlay) overlay.classList.toggle('show');
}

function handleLogout() {
    if (confirm('Apakah Anda yakin ingin keluar?')) {
        localStorage.removeItem('sipkj_token');
        localStorage.removeItem('sipkj_user');
        localStorage.removeItem('sipkj_role');
        window.location.href = '../auth/login.html';
    }
}

function updateUserInfo() {
    const userData = localStorage.getItem('sipkj_user');
    if (userData) {
        try {
            const user = JSON.parse(userData);
            const el = document.getElementById('userName');
            if (el) el.textContent = user.username || 'User';
        } catch (e) { console.error('Error parsing user data:', e); }
    }
}

function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(String(dateString).replace(' ', 'T'));
    if (isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString('id-ID', { 
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' 
    });
}

function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function renderStatusTimeline(status, createdAt, statusLog = []) {
    const container = document.getElementById('statusTimeline');
    if (!container) return;
    
    container.innerHTML = '';
    const normalizedStatus = (status || 'diajukan').toLowerCase().trim();
    let currentIndex = STATUS_ORDER.indexOf(normalizedStatus);
    if (normalizedStatus === 'baru') currentIndex = 0;
    
    const getLogDate = (statusKey) => {
        const log = statusLog.find(l => (l.status || '').toLowerCase() === statusKey);
        return log ? formatDate(log.created_at) : null;
    };
    
    if (normalizedStatus === 'ditolak') {
        STATUS_ORDER.forEach((statusItem) => {
            container.appendChild(createTimelineItem(statusItem, 'pending', '-'));
        });
        const ditolakItem = document.createElement('div');
        ditolakItem.className = 'timeline-item rejected';
        ditolakItem.innerHTML = `
            <div class="timeline-icon"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></div>
            <div class="timeline-content">
                <div class="timeline-title" style="color: #dc2626;">Ditolak</div>
                <div class="timeline-date">${getLogDate('ditolak') || formatDate(createdAt)}</div>
            </div>`;
        container.appendChild(ditolakItem);
        return;
    }
    
    STATUS_ORDER.forEach((statusItem, index) => {
        let stateClass = 'pending';
        let dateText = '-';
        
        if (currentIndex >= 0) {
            if (index < currentIndex) {
                stateClass = 'completed';
                dateText = statusItem === 'diajukan' ? formatDate(createdAt) : (getLogDate(statusItem) || '-');
            } else if (index === currentIndex) {
                if (normalizedStatus === 'selesai') {
                    stateClass = 'completed';
                } else {
                    stateClass = 'active';
                }
                dateText = statusItem === 'diajukan' ? formatDate(createdAt) : (getLogDate(statusItem) || '-');
            }
        }
        container.appendChild(createTimelineItem(statusItem, stateClass, dateText));
    });
}

function createTimelineItem(status, stateClass, dateText) {
    const item = document.createElement('div');
    item.className = `timeline-item ${stateClass}`;
    
    let iconHtml = '';
    if (stateClass === 'completed' || stateClass === 'active') {
        iconHtml = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>`;
    }
    
    item.innerHTML = `
        <div class="timeline-icon">${iconHtml}</div>
        <div class="timeline-content">
            <div class="timeline-title">${STATUS_LABELS[status] || status}</div>
            <div class="timeline-date">${dateText}</div>
        </div>
    `;
    return item;
}

// FUNGSI BARU: Render Foto berdasarkan Status dengan Fallback 404
function renderFotoByStatus(status, fotoAwal, fotoProses, fotoSelesai) {
    const fotoGrid = document.getElementById('fotoGrid');
    const fotoSection = document.getElementById('fotoSection');
    
    if (!fotoGrid || !fotoSection) return;
    
    // Setup Grid Berjejer ke Kanan
    fotoGrid.style.display = 'grid';
    fotoGrid.style.gridTemplateColumns = 'repeat(auto-fill, minmax(200px, 1fr))';
    fotoGrid.style.gap = '16px';
    fotoGrid.style.marginTop = '12px';
    fotoGrid.innerHTML = ''; 
    let adaFoto = false;

    const getFullUrl = (foto) => {
        if (!foto) return '';
        if (foto.startsWith('/sipkj/')) return window.location.origin + foto;
        if (foto.startsWith('http') || foto.startsWith('data:')) return foto;
        return window.location.origin + '/sipkj/backend/uploads/' + foto;
    };

    const createFotoElement = (src, labelText = '', color = '#3b82f6') => {
        const div = document.createElement('div');
        div.style.borderRadius = '8px';
        div.style.overflow = 'hidden';
        div.style.aspectRatio = '4/3';
        div.style.cursor = 'pointer';
        div.style.position = 'relative';
        div.style.backgroundColor = '#f1f5f9'; // Warna abu-abu dasar
        
        let badge = labelText ? `<span style="position:absolute;top:8px;left:8px;background:${color};color:white;padding:4px 8px;border-radius:4px;font-size:10px;font-weight:bold;z-index:10;">${labelText}</span>` : '';
        
        // Gambar dengan onerror fallback jika file tidak ada
        div.innerHTML = `
            ${badge}
            <img src="${src}" alt="Foto" style="width:100%;height:100%;object-fit:cover;" 
                 onerror="this.style.display='none'; this.parentElement.innerHTML='${badge}<div style=\\'display:flex;align-items:center;justify-content:center;height:100%;color:#94a3b8;font-size:12px;text-align:center;padding:10px;\\'>Gambar tidak ditemukan</div>';">
        `;
        
        const img = div.querySelector('img');
        if (img) img.onclick = () => window.open(src, '_blank');
        
        return div;
    };

    // LOGIKA BERDASARKAN STATUS:
    const s = (status || 'diajukan').toLowerCase();

    // 1. Selalu Tampilkan Foto Awal (Foto Laporan Masyarakat)
    if (fotoAwal && fotoAwal.length > 0) {
        const title = document.createElement('h4');
        title.style.cssText = 'font-size: 14px; font-weight: 600; color: #475569; margin: 10px 0 5px 0; grid-column: 1 / -1;';
        title.textContent = 'Foto Laporan Awal (Masyarakat)';
        fotoGrid.appendChild(title);
        fotoAwal.forEach(foto => { if (foto) fotoGrid.appendChild(createFotoElement(getFullUrl(foto))); });
        adaFoto = true;
    }

    // Foto proses hanya ditampilkan mulai status proses.
    if (s === 'proses' || s === 'selesai') {
        if (fotoProses && fotoProses.length > 0) {
            const title = document.createElement('h4');
            title.style.cssText = 'font-size:14px;font-weight:600;color:#d97706;margin:15px 0 5px;grid-column:1/-1;border-top:1px solid #e2e8f0;padding-top:10px;';
            title.textContent = 'Dokumentasi Proses Penanganan (Petugas)';
            fotoGrid.appendChild(title);
            fotoProses.forEach(foto => { if (foto) fotoGrid.appendChild(createFotoElement(getFullUrl(foto), 'PROSES', '#f59e0b')); });
            adaFoto = true;
        }
    }

    // Foto hasil akhir hanya ditampilkan setelah status selesai.
    if (s === 'selesai' && fotoSelesai && fotoSelesai.length > 0) {
        const title = document.createElement('h4');
        title.style.cssText = 'font-size:14px;font-weight:600;color:#059669;margin:15px 0 5px;grid-column:1/-1;border-top:1px solid #e2e8f0;padding-top:10px;';
        title.textContent = 'Dokumentasi Hasil Akhir (Selesai)';
        fotoGrid.appendChild(title);
        fotoSelesai.forEach(foto => { if (foto) fotoGrid.appendChild(createFotoElement(getFullUrl(foto), 'SELESAI', '#10b981')); });
        adaFoto = true;
    }

    fotoSection.style.display = adaFoto ? 'block' : 'none';
}

async function loadDetailPengaduan() {
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');
    
    if (!id) { alert('ID pengaduan tidak ditemukan'); window.history.back(); return; }
    const judulEl = document.getElementById('detailJudul');
    if (judulEl) judulEl.textContent = 'Memuat data...';
    
    try {
        const token = localStorage.getItem('sipkj_token');
        const url = API_CONFIG.BASE_URL + API_CONFIG.ENDPOINTS.DETAIL_PENGADUAN + '?id=' + encodeURIComponent(id);
        
        const response = await fetch(url, {
            method: 'GET', 
            headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' },
            cache: 'no-store' 
        });
        
        if (response.status === 401) {
            localStorage.removeItem('sipkj_token'); window.location.href = '../auth/login.html'; return;
        }
        
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.message || 'Pengaduan tidak ditemukan');
        
        const data = result.data;
        
        const statusBadge = document.getElementById('statusBadge');
        const statusColors = { 'diajukan': '#1e3a5f', 'baru': '#1e3a5f', 'verifikasi': '#d97706', 'proses': '#f59e0b', 'selesai': '#059669', 'ditolak': '#dc2626' };
        
        if (statusBadge) {
            const currentStatus = (data.status || 'diajukan').toLowerCase();
            statusBadge.textContent = STATUS_LABELS[currentStatus] || capitalize(currentStatus);
            statusBadge.style.backgroundColor = statusColors[currentStatus] || '#1e3a5f';
            statusBadge.style.color = '#ffffff';
        }
        
        const pelaporName = document.getElementById('pelaporName');
        if (pelaporName) {
            const nama = data.nama_pelapor || data.pelapor;
            pelaporName.textContent = (nama && nama !== 'Unknown') ? nama : 'Masyarakat';
        }
        
        if (document.getElementById('detailDate')) document.getElementById('detailDate').textContent = formatDate(data.created_at);
        if (judulEl) judulEl.textContent = data.judul || '-';
        
        const kategoriBadge = document.getElementById('detailKategori');
        if (kategoriBadge) {
            const kategoriText = data.kategori_label || KATEGORI_LABELS[(data.kategori || '').toLowerCase()] || capitalize(data.kategori);
            kategoriBadge.textContent = kategoriText || '-';
        }
        
        if (document.getElementById('detailDeskripsi')) document.getElementById('detailDeskripsi').textContent = data.deskripsi || 'Tidak ada deskripsi';
        if (document.getElementById('detailLokasi')) document.getElementById('detailLokasi').textContent = data.lokasi || '-';
        
        const mapsLink = document.getElementById('mapsLink');
        if (mapsLink) {
            if (data.maps_link) { mapsLink.href = data.maps_link; mapsLink.style.display = 'inline-flex'; }
            else { mapsLink.style.display = 'none'; }
        }
        
        // Panggil fungsi render foto
        renderFotoByStatus(data.status, data.foto || [], data.foto_proses || [], data.foto_selesai || []);
        renderStatusTimeline(data.status, data.created_at, data.status_log || []);
        
    } catch (error) {
        console.error('❌ Error loading detail:', error);
        if (judulEl) { judulEl.textContent = 'Gagal memuat data'; judulEl.style.color = '#ef4444'; }
        if (document.getElementById('detailDeskripsi')) document.getElementById('detailDeskripsi').textContent = error.message;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    updateUserInfo();
    loadDetailPengaduan();
});