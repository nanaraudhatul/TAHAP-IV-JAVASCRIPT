
/* =========================================
   ADMIN PENGGUNA - DATABASE MODE
   SIPKJ
   ========================================= */

// =========================================
// DAFTAR 5 KECAMATAN
// =========================================

const DAFTAR_KECAMATAN = [
    'Ternate Selatan',
    'Ternate Utara',
    'Ternate Tengah',
    'Ternate Barat',
    'Pulau Ternate'
];

// =========================================
// CEK AKSES ADMIN
// =========================================

(function () {

    const token = localStorage.getItem('sipkj_token');
    const role = localStorage.getItem('sipkj_role');

    if (!token) {
        window.location.href = '../auth/login.html';
        return;
    }

    if (role !== 'admin') {
        alert('Anda tidak memiliki akses sebagai admin');
        window.location.href = '../auth/login.html';
    }

})();

// =========================================
// VARIABEL GLOBAL
// =========================================

let allUsers = [];
let filteredUsers = [];
let currentPage = 1;

const itemsPerPage = 10;

// =========================================
// HELPER ESCAPE HTML
// =========================================

function escapeHTML(value) {

    return String(value ?? '').replace(/[&<>"']/g, function (char) {

        return {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        }[char];

    });

}

// =========================================
// FORMAT TANGGAL
// =========================================

function formatDate(dateString) {

    if (!dateString) return '-';

    const date = new Date(dateString);

    if (isNaN(date.getTime())) return '-';

    return date.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });

}

// =========================================
// HURUF PERTAMA KAPITAL
// =========================================

function capitalizeFirst(str) {

    if (!str) return '';

    return str.charAt(0).toUpperCase() + str.slice(1);

}

// =========================================
// TOGGLE SIDEBAR
// =========================================

function toggleSidebar() {

    const sidebar = document.getElementById('sidebar');
    const mainContent = document.getElementById('mainContent');
    const overlay = document.getElementById('sidebarOverlay');

    const isMobile = window.innerWidth <= 768;

    if (isMobile) {

        sidebar.classList.toggle('open');

        if (overlay) {
            overlay.classList.toggle('show');
        }

    } else {

        sidebar.classList.toggle('closed');

        if (mainContent) {
            mainContent.classList.toggle('expanded');
        }

    }

}

// =========================================
// KLIK DI LUAR SIDEBAR
// =========================================

document.addEventListener('click', function (e) {

    const sidebar = document.getElementById('sidebar');
    const menuToggle = document.querySelector('.menu-toggle');
    const overlay = document.getElementById('sidebarOverlay');

    const isMobile = window.innerWidth <= 768;

    if (
        isMobile &&
        sidebar &&
        sidebar.classList.contains('open') &&
        !sidebar.contains(e.target) &&
        menuToggle &&
        !menuToggle.contains(e.target)
    ) {

        sidebar.classList.remove('open');

        if (overlay) {
            overlay.classList.remove('show');
        }

    }

});

// =========================================
// LOGOUT
// =========================================

function handleLogout() {

    if (confirm('Apakah Anda yakin ingin keluar?')) {

        localStorage.removeItem('sipkj_token');
        localStorage.removeItem('sipkj_user');
        localStorage.removeItem('sipkj_role');

        window.location.href = '../auth/login.html';

    }

}

// =========================================
// INFORMASI ADMIN
// =========================================

function updateAdminInfo() {

    const userData = localStorage.getItem('sipkj_user');

    if (!userData) return;

    try {

        const user = JSON.parse(userData);

        document.getElementById('adminName').textContent =
            user.username || 'Admin';

    } catch (error) {

        console.error('Gagal membaca data admin:', error);

    }

}

// =========================================
// TANGGAL SEKARANG
// =========================================

function setCurrentDate() {

    const now = new Date();

    const dateEl = document.getElementById('currentDate');

    if (dateEl) {

        dateEl.textContent = now.toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });

    }

}

// =========================================
// TAMPILKAN KECAMATAN JIKA ROLE PETUGAS
// =========================================

function toggleKecamatanField() {

    const roleSelect = document.getElementById('formRole');
    const kecamatanGroup = document.getElementById('kecamatanGroup');
    const kecamatanSelect = document.getElementById('formKecamatan');

    if (!roleSelect || !kecamatanGroup || !kecamatanSelect) {
        return;
    }

    const isPetugas = roleSelect.value === 'petugas';

    kecamatanGroup.style.display = isPetugas ? 'block' : 'none';

    kecamatanSelect.required = isPetugas;

    if (!isPetugas) {
        kecamatanSelect.value = '';
    }

}

