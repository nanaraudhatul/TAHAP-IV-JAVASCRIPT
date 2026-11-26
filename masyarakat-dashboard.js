// ========================================
// MASYARAKAT DASHBOARD - DATABASE MODE
// ========================================

(function() {
    const token = localStorage.getItem('sipkj_token');
    const role = localStorage.getItem('sipkj_role');
    
    if (!token) {
        window.location.href = '../auth/login.html';
        return;
    }
    
    if (role === 'admin') {
        window.location.href = '../admin/dashboard.html';
    } else if (role === 'petugas') {
        window.location.href = '../petugas/dashboard.html';
    }
})();

let allPengaduan = [];
let filteredPengaduan = [];

// ========================================
// PAGINATION CONFIG
// ========================================
let currentPage = 1;
const itemsPerPage = 10;

// ========================================
// SIDEBAR TOGGLE
// ========================================
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const mainContent = document.getElementById('mainContent');
    const overlay = document.getElementById('sidebarOverlay');
    const isMobile = window.innerWidth <= 768;
    
    if (isMobile) {
        sidebar.classList.toggle('open');
        if (overlay) overlay.classList.toggle('show');
    } else {
        sidebar.classList.toggle('closed');
        if (mainContent) mainContent.classList.toggle('expanded');
    }
}

document.addEventListener('click', function(e) {
    const sidebar = document.getElementById('sidebar');
    const menuToggle = document.querySelector('.menu-toggle');
    const overlay = document.getElementById('sidebarOverlay');
    const isMobile = window.innerWidth <= 768;
    
    if (isMobile && sidebar && sidebar.classList.contains('open')) {
        if (!sidebar.contains(e.target) && !menuToggle.contains(e.target)) {
            sidebar.classList.remove('open');
            if (overlay) overlay.classList.remove('show');
        }
    }
});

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
            const nameEl = document.getElementById('userName');
            if (nameEl) nameEl.textContent = user.username || 'User';
        } catch (e) {
            console.error('Error parsing user data:', e);
        }
    }
}

function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(String(dateString).replace(' ', 'T'));
    if (isNaN(date.getTime())) return dateString;
    const options = { day: '2-digit', month: 'short', year: 'numeric' };
    return date.toLocaleDateString('id-ID', options);
}

function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
}

// ========================================
// ✅ LOAD DATA DARI DATABASE
// ========================================
async function loadPengaduan() {
    const tbody = document.getElementById('pengaduanTableBody');
    if (!tbody) return;

    tbody.innerHTML = `
        <tr>
            <td colspan="6" style="text-align:center;padding:40px;color:#94a3b8;">
                Memuat data pengaduan...
            </td>
        </tr>
    `;

    try {
        console.log('🔄 Memuat SEMUA pengaduan dari database (mode publik)...');
        const token = localStorage.getItem('sipkj_token');

        const url = API_CONFIG.BASE_URL + API_CONFIG.ENDPOINTS.LIST_PENGADUAN;
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Accept': 'application/json'
            }
        });

        if (response.status === 401) {
            localStorage.removeItem('sipkj_token');
            localStorage.removeItem('sipkj_user');
            localStorage.removeItem('sipkj_role');
            alert('Sesi login telah berakhir. Silakan login kembali.');
            window.location.href = '../auth/login.html';
            return;
        }

        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
            const text = await response.text();
            console.error('Response bukan JSON:', text.substring(0, 300));
            throw new Error('Server response bukan JSON. Periksa error PHP.');
        }

        const result = await response.json();

        if (!result.success) {
            throw new Error(result.message || 'Gagal memuat data');
        }

        if (Array.isArray(result.data)) {
            allPengaduan = result.data.map(item => ({
                id:           item.id,
                judul:        item.judul,
                kategori:     item.kategori,
                lokasi:       item.lokasi,
                deskripsi:    item.deskripsi,
                status:       item.status,
                created_at:   item.created_at,
                updated_at:   item.updated_at,
                nama_pelapor: item.pelapor || 'Unknown',
                user_id:      item.user_id,
                foto:         item.foto
            }));

            allPengaduan.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

            allPengaduan.forEach((item, index) => {
                item.noUrut = index + 1;
            });
        } else {
            allPengaduan = [];
        }

        currentPage = 1;
        applyFilters();
        
    } catch (error) {
        console.error('❌ Error loading data:', error);
        const tbody = document.getElementById('pengaduanTableBody');
        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align:center;padding:40px;color:#ef4444;">
                        Gagal memuat data dari database.<br>
                        <small>${error.message}</small>
                    </td>
                </tr>
            `;
        }
    }
}

// ========================================
// FILTER FUNCTIONS
// ========================================
function getFilterValues() {
    const searchUniversal = document.getElementById('searchUniversal');
    const kategoriSelect = document.getElementById('filterKategori');
    const statusSelect = document.getElementById('filterStatus');
    
    return {
        search: searchUniversal ? searchUniversal.value.toLowerCase().trim() : '',
        kategori: kategoriSelect ? kategoriSelect.value.toLowerCase().trim() : '',
        status: statusSelect ? statusSelect.value.toLowerCase().trim() : ''
    };
}

function applyFilters() {
    const filters = getFilterValues();
    
    filteredPengaduan = allPengaduan.filter((item) => {
        const itemStatus = ((item.status || '') + '').toLowerCase().trim();
        const itemKategori = ((item.kategori || '') + '').toLowerCase().trim();
        const itemJudul = (item.judul || '').toLowerCase();
        const itemLokasi = (item.lokasi || '').toLowerCase();
        const itemDeskripsi = (item.deskripsi || '').toLowerCase();
        const itemId = (item.id || '').toString();
        
        let itemTanggalRaw = '';
        let itemTanggalFormatted = '';
        let itemTanggalMonth = '';
        
        if (item.created_at) {
            const dateObj = new Date(item.created_at);
            itemTanggalRaw = item.created_at.split(' ')[0];
            itemTanggalFormatted = formatDate(item.created_at).toLowerCase();
            const bulanIndonesia = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agu', 'sep', 'okt', 'nov', 'des'];
            itemTanggalMonth = bulanIndonesia[dateObj.getMonth()];
        }
        
        const searchTerm = filters.search;
        const matchSearch = !searchTerm || 
            itemId.includes(searchTerm) ||
            itemJudul.includes(searchTerm) ||
            itemKategori.includes(searchTerm) ||
            itemLokasi.includes(searchTerm) ||
            itemDeskripsi.includes(searchTerm) ||
            itemTanggalRaw.includes(searchTerm) ||
            itemTanggalFormatted.includes(searchTerm) ||
            itemTanggalMonth.includes(searchTerm);
        
        const matchKategori = !filters.kategori || (itemKategori === filters.kategori);
        
        let matchStatus = true;
        if (filters.status && itemStatus) {
            const filterStatus = filters.status.toLowerCase().trim();
            if (filterStatus === 'diajukan') {
                matchStatus = (itemStatus === 'diajukan' || itemStatus === 'baru');
            } else if (filterStatus === 'proses') {
                matchStatus = (itemStatus === 'proses' || itemStatus === 'verifikasi');
            } else if (filterStatus === 'selesai') {
                matchStatus = (itemStatus === 'selesai');
            } else if (filterStatus === 'ditolak') {
                matchStatus = (itemStatus === 'ditolak');
            } else {
                matchStatus = (itemStatus === filterStatus);
            }
        } else if (filters.status && !itemStatus) {
            matchStatus = false;
        }
        
        return matchSearch && matchKategori && matchStatus;
    });
    
    currentPage = 1;
    updateStats();
    renderTable();
    renderPagination();
}

// ========================================
// UPDATE STATS
// ========================================
function updateStats() {
    const total = filteredPengaduan.length;
    const diajukan = filteredPengaduan.filter(p => p.status === 'diajukan' || p.status === 'baru').length;
    const proses = filteredPengaduan.filter(p => p.status === 'proses' || p.status === 'verifikasi').length;
    const selesai = filteredPengaduan.filter(p => p.status === 'selesai').length;
    
    const elTotal = document.getElementById('statTotal');
    const elDiajukan = document.getElementById('statDiajukan');
    const elProses = document.getElementById('statProses');
    const elSelesai = document.getElementById('statSelesai');
    const elCounter = document.getElementById('totalCounter');
    
    if (elTotal) elTotal.textContent = total;
    if (elDiajukan) elDiajukan.textContent = diajukan;
    if (elProses) elProses.textContent = proses;
    if (elSelesai) elSelesai.textContent = selesai;
    if (elCounter) elCounter.textContent = `Total ${total} Laporan Terdata`;
}

// ========================================
// RENDER TABLE (PENYESUAIAN FIGMA)
// ========================================
function renderTable() {
    const tbody = document.getElementById('pengaduanTableBody');
    if (!tbody) return;
    
    tbody.innerHTML = '';

    if (!filteredPengaduan || filteredPengaduan.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state">Tidak ada data yang cocok dengan filter</td></tr>';
        return;
    }

    // Konfigurasi Warna Solid sesuai Figma
    const statusConfig = {
        'diajukan':   { text: 'Diajukan',   bg: '#1e3a5f', color: '#ffffff' }, // Biru Tua
        'baru':       { text: 'Diajukan',   bg: '#1e3a5f', color: '#ffffff' },
        'verifikasi': { text: 'Diverifikasi', bg: '#f59e0b', color: '#ffffff' }, // Oranye
        'proses':     { text: 'Proses',     bg: '#f59e0b', color: '#ffffff' }, // Oranye
        'selesai':    { text: 'Selesai',    bg: '#10b981', color: '#ffffff' }, // Hijau
        'ditolak':    { text: 'Ditolak',    bg: '#ef4444', color: '#ffffff' }  // Merah
    };

    const totalPages = Math.ceil(filteredPengaduan.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const pageData = filteredPengaduan.slice(startIndex, endIndex);

    pageData.forEach(pengaduan => {
        const sKey = (pengaduan.status || 'diajukan').toLowerCase();
        const status = statusConfig[sKey] || statusConfig['diajukan'];
        
        const row = document.createElement('tr');
        const tanggal = formatDate(pengaduan.created_at);
        
        row.innerHTML = `
            <td class="col-no">${pengaduan.noUrut}</td>
            <td><strong>${pengaduan.judul || '-'}</strong></td>
            <td>${capitalize(pengaduan.kategori) || '-'}</td>
            <td>
                <span style="display:inline-block; padding:6px 20px; border-radius:20px; font-size:12px; font-weight:600; background-color:${status.bg}; color:${status.color}; text-align:center; min-width:80px;">
                    ${status.text}
                </span>
            </td>
            <td>${tanggal}</td>
            <td>
                <button onclick="window.location.href='detail-pengaduan.html?id=${pengaduan.id}'" class="action-btn">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                        <circle cx="12" cy="12" r="3"/>
                    </svg>
                    Lihat Detail
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// ========================================
// RENDER PAGINATION
// ========================================
function renderPagination() {
    const paginationContainer = document.getElementById('paginationContainer');
    if (!paginationContainer) return;
    
    const totalPages = Math.ceil(filteredPengaduan.length / itemsPerPage);
    
    if (totalPages <= 1) {
        paginationContainer.innerHTML = '';
        return;
    }
    
    let paginationHTML = '';
    
    paginationHTML += `
        <button onclick="changePage(${currentPage - 1})" 
                class="pagination-btn ${currentPage === 1 ? 'disabled' : ''}" 
                ${currentPage === 1 ? 'disabled' : ''}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="15 18 9 12 15 6"/>
            </svg>
        </button>
    `;
    
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage < maxVisiblePages - 1) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    
    if (startPage > 1) {
        paginationHTML += `<button onclick="changePage(1)" class="pagination-btn">1</button>`;
        if (startPage > 2) {
            paginationHTML += `<span class="pagination-ellipsis">...</span>`;
        }
    }
    
    for (let i = startPage; i <= endPage; i++) {
        paginationHTML += `
            <button onclick="changePage(${i})" 
                    class="pagination-btn ${i === currentPage ? 'active' : ''}">
                ${i}
            </button>
        `;
    }
    
    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            paginationHTML += `<span class="pagination-ellipsis">...</span>`;
        }
        paginationHTML += `<button onclick="changePage(${totalPages})" class="pagination-btn">${totalPages}</button>`;
    }
    
    paginationHTML += `
        <button onclick="changePage(${currentPage + 1})" 
                class="pagination-btn ${currentPage === totalPages ? 'disabled' : ''}" 
                ${currentPage === totalPages ? 'disabled' : ''}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="9 18 15 12 9 6"/>
            </svg>
        </button>
    `;
    
    paginationContainer.innerHTML = paginationHTML;
}

function changePage(page) {
    const totalPages = Math.ceil(filteredPengaduan.length / itemsPerPage);
    if (page < 1 || page > totalPages || page === currentPage) return;
    currentPage = page;
    renderTable();
    const tableContainer = document.querySelector('.card');
    if (tableContainer) {
        tableContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

// ========================================
// INIT
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    console.log('🏠 Masyarakat Dashboard loaded (DATABASE MODE - PUBLIK)');
    updateUserInfo();
    loadPengaduan();
    
    const searchUniversal = document.getElementById('searchUniversal');
    const kategoriSelect = document.getElementById('filterKategori');
    const statusSelect = document.getElementById('filterStatus');
    
    if (searchUniversal) {
        let searchTimeout;
        searchUniversal.addEventListener('input', () => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(applyFilters, 300);
        });
    }
    
    if (kategoriSelect) kategoriSelect.addEventListener('change', applyFilters);
    if (statusSelect) statusSelect.addEventListener('change', applyFilters);
});

// ========================================
// MAIN CONTENT TRANSITION
// ========================================
function smoothContentTransition(targetUrl) {
    const mainContent = document.getElementById('mainContent') || document.querySelector('.main-content');
    if (mainContent) {
        mainContent.classList.add('page-transition-out');
        setTimeout(() => { window.location.href = targetUrl; }, 300);
    } else {
        window.location.href = targetUrl;
    }
}

document.addEventListener('click', function(e) {
    const link = e.target.closest('a');
    if (link && link.tagName === 'A' && link.href) {
        const isInternal = link.href.startsWith(window.location.origin);
        const isHash = link.getAttribute('href').startsWith('#') || link.getAttribute('href') === '';
        const isJavascript = link.getAttribute('href').startsWith('javascript:');
        const isNewTab = link.getAttribute('target') === '_blank';
        const isDownload = link.hasAttribute('download');
        const isNoTransition = link.classList.contains('no-transition');
        if (isInternal && !isHash && !isJavascript && !isNewTab && !isDownload && !isNoTransition) {
            e.preventDefault();
            smoothContentTransition(link.href);
        }
    }
});

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        const href = this.getAttribute('href');
        if (href !== '#' && href.length > 1) {
            e.preventDefault();
            const target = document.querySelector(href);
            if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }
    });
});

document.addEventListener('DOMContentLoaded', () => {
    const mainContent = document.querySelector('.main-content');
    if (mainContent) {
        mainContent.style.animation = 'contentFadeIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards';
    }
});