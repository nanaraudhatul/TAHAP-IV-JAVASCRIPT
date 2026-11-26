// ========================================
// PENGADUAN SAYA - DATABASE MODE
// Hanya menampilkan pengaduan milik user login
// ========================================

(function() {
    const token = localStorage.getItem('sipkj_token');
    if (!token) {
        console.warn('⚠️ No token, redirecting to login');
        window.location.href = '../auth/login.html';
    }
})();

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
            const username = user.username || 'User';
            const role = user.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : 'Masyarakat';
            
            document.querySelectorAll('.user-name').forEach(el => {
                el.textContent = username;
            });
            document.querySelectorAll('.user-role').forEach(el => {
                el.textContent = role;
            });
            
            const displayName = document.getElementById('displayUserName');
            if (displayName) displayName.textContent = username;
            
        } catch (e) {
            console.error('Error parsing user data:', e);
        }
    }
}

// ========================================
// ✅ LOAD PENGADUAN SAYA (DENGAN ?saya=true)
// ========================================
async function loadPengaduanSaya() {
    const tbody = document.getElementById('pengaduanTableBody');
    const totalDisplay = document.getElementById('totalLaporanDisplay');
    const token = localStorage.getItem('sipkj_token');

    if (!tbody) {
        console.error('pengaduanTableBody tidak ditemukan.');
        return;
    }

    if (!token) {
        window.location.href = '../auth/login.html';
        return;
    }

    tbody.innerHTML = `
        <tr>
            <td colspan="5" style="text-align:center;padding:40px;">
                <p>Memuat data pengaduan Anda...</p>
            </td>
        </tr>
    `;

    try {
        console.log('🔄 Memuat pengaduan milik akun login (mode SAYA)...');

        // ✅ PANGGIL API DENGAN ?saya=true → filter user_id
        const url = API_CONFIG.BASE_URL + API_CONFIG.ENDPOINTS.LIST_PENGADUAN + '?saya=true';
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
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

        const result = await response.json();
        console.log('📋 Response Pengaduan Saya:', result);

        if (!response.ok || !result.success) {
            throw new Error(result.message || 'Gagal mengambil data pengaduan.');
        }

        const data = Array.isArray(result.data) ? result.data : [];

        // Update total display
        if (totalDisplay) {
            totalDisplay.textContent = `Total ${data.length} Laporan Terdaftar`;
        }

        tbody.innerHTML = '';

        if (data.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5">
                        <div style="text-align:center;padding:40px;color:#94a3b8;">
                            <h3>Belum Ada Pengaduan</h3>
                            <p>Anda belum membuat pengaduan. Klik "Buat Pengaduan" untuk mulai melapor.</p>
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        const statusConfig = {
            'diajukan':   { text: 'Diajukan',   bg: '#1e3a5f' },
            'baru':       { text: 'Diajukan',   bg: '#1e3a5f' },
            'verifikasi': { text: 'Verifikasi', bg: '#d97706' },
            'proses':     { text: 'Proses',     bg: '#d97706' },
            'selesai':    { text: 'Selesai',    bg: '#059669' },
            'ditolak':    { text: 'Ditolak',    bg: '#dc2626' }
        };

        data.forEach(item => {
            const status = String(item.status || 'diajukan').toLowerCase();
            const config = statusConfig[status] || statusConfig.diajukan;
            const tanggal = formatDate(item.created_at);

            const row = document.createElement('tr');
            row.innerHTML = `
                <td style="padding:18px 20px;"><strong>${item.judul || '-'}</strong></td>
                <td style="padding:18px 20px;">${capitalize(item.kategori) || '-'}</td>
                <td style="padding:18px 20px;">
                    <span style="display:inline-flex;align-items:center;padding:6px 16px;border-radius:50px;font-size:13px;font-weight:600;color:white;background-color:${config.bg};">
                        ${config.text}
                    </span>
                </td>
                <td style="padding:18px 20px;">${tanggal}</td>
                <td style="padding:18px 20px;">
                    <button onclick="window.location.href='detail-pengaduan.html?id=${item.id}'" class="action-btn">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                            <circle cx="12" cy="12" r="3"/>
                        </svg>
                        Lihat Detail
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });

        console.log(`✅ Berhasil menampilkan ${data.length} pengaduan milik akun ${result.username}`);

    } catch (error) {
        console.error('❌ Error memuat pengaduan:', error);
        if (totalDisplay) totalDisplay.textContent = 'Data gagal dimuat';

        tbody.innerHTML = `
            <tr>
                <td colspan="5">
                    <div style="text-align:center;padding:40px;color:#ef4444;">
                        <h3>Gagal Memuat Data</h3>
                        <p>${error.message}</p>
                        <button onclick="loadPengaduanSaya()" class="action-btn">Coba Lagi</button>
                    </div>
                </td>
            </tr>
        `;
    }
}

function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(String(dateString).replace(' ', 'T'));
    if (isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
}

function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
}

document.addEventListener('DOMContentLoaded', function() {
    updateUserInfo();
    loadPengaduanSaya();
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
        const href = link.getAttribute('href') || '';
        const isInternal = link.origin === window.location.origin;
        const isHash = href.startsWith('#') || href === '';
        const isJavascript = href.startsWith('javascript:');
        const isNewTab = link.target === '_blank';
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
            const target = document.querySelector(href);
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }
    });
});

document.addEventListener('DOMContentLoaded', function() {
    const mainContent = document.querySelector('.main-content');
    if (mainContent) {
        mainContent.style.animation = 'contentFadeIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards';
    }
});