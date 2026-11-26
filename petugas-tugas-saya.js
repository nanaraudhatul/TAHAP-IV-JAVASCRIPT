// ============================================
// TUGAS SAYA - JAVASCRIPT (DATABASE MODE)
// SIPKJ - Petugas Lapangan
// ============================================

// ============================================
// 1. PROTEKSI AKSES PETUGAS
// ============================================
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

// ============================================
// 2. VARIABEL GLOBAL
// ============================================
let allTugas = [];
let filteredTugas = [];
let selectedTaskId = null;
let currentUserKecamatan = ''; // Menyimpan kecamatan petugas untuk filter lokasi

// ============================================
// 3. UTILITY FUNCTIONS
// ============================================

function capitalize(str) {
    if (!str) return '';
    return String(str).charAt(0).toUpperCase() + String(str).slice(1);
}

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[char]);
}

// Prioritas langsung dari database
function getPriorityInfo(prioritas) {
    const value = (prioritas || 'sedang').toLowerCase();

    if (value === 'tinggi') {
        return { text: 'Tinggi', class: 'high', weight: 3 };
    }

    if (value === 'rendah') {
        return { text: 'Rendah', class: 'low', weight: 1 };
    }

    return { text: 'Sedang', class: 'medium', weight: 2 };
}

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (sidebar) sidebar.classList.toggle('active');
}

function handleLogout() {
    if (confirm('Apakah Anda yakin ingin logout?')) {
        localStorage.removeItem('sipkj_token');
        localStorage.removeItem('sipkj_user');
        localStorage.removeItem('sipkj_role');

        window.location.href = '../auth/login.html';
    }
}

// ============================================
// 4. INFORMASI PETUGAS
// ============================================

async function updatePetugasInfo() {
    try {
        const response = await API.get(API_CONFIG.ENDPOINTS.GET_PROFILE);
        if (!response.success) throw new Error(response.message || 'Profil gagal dimuat');
        
        const user = response.data;
        API.setUserData(user);
        
        // ✅ SIMPAN KECAMATAN PETUGAS (lowercase untuk pencocokan yang fleksibel)
        currentUserKecamatan = (user.kecamatan || '').toLowerCase().trim();
        
        ['petugasName', 'userName', 'topbarUserName'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.textContent = user.username || 'Petugas';
        });
        
        const kecamatanEl = document.getElementById('petugasKecamatan');
        if (kecamatanEl) {
            kecamatanEl.textContent = user.kecamatan || 'Kecamatan belum ditentukan';
        }
        
    } catch (error) {
        console.error('Gagal memuat profil petugas:', error);
    }
}

// ============================================
// 5. LOAD DATA TUGAS DARI DATABASE
// ============================================

async function loadTugasSaya() {
    const tbody = document.getElementById('taskTableBody');

    try {
        console.log('Memuat tugas dari database...');

        if (!API_CONFIG.ENDPOINTS.PETUGAS_TUGAS) {
            throw new Error('Endpoint PETUGAS_TUGAS belum tersedia.');
        }

        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" style="text-align:center;padding:40px;">
                        Memuat data tugas...
                    </td>
                </tr>
            `;
        }

        const response = await API.get(API_CONFIG.ENDPOINTS.PETUGAS_TUGAS);

        if (!response || !response.success) {
            throw new Error(response?.message || 'Gagal mengambil data tugas.');
        }

        const data = Array.isArray(response.data) ? response.data : [];

        // API sudah membatasi data berdasarkan petugas_id akun login
        // dan hanya mengembalikan status verifikasi/proses.
        // Tidak perlu mencocokkan ulang teks alamat di sisi browser.
        allTugas = data.filter(item => {
            const status = String(item.status || '').toLowerCase();
            return status === 'verifikasi' || status === 'proses';
        });

        // Urutkan berdasarkan prioritas (tertinggi dulu), lalu tanggal terbaru
        allTugas.sort((a, b) => {
            const priorityA = getPriorityInfo(a.prioritas).weight;
            const priorityB = getPriorityInfo(b.prioritas).weight;

            if (priorityA !== priorityB) {
                return priorityB - priorityA;
            }

            return new Date(b.created_at) - new Date(a.created_at);
        });

        console.log(`✅ Berhasil mengambil ${allTugas.length} tugas untuk kecamatan: ${currentUserKecamatan || 'Semua'}`);

        applyFilters();

    } catch (error) {
        console.error('❌ Error memuat tugas:', error);

        allTugas = [];
        filteredTugas = [];

        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" style="text-align:center;padding:40px;color:#ef4444;">
                        Gagal memuat data tugas.<br>
                        <small>${escapeHTML(error.message)}</small>
                    </td>
                </tr>
            `;
        }

        showEmptyDetail();
    }
}

// ============================================
// 6. RENDER TABEL TUGAS
// ============================================

function renderTable(data) {
    const tbody = document.getElementById('taskTableBody');

    if (!tbody) return;

    tbody.innerHTML = '';

    if (!data || data.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align:center;padding:40px;color:#94a3b8;">
                    Tidak ada tugas yang cocok dengan filter atau belum ada tugas di wilayah Anda.
                </td>
            </tr>
        `;
        return;
    }

    data.forEach((tugas, index) => {
        const prio = getPriorityInfo(tugas.prioritas);

        const lokasiParts = (tugas.lokasi || '').split(',');
        const street = lokasiParts[0]?.trim() || '-';
        const area = lokasiParts[1]?.trim() || 'Ternate';

        const id = Number(tugas.id);

        const row = document.createElement('tr');
        row.id = `row-${id}`;
        row.onclick = () => selectTask(id);

        row.innerHTML = `
            <td>${index + 1}</td>
            <td><strong>${escapeHTML(tugas.judul)}</strong></td>
            <td>
                <div class="location">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/>
                        <circle cx="12" cy="10" r="3"/>
                    </svg>
                    ${escapeHTML(street)}
                </div>
                <small>${escapeHTML(area)}</small>
            </td>
            <td>
                <span class="priority ${prio.class}">
                    ● ${prio.text}
                </span>
            </td>
            <td style="text-align:center;">
                <button class="btn-kerjakan" onclick="event.stopPropagation(); kerjakanTask(${id})">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                        <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/>
                    </svg>
                    Kerjakan
                </button>
            </td>
        `;

        tbody.appendChild(row);
    });
}

// ============================================
// 7. PILIH TUGAS DAN TAMPILKAN DETAIL
// ============================================

function selectTask(id) {
    document.querySelectorAll('.data-table tbody tr').forEach(row => row.classList.remove('selected'));

    const selectedRow = document.getElementById(`row-${id}`);
    if (selectedRow) {
        selectedRow.classList.add('selected');
    }

    selectedTaskId = Number(id);
    const task = allTugas.find(t => Number(t.id) === selectedTaskId);

    if (!task) return;

    // Tampilkan panel detail
    const visibleElements = ['detailPriority', 'progressCard', 'detailInfoGrid', 'detailDescSection', 'detailLocSection', 'btnUpdateStatus'];
    visibleElements.forEach(elId => {
        const el = document.getElementById(elId);
        if (el) {
            el.style.display = elId === 'detailInfoGrid' ? 'grid' : elId === 'btnUpdateStatus' ? 'flex' : elId === 'progressCard' ? 'flex' : 'block';
        }
    });

    // Judul
    document.getElementById('detailTitle').textContent = task.judul || '-';

    // Prioritas
    const prio = getPriorityInfo(task.prioritas);
    const priorityEl = document.getElementById('detailPriority');
    if (priorityEl) {
        priorityEl.textContent = `● ${prio.text}`;
        priorityEl.className = `detail-priority ${prio.class}`;
    }

    // Deadline (created_at + 7 hari)
    const date = new Date(task.created_at);
    const deadlineEl = document.getElementById('detailDeadline');
    if (!isNaN(date.getTime()) && deadlineEl) {
        date.setDate(date.getDate() + 7);
        deadlineEl.textContent = date.toLocaleDateString('id-ID', {
            day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
        });
    }

    // Status database
    const status = (task.status || '').toLowerCase();
    let statusText = 'Verifikasi';
    let statusColor = '#10b981';

    if (status === 'proses') {
        statusText = 'Dalam Proses Pengerjaan';
        statusColor = '#f59e0b';
    } else if (status === 'selesai') {
        statusText = 'Selesai';
        statusColor = '#10b981';
    }

    const detailStatus = document.getElementById('detailStatus');
    if (detailStatus) {
        detailStatus.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="${statusColor}" stroke-width="2" width="14" height="14" style="vertical-align:middle;margin-right:4px;">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
            </svg>
            <span style="color:${statusColor}">${statusText}</span>
        `;
    }

    // Deskripsi
    document.getElementById('detailDesc').textContent = task.deskripsi || 'Tidak ada deskripsi yang diberikan.';

    // Lokasi
    const lokasiParts = (task.lokasi || '').split(',');
    document.getElementById('detailLocation').textContent = lokasiParts[0]?.trim() || '-';
    document.getElementById('detailArea').textContent = lokasiParts[1]?.trim() || 'Ternate';

    // Update progress berdasarkan status database
    updateProgress(status);
}

// ============================================
// 8. DETAIL KOSONG
// ============================================

function showEmptyDetail() {
    const title = document.getElementById('detailTitle');
    if (title) title.textContent = 'Tidak ada tugas yang dipilih';

    const hiddenElements = ['detailPriority', 'progressCard', 'detailInfoGrid', 'detailDescSection', 'detailLocSection', 'btnUpdateStatus'];
    hiddenElements.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });

    selectedTaskId = null;
}

// ============================================
// 9. UPDATE PROGRESS BERDASARKAN STATUS DATABASE
// ============================================

function updateProgress(status) {
    const progressLine = document.getElementById('progressTrack');
    const step1 = document.getElementById('step1');
    const step2 = document.getElementById('step2');
    const step3 = document.getElementById('step3');
    const step4 = document.getElementById('step4');

    if (!progressLine || !step1 || !step2 || !step3 || !step4) return;

    [step1, step2, step3, step4].forEach(step => step.classList.remove('done', 'current'));

    const progressSettings = {
        diajukan: { width: '0%', activeStep: 1, completedSteps: [] },
        verifikasi: { width: '33.333%', activeStep: 2, completedSteps: [1] },
        proses: { width: '66.667%', activeStep: 3, completedSteps: [1, 2] },
        selesai: { width: '100%', activeStep: 4, completedSteps: [1, 2, 3] }
    };

    const setting = progressSettings[status];
    if (!setting) {
        progressLine.style.width = '0%';
        step1.classList.add('current');
        return;
    }

    progressLine.style.width = setting.width;
    setting.completedSteps.forEach(number => document.getElementById(`step${number}`).classList.add('done'));
    document.getElementById(`step${setting.activeStep}`).classList.add('current');
}

// ============================================
// 10. AKSI KERJAKAN TUGAS
// ============================================

function kerjakanTask(id) {
    const task = allTugas.find(t => Number(t.id) === Number(id));
    if (!task) {
        alert('Data tugas tidak ditemukan.');
        return;
    }
    window.location.href = `tindak-lanjut-tugas.html?id=${Number(id)}`;
}

// ============================================
// 11. UPDATE STATUS / SELESAIKAN TUGAS
// ============================================

function updateStatus() {
    if (!selectedTaskId) {
        alert('Silakan pilih tugas terlebih dahulu.');
        return;
    }
    const task = allTugas.find(t => Number(t.id) === Number(selectedTaskId));
    if (!task) {
        alert('Data tugas tidak ditemukan.');
        return;
    }
    const status = String(task.status || '').toLowerCase();
    if (status === 'verifikasi') {
        window.location.href = `tindak-lanjut-tugas.html?id=${selectedTaskId}`;
        return;
    }
    if (status === 'proses') {
        window.location.href = `selesai-tugas.html?id=${selectedTaskId}`;
        return;
    }
    alert('Tugas ini tidak dapat diperbarui pada status saat ini.');
}

// ============================================
// 12. FILTER TUGAS
// ============================================

function resetFilters() {
    const lokasi = document.getElementById('filterLokasi');
    const prioritas = document.getElementById('filterPrioritas');

    if (lokasi) lokasi.value = '';
    if (prioritas) prioritas.value = '';

    applyFilters();
}

function applyFilters() {
    const filterLokasi = document.getElementById('filterLokasi')?.value.toLowerCase().trim() || '';
    const filterPrioritas = document.getElementById('filterPrioritas')?.value.toLowerCase().trim() || '';

    filteredTugas = allTugas.filter(tugas => {
        const lokasi = (tugas.lokasi || '').toLowerCase();
        const matchLokasi = !filterLokasi || lokasi.includes(filterLokasi);

        const prioritas = (tugas.prioritas || 'sedang').toLowerCase();
        const matchPrioritas = !filterPrioritas || prioritas === filterPrioritas;

        return matchLokasi && matchPrioritas;
    });

    renderTable(filteredTugas);

    if (filteredTugas.length > 0) {
        selectTask(filteredTugas[0].id);
    } else {
        showEmptyDetail();
    }
}

// ============================================
// 13. EVENT LISTENERS
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
    console.log('✅ Halaman Tugas Saya dimuat');

    // ✅ PENTING: Tunggu profil selesai dimuat agar currentUserKecamatan tersedia sebelum loadTugasSaya dipanggil
    await updatePetugasInfo();

    // Ambil data dari database
    loadTugasSaya();

    document.getElementById('filterLokasi')?.addEventListener('change', applyFilters);
    document.getElementById('filterPrioritas')?.addEventListener('change', applyFilters);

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