// ========================================
// DASHBOARD PETUGAS - JavaScript
// DATABASE MODE (CONNECTED)
// ========================================

// ========================================
// 1. PROTEKSI HALAMAN
// ========================================
(function () {
    const token = localStorage.getItem('sipkj_token');
    const role = localStorage.getItem('sipkj_role');

    if (!token) {
        window.location.href = '../auth/login.html';
        return;
    }

    if (role !== 'petugas') {
        alert('Akses ditolak. Halaman ini khusus untuk petugas lapangan.');
        window.location.href = '../auth/login.html';
    }
})();

// ========================================
// 2. GLOBAL VARIABLES
// ========================================
let allTugas = [];
let filteredTugas = [];
let currentPage = 1;
const itemsPerPage = 10;

// ========================================
// 3. SIDEBAR
// ========================================
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (sidebar) {
        sidebar.classList.toggle('active');
    }
}

// ========================================
// 4. LOGOUT
// ========================================
function handleLogout() {
    if (confirm('Apakah Anda yakin ingin keluar?')) {
        localStorage.removeItem('sipkj_token');
        localStorage.removeItem('sipkj_user');
        localStorage.removeItem('sipkj_role');
        window.location.href = '../auth/login.html';
    }
}

// ========================================
// 5. UPDATE INFORMASI PETUGAS
// ========================================
async function updatePetugasInfo() {
    try {
        // Fallback ke localStorage jika API wrapper belum siap
        const userDataStr = localStorage.getItem('sipkj_user');
        if (userDataStr) {
            const user = JSON.parse(userDataStr);
            ['petugasName', 'userName', 'topbarUserName'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.textContent = user.username || 'Petugas';
            });
            const kecamatanEl = document.getElementById('petugasKecamatan');
            if (kecamatanEl) kecamatanEl.textContent = user.kecamatan || 'Petugas Lapangan';
        }

        // Update juga dari API jika tersedia
        if (typeof API !== 'undefined' && API.get) {
            const response = await API.get(API_CONFIG.ENDPOINTS.GET_PROFILE);
            if (response && response.success && response.data) {
                const user = response.data;
                API.setUserData(user);
                ['petugasName', 'userName', 'topbarUserName'].forEach(id => {
                    const el = document.getElementById(id);
                    if (el) el.textContent = user.username || 'Petugas';
                });
                const kecamatanEl = document.getElementById('petugasKecamatan');
                if (kecamatanEl) kecamatanEl.textContent = user.kecamatan || 'Petugas Lapangan';
            }
        }
    } catch (error) {
        console.error('Gagal memuat profil petugas:', error);
    }
}

// ========================================
// 6. HELPER FUNCTIONS
// ========================================
function capitalize(str) {
    if (!str) return '-';
    return String(str).charAt(0).toUpperCase() + String(str).slice(1);
}

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, function (char) {
        const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
        return entities[char];
    });
}

// ========================================
// 7. LOAD DATA TUGAS DARI DATABASE
// ========================================
async function loadTugasData() {
    const tbody = document.getElementById('tugasTableBody');

    try {
        console.log('🔄 Memuat data tugas petugas dari database...');

        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align:center;padding:40px;">
                        Memuat data tugas...
                    </td>
                </tr>
            `;
        }

        // Dashboard petugas menampilkan seluruh laporan dari semua kecamatan.
        // Pembatasan per petugas hanya berlaku pada halaman Tugas Saya.
        const endpoint = API_CONFIG.ENDPOINTS.LIST_PENGADUAN || '/pengaduan/list.php';
        
        let response;
        if (typeof API !== 'undefined' && API.get) {
            response = await API.get(endpoint);
        } else {
            // Fallback ke fetch biasa jika API wrapper tidak tersedia
            const token = localStorage.getItem('sipkj_token');
            const res = await fetch(API_CONFIG.BASE_URL + endpoint, {
                method: 'GET',
                headers: {
                    'Authorization': 'Bearer ' + token,
                    'Accept': 'application/json'
                }
            });
            response = await res.json();
        }

        if (!response || !response.success) {
            throw new Error(response?.message || 'Gagal mengambil data tugas.');
        }

        const data = Array.isArray(response.data) ? response.data : [];

        // Tampilkan semua laporan dari semua kecamatan dan semua status.
        allTugas = data;

        console.log('✅ Berhasil memuat tugas:', allTugas.length);

        // Update statistik
        updateStats(allTugas);

        // Terapkan filter awal
        applyFilters();

    } catch (error) {
        console.error('❌ Error loading tugas:', error);

        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align:center;padding:40px;color:#ef4444;">
                        Gagal memuat data.<br>
                        <small>${escapeHTML(error.message)}</small>
                    </td>
                </tr>
            `;
        }
        updateStats([]);
    }
}

// ========================================
// 8. UPDATE STATISTIK DASHBOARD
// ========================================
function updateStats(data) {
    const total = data.length;
    const verifikasi = data.filter(item => String(item.status).toLowerCase() === 'verifikasi').length;
    const proses = data.filter(item => String(item.status).toLowerCase() === 'proses').length;
    const selesai = data.filter(item => String(item.status).toLowerCase() === 'selesai').length;

    const elTotal = document.getElementById('statTotal');
    const elVerifikasi = document.getElementById('statVerifikasi');
    const elProses = document.getElementById('statProses');
    const elSelesai = document.getElementById('statSelesai');

    if (elTotal) elTotal.textContent = total;
    if (elVerifikasi) elVerifikasi.textContent = verifikasi;
    if (elProses) elProses.textContent = proses;
    if (elSelesai) elSelesai.textContent = selesai;

    console.log('📊 Statistik Dashboard:', { total, verifikasi, proses, selesai });
}

// ========================================
// 9. FILTER DAN SEARCH
// ========================================
function applyFilters() {
    const status = document.getElementById('filterStatus')?.value || '';
    const search = document.getElementById('searchInput')?.value.toLowerCase().trim() || '';
    const isNumeric = /^\d+$/.test(search);

    filteredTugas = allTugas.filter(item => {
        const itemStatus = String(item.status || '').toLowerCase();

        // Filter status
        let matchStatus = true;
        if (status) {
            const normalizedStatus = status.toLowerCase() === 'diterima' ? 'verifikasi' : status.toLowerCase();
            matchStatus = itemStatus === normalizedStatus;
        }

        // Filter pencarian
        let matchSearch = true;
        if (search) {
            if (isNumeric) {
                matchSearch = String(item.id || '').includes(search);
            } else {
                const judul = String(item.judul || '').toLowerCase();
                const lokasi = String(item.lokasi || '').toLowerCase();
                const kategori = String(item.kategori || '').toLowerCase();
                matchSearch = judul.includes(search) || lokasi.includes(search) || kategori.includes(search);
            }
        }

        return matchStatus && matchSearch;
    });

    currentPage = 1;
    renderTable();
}