// =========================================
// LOAD DATA PENGGUNA DARI DATABASE
// =========================================

async function loadUsers() {

    try {

        const result = await API.get(
            API_CONFIG.ENDPOINTS.ADMIN_USERS
        );

        if (!result.success) {

            throw new Error(
                result.message || 'Gagal memuat pengguna'
            );

        }

        allUsers = result.data || [];

        applyFilters();
        updateStats();

    } catch (error) {

        console.error(error);

        const tbody = document.getElementById('userTableBody');

        if (tbody) {

            tbody.innerHTML = `
                <tr>
                    <td colspan="9"
                        style="text-align:center;padding:30px;color:#dc2626;">
                        Gagal mengambil pengguna dari database:
                        ${escapeHTML(error.message)}
                    </td>
                </tr>
            `;

        }

    }

}

// =========================================
// UPDATE STATISTIK
// =========================================

function updateStats() {

    const total = allUsers.length;

    const masyarakat = allUsers.filter(
        user => user.role === 'masyarakat'
    ).length;

    const petugas = allUsers.filter(
        user => user.role === 'petugas'
    ).length;

    const admin = allUsers.filter(
        user => user.role === 'admin'
    ).length;

    document.getElementById('statTotal').textContent = total;

    document.getElementById('statMasyarakat').textContent =
        masyarakat;

    document.getElementById('statPetugas').textContent =
        petugas;

    document.getElementById('statAdmin').textContent =
        admin;

}

// =========================================
// FILTER DATA PENGGUNA
// =========================================

function applyFilters() {

    const search = (
        document.getElementById('searchInput')?.value || ''
    ).toLowerCase();

    const role = (
        document.getElementById('filterRole')?.value || ''
    );

    filteredUsers = allUsers.filter(user => {

        const matchSearch =
            !search ||
            (user.username || '').toLowerCase().includes(search) ||
            (user.email || '').toLowerCase().includes(search) ||
            (user.nama_lengkap || '').toLowerCase().includes(search) ||
            (user.kecamatan || '').toLowerCase().includes(search);

        const matchRole =
            !role || user.role === role;

        return matchSearch && matchRole;

    });

    currentPage = 1;

    renderTable();

}

// =========================================
// RENDER TABEL PENGGUNA
// =========================================

function renderTable() {

    const tbody = document.getElementById('userTableBody');

    if (!tbody) return;

    tbody.innerHTML = '';

    if (filteredUsers.length === 0) {

        tbody.innerHTML = `
            <tr>
                <td colspan="9"
                    style="text-align:center;padding:40px;color:#94a3b8;">
                    Tidak ada data pengguna yang cocok
                </td>
            </tr>
        `;

        renderPagination(0);

        return;

    }

    const totalPages = Math.ceil(
        filteredUsers.length / itemsPerPage
    );

    const startIndex = (currentPage - 1) * itemsPerPage;

    const pageUsers = filteredUsers.slice(
        startIndex,
        startIndex + itemsPerPage
    );

    pageUsers.forEach((user, index) => {

        const row = document.createElement('tr');

        const isActive = Number(user.is_verified) === 1;

        const statusClass = isActive ? 'aktif' : 'nonaktif';

        const statusText = isActive ? 'Aktif' : 'Nonaktif';

        const namaTampil = user.nama_lengkap || user.username;

        const kecamatanTampil =
            user.role === 'petugas'
                ? (user.kecamatan || '-')
                : '-';

        row.innerHTML = `

            <td>${startIndex + index + 1}</td>

            <td>
                <strong>${escapeHTML(namaTampil)}</strong>
                <br>
                <small style="color:#64748b;">
                    @${escapeHTML(user.username)}
                </small>
            </td>

            <td>${escapeHTML(user.email)}</td>

            <td>${escapeHTML(user.telepon || '-')}</td>

            <td>
                <span class="role-badge ${escapeHTML(user.role)}">
                    ${escapeHTML(capitalizeFirst(user.role))}
                </span>
            </td>

            <td>
                ${escapeHTML(kecamatanTampil)}
            </td>

            <td>
                <span class="status-badge-user ${statusClass}">
                    ${statusText}
                </span>
            </td>

            <td>${formatDate(user.created_at)}</td>

            <td>

                <div class="action-buttons">

                    <button class="btn-edit"
                        onclick="openEditUserModal(${Number(user.id)})"
                        title="Edit">

                        <svg width="14" height="14"
                             viewBox="0 0 24 24"
                             fill="none"
                             stroke="currentColor"
                             stroke-width="2">

                            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>

                            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>

                        </svg>

                    </button>

                    <button class="btn-delete"
                        onclick="deleteUser(${Number(user.id)})"
                        title="Hapus">

                        <svg width="14" height="14"
                             viewBox="0 0 24 24"
                             fill="none"
                             stroke="currentColor"
                             stroke-width="2">

                            <polyline points="3 6 5 6 21 6"/>

                            <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>

                        </svg>

                    </button>

                </div>

            </td>

        `;

        tbody.appendChild(row);

    });

    renderPagination(totalPages);

}

// =========================================
// PAGINATION
// =========================================

function renderPagination(totalPages) {

    const pagination = document.getElementById('tablePagination');

    if (!pagination) return;

    pagination.innerHTML = '';

    if (totalPages <= 1) return;

    // PREVIOUS
    const prevBtn = document.createElement('button');

    prevBtn.className =
        `pagination-btn ${currentPage === 1 ? 'disabled' : ''}`;

    prevBtn.innerHTML = '‹';

    prevBtn.onclick = function () {

        if (currentPage > 1) {

            currentPage--;

            renderTable();

        }

    };

    pagination.appendChild(prevBtn);

    // NOMOR HALAMAN
    for (let i = 1; i <= totalPages; i++) {

        const btn = document.createElement('button');

        btn.className =
            `pagination-btn ${i === currentPage ? 'active' : ''}`;

        btn.textContent = i;

        btn.onclick = function () {

            currentPage = i;

            renderTable();

        };

        pagination.appendChild(btn);

    }

    // NEXT
    const nextBtn = document.createElement('button');

    nextBtn.className =
        `pagination-btn ${currentPage === totalPages ? 'disabled' : ''}`;

    nextBtn.innerHTML = '›';

    nextBtn.onclick = function () {

        if (currentPage < totalPages) {

            currentPage++;

            renderTable();

        }

    };

    pagination.appendChild(nextBtn);

}

// =========================================
// RESET FILTER
// =========================================

function resetFilters() {

    document.getElementById('searchInput').value = '';

    document.getElementById('filterRole').value = '';

    applyFilters();

}

// =========================================
// MODAL TAMBAH PENGGUNA
// =========================================

function openAddUserModal() {

    const form = document.getElementById('userForm');

    form.reset();

    document.getElementById('modalTitle').textContent =
        'Tambah Pengguna';

    document.getElementById('userId').value = '';

    document.getElementById('formRole').value = 'masyarakat';

    document.getElementById('formStatus').value = 'aktif';

    document.getElementById('formPassword').value = '';

    document.getElementById('passwordGroup').style.display = 'block';

    document.getElementById('formMessage').style.display = 'none';

    toggleKecamatanField();

    document.getElementById('userModal').classList.add('show');

}

// =========================================
// MODAL EDIT PENGGUNA
// =========================================

function openEditUserModal(id) {

    const user = allUsers.find(
        u => Number(u.id) === Number(id)
    );

    if (!user) return;

    document.getElementById('modalTitle').textContent =
        'Edit Pengguna';

    document.getElementById('userId').value = user.id;

    document.getElementById('formUsername').value =
        user.username || '';

    document.getElementById('formEmail').value =
        user.email || '';

    document.getElementById('formTelepon').value =
        user.telepon || '';

    document.getElementById('formRole').value =
        user.role || 'masyarakat';

    document.getElementById('formStatus').value =
        Number(user.is_verified) === 1
            ? 'aktif'
            : 'nonaktif';

    document.getElementById('formPassword').value = '';

    document.getElementById('passwordGroup').style.display =
        'none';

    document.getElementById('formMessage').style.display =
        'none';

    // Tampilkan dropdown kecamatan jika petugas
    toggleKecamatanField();

    if (user.role === 'petugas') {

        document.getElementById('formKecamatan').value =
            user.kecamatan || '';

    }

    document.getElementById('userModal').classList.add('show');

}

// =========================================
// TUTUP MODAL
// =========================================

function closeUserModal() {

    document.getElementById('userModal').classList.remove('show');

}

// =========================================
// PESAN FORM
// =========================================

function showFormMessage(message, type = 'error') {

    const msgBox = document.getElementById('formMessage');

    msgBox.textContent = message;

    msgBox.className = `message-box ${type}`;

    msgBox.style.display = 'block';

}

// =========================================
// SIMPAN / UPDATE PENGGUNA
// =========================================

async function saveUser() {

    const id = document.getElementById('userId').value;

    const role = document.getElementById('formRole').value;

    const kecamatan =
        document.getElementById('formKecamatan').value;

    const password =
        document.getElementById('formPassword').value;

    const payload = {

        id: id ? Number(id) : null,

        username:
            document.getElementById('formUsername').value.trim(),

        email:
            document.getElementById('formEmail').value.trim(),

        telepon:
            document.getElementById('formTelepon').value.trim(),

        role: role,

        kecamatan: role === 'petugas'
            ? kecamatan
            : null,

        password: password,

        is_verified:
            document.getElementById('formStatus').value === 'aktif'
                ? 1
                : 0

    };

    // VALIDASI USERNAME DAN EMAIL
    if (!payload.username || !payload.email || !payload.role) {

        showFormMessage(
            'Username, email, dan role wajib diisi.'
        );

        return;

    }

    // VALIDASI PASSWORD PENGGUNA BARU
    if (!id && !payload.password) {

        showFormMessage(
            'Password wajib diisi untuk pengguna baru.'
        );

        return;

    }

    if (!id && payload.password.length < 6) {

        showFormMessage(
            'Password minimal 6 karakter.'
        );

        return;

    }

    // VALIDASI KECAMATAN
    if (
        payload.role === 'petugas' &&
        !payload.kecamatan
    ) {

        showFormMessage(
            'Silakan pilih kecamatan untuk petugas.'
        );

        return;

    }

    if (
        payload.role === 'petugas' &&
        !DAFTAR_KECAMATAN.includes(payload.kecamatan)
    ) {

        showFormMessage(
            'Pilihan kecamatan tidak valid.'
        );

        return;

    }

    const btnSave = document.getElementById('btnSaveUser');

    btnSave.disabled = true;

    btnSave.textContent = 'Menyimpan...';

    try {

        const result = await API.post(
            API_CONFIG.ENDPOINTS.ADMIN_USER_SAVE,
            payload
        );

        if (!result.success) {

            throw new Error(
                result.message || 'Gagal menyimpan pengguna'
            );

        }

        showFormMessage(
            result.message || 'Pengguna berhasil disimpan.',
            'success'
        );

        await loadUsers();

        setTimeout(function () {

            closeUserModal();

        }, 700);

    } catch (error) {

        console.error(error);

        showFormMessage(error.message);

    } finally {

        btnSave.disabled = false;

        btnSave.innerHTML = `
            <svg width="16" height="16"
                 viewBox="0 0 24 24"
                 fill="none"
                 stroke="currentColor"
                 stroke-width="2">
                <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/>
                <polyline points="17 21 17 13 7 13 7 21"/>
                <polyline points="7 3 7 8 15 8"/>
            </svg>
            Simpan
        `;

    }

}

// =========================================
// HAPUS PENGGUNA
// =========================================

async function deleteUser(id) {

    if (!confirm('Apakah Anda yakin ingin menghapus pengguna ini?')) {
        return;
    }

    try {

        const result = await API.post(
            API_CONFIG.ENDPOINTS.ADMIN_USER_DELETE,
            {
                id: Number(id)
            }
        );

        if (!result.success) {

            throw new Error(
                result.message || 'Gagal menghapus pengguna'
            );

        }

        alert(
            result.message || 'Pengguna berhasil dihapus.'
        );

        await loadUsers();

    } catch (error) {

        alert(error.message);

    }

}

// =========================================
// INIT
// =========================================

document.addEventListener('DOMContentLoaded', function () {

    console.log(
        'Admin Pengguna loaded - Database Mode'
    );

    updateAdminInfo();

    setCurrentDate();

    loadUsers();

    // EVENT ROLE
    const roleSelect = document.getElementById('formRole');

    if (roleSelect) {

        roleSelect.addEventListener(
            'change',
            toggleKecamatanField
        );

    }

    // EVENT PENCARIAN
    const searchInput = document.getElementById('searchInput');

    if (searchInput) {

        let timeout;

        searchInput.addEventListener('input', function () {

            clearTimeout(timeout);

            timeout = setTimeout(function () {

                applyFilters();

            }, 300);

        });

    }

    // EVENT FILTER ROLE
    const filterRole = document.getElementById('filterRole');

    if (filterRole) {

        filterRole.addEventListener(
            'change',
            applyFilters
        );

    }

    // KLIK DI LUAR MODAL
    const modal = document.getElementById('userModal');

    if (modal) {

        modal.addEventListener('click', function (e) {

            if (e.target === this) {

                closeUserModal();

            }

        });

    }

    toggleKecamatanField();

});