// ========================================
// 10. RENDER TABLE
// ========================================
function renderTable() {
    const tbody = document.getElementById('tugasTableBody');
    if (!tbody) return;
    tbody.innerHTML = '';

    if (filteredTugas.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center;padding:40px;color:#94a3b8;">
                    Tidak ada tugas yang cocok dengan filter.
                </td>
            </tr>
        `;
        renderPagination(0);
        return;
    }

    const totalPages = Math.ceil(filteredTugas.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const pageData = filteredTugas.slice(startIndex, endIndex);

    pageData.forEach(item => {
        const itemStatus = (item.status || '').toLowerCase();
        let statusText = 'Verifikasi';
        let statusClass = 'status-accepted';

        if (itemStatus === 'verifikasi') {
            statusText = 'Verifikasi';
            statusClass = 'status-accepted';
        } else if (itemStatus === 'proses') {
            statusText = 'Dalam Proses';
            statusClass = 'status-process';
        } else if (itemStatus === 'selesai') {
            statusText = 'Selesai';
            statusClass = 'status-done';
        }

        const priority = String(item.prioritas || 'sedang').toLowerCase();
        const prioText = capitalize(priority);
        let prioClass = 'priority-medium';
        if (priority === 'tinggi') prioClass = 'priority-high';
        else if (priority === 'rendah') prioClass = 'priority-low';

        const id = Number(item.id);
        const judul = escapeHTML(item.judul);
        const kategori = escapeHTML(capitalize(item.kategori));
        const lokasi = escapeHTML(item.lokasi);

        const row = document.createElement('tr');
        row.innerHTML = `
            <td class="td-title">${judul}</td>
            <td>
                <span class="problem-tag">
                    <svg viewBox="0 0 16 16" fill="none" stroke="#6366f1" stroke-width="1.5" width="14" height="14">
                        <circle cx="8" cy="3" r="1" fill="#6366f1"/><circle cx="12" cy="5" r="1" fill="#6366f1"/>
                        <circle cx="13" cy="9" r="1" fill="#6366f1"/><circle cx="11" cy="13" r="1" fill="#6366f1"/>
                        <circle cx="5" cy="13" r="1" fill="#6366f1"/><circle cx="3" cy="9" r="1" fill="#6366f1"/>
                        <circle cx="4" cy="5" r="1" fill="#6366f1"/>
                    </svg>
                    ${kategori}
                </span>
            </td>
            <td><span class="priority-badge ${prioClass}">● ${prioText}</span></td>
            <td>
                <span class="location-cell">
                    <svg viewBox="0 0 16 16" fill="#3b82f6" width="14" height="14">
                        <path d="M8 1C5.24 1 3 3.24 3 6c0 3.75 5 9 5 9s5-5.25 5-9c0-2.76-2.24-5-5-5zm0 7a2 2 0 110-4 2 2 0 010 4z"/>
                    </svg>
                    ${lokasi}
                </span>
            </td>
            <td><span class="status-badge ${statusClass}">● ${statusText}</span></td>
            <td>
                <button class="btn-view" data-id="${id}" title="Lihat Detail">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                        <circle cx="12" cy="12" r="3"/>
                    </svg>
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });

    renderPagination(totalPages);
}

// ========================================
// 11. RENDER PAGINATION
// ========================================
function renderPagination(totalPages) {
    const container = document.getElementById('paginationContainer');
    if (!container) return;
    container.innerHTML = '';

    if (totalPages <= 1) return;

    const prevBtn = document.createElement('button');
    prevBtn.className = `page-btn ${currentPage === 1 ? 'disabled' : ''}`;
    prevBtn.textContent = '<';
    prevBtn.disabled = currentPage === 1;
    prevBtn.onclick = () => {
        if (currentPage > 1) { currentPage--; renderTable(); }
    };
    container.appendChild(prevBtn);

    for (let i = 1; i <= totalPages; i++) {
        const btn = document.createElement('button');
        btn.className = `page-btn ${i === currentPage ? 'active' : ''}`;
        btn.textContent = i;
        btn.onclick = () => { currentPage = i; renderTable(); };
        container.appendChild(btn);
    }

    const nextBtn = document.createElement('button');
    nextBtn.className = `page-btn ${currentPage === totalPages ? 'disabled' : ''}`;
    nextBtn.textContent = '>';
    nextBtn.disabled = currentPage === totalPages;
    nextBtn.onclick = () => {
        if (currentPage < totalPages) { currentPage++; renderTable(); }
    };
    container.appendChild(nextBtn);
}

// ========================================
// 12. LIHAT DETAIL PENGADUAN
// ========================================
function viewDetail(id) {
    if (!id || !Number.isInteger(Number(id))) {
        alert('ID pengaduan tidak valid.');
        return;
    }
    window.location.href = `p-detail-pengaduan.html?id=${encodeURIComponent(id)}`;
}

document.addEventListener('click', function (e) {
    const button = e.target.closest('.btn-view');
    if (button) {
        viewDetail(button.dataset.id);
    }
});

// ========================================
// 13. EVENT LISTENERS
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    console.log('✅ Dashboard Petugas berhasil dimuat (DATABASE MODE)');
    
    updatePetugasInfo();
    loadTugasData();

    document.getElementById('filterStatus')?.addEventListener('change', applyFilters);

    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', () => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => { applyFilters(); }, 300);
        });
    }

    // Sidebar mobile close on outside click
    document.addEventListener('click', function (e) {
        const sidebar = document.getElementById('sidebar');
        const menuToggle = document.querySelector('.menu-toggle');
        if (window.innerWidth <= 900 && sidebar && sidebar.classList.contains('active')) {
            if (!sidebar.contains(e.target) && menuToggle && !menuToggle.contains(e.target)) {
                sidebar.classList.remove('active');
            }
        }
    });
});