// ============================================
// TINDAK LANJUT TUGAS - JavaScript (DATABASE MODE)
// Prioritas diambil LANGSUNG dari kolom `prioritas` di DB
// ============================================

(function() {
    const token = localStorage.getItem('sipkj_token');
    const role = localStorage.getItem('sipkj_role');
    if (!token) { window.location.href = '../auth/login.html'; return; }
    if (role !== 'petugas') {
        alert('Akses ditolak. Halaman ini khusus untuk petugas lapangan.');
        window.location.href = '../auth/login.html';
    }
})();

// ============================================
// ✅ PRIORITAS: BACA DARI DATABASE (BUKAN TEBAKAN KATEGORI)
// Signature berubah: (prioritas, kategori) → prioritas utama, kategori fallback
// ============================================
function getPriorityInfo(prioritas, kategori) {
    // 1. Prioritas utama: kolom `prioritas` dari database
    const prio = String(prioritas || '').toLowerCase().trim();

    if (prio === 'tinggi') return { text: 'Tinggi', class: 'high' };
    if (prio === 'rendah') return { text: 'Rendah', class: 'low' };
    if (prio === 'sedang') return { text: 'Sedang', class: 'medium' };

    // 2. Fallback (jika kolom prioritas kosong/NULL di DB):
    //    baru gunakan heuristik kategori agar tetap ada nilainya
    const kat = String(kategori || '').toLowerCase().trim();
    if (kat === 'drainase' || kat === 'fasilitas') return { text: 'Tinggi', class: 'high' };
    if (kat === 'marka') return { text: 'Rendah', class: 'low' };

    // 3. Default
    return { text: 'Sedang', class: 'medium' };
}

function handleLogout() {
    if (confirm('Apakah Anda yakin ingin logout?')) {
        localStorage.removeItem('sipkj_token');
        localStorage.removeItem('sipkj_user');
        localStorage.removeItem('sipkj_role');
        window.location.href = '../auth/login.html';
    }
}

function updatePetugasInfo() {
    const userData = localStorage.getItem('sipkj_user');
    if (userData) {
        try {
            const user = JSON.parse(userData);
            const el = document.getElementById('petugasName');
            if (el) el.textContent = user.username || 'Petugas';
        } catch (e) { console.error(e); }
    }
}

async function loadTaskDetail() {
    const taskId = new URLSearchParams(window.location.search).get('id');
    if (!taskId) {
        alert('ID Tugas tidak ditemukan.');
        window.location.href = 'tugas-saya.html';
        return;
    }
    try {
        const response = await API.get(`${API_CONFIG.ENDPOINTS.PETUGAS_DETAIL}?id=${encodeURIComponent(taskId)}`);
        if (!response.success || !response.data) {
            throw new Error(response.message || 'Data tugas tidak ditemukan.');
        }
        renderTaskDetail(response.data);
    } catch (error) {
        console.error('Gagal memuat detail tugas:', error);
        const title = document.getElementById('taskTitle');
        if (title) title.textContent = 'Gagal memuat data tugas';
        const desc = document.getElementById('taskDescription');
        if (desc) desc.textContent = error.message;
    }
}

function renderTaskDetail(task) {
    document.getElementById('taskTitle').textContent = task.judul || 'Tanpa Judul';
    document.getElementById('taskDescription').textContent =
        task.deskripsi || 'Tidak ada deskripsi yang diberikan.';

    // Lokasi
    const lokasiParts = task.lokasi ? task.lokasi.split(',') : [];
    document.getElementById('taskLocation').textContent =
        lokasiParts[0] ? lokasiParts[0].trim() : (task.lokasi || '-');
    document.getElementById('taskCity').textContent =
        lokasiParts[1] ? lokasiParts[1].trim() : 'Kota Ternate';

    // Maps
    const mapsQuery = encodeURIComponent((task.lokasi || '') + ', Kota Ternate');
    const mapsLink = document.getElementById('mapsLink');
    if (mapsLink) mapsLink.href = `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`;

    // ✅ PRIORITAS DARI DATABASE (bukan dari kategori)
    const prio = getPriorityInfo(task.prioritas, task.kategori);
    const badge = document.getElementById('priorityBadge');
    if (badge) {
        badge.textContent = `Prioritas ${prio.text}`;
        badge.className = `priority-badge ${prio.class}`;
    }

    // Deadline (created_at + 7 hari)
    const date = new Date(String(task.created_at).replace(' ', 'T'));
    if (!isNaN(date.getTime())) {
        date.setDate(date.getDate() + 7);
        const options = { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' };
        document.getElementById('taskDeadline').textContent =
            date.toLocaleDateString('id-ID', options) + ' WIB';
    } else {
        document.getElementById('taskDeadline').textContent = '-';
    }

    updateStatusAndTimeline(task.status);

    const workButton = document.getElementById('workButton');
    if (workButton) {
        workButton.onclick = () => {
            window.location.href = `proses-penanganan.html?id=${task.id}`;
        };
    }
}

function updateStatusAndTimeline(status) {
    const s = (status || '').toLowerCase() === 'diterima' ? 'verifikasi' : (status || '').toLowerCase();
    const statusBadge = document.getElementById('currentStatusBadge');
    const steps = [
        document.getElementById('step1'), document.getElementById('step2'),
        document.getElementById('step3'), document.getElementById('step4')
    ];

    const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" width="14" height="14"><polyline points="20 6 9 17 4 12"/></svg>';
    const DOT = '<span class="step-dot"></span>';

    steps.forEach(step => {
        if (!step) return;
        step.className = 'progress-step pending';
        step.querySelector('.step-circle').innerHTML = DOT;
    });

    if (s === 'verifikasi' || s === 'diterima') {
        statusBadge.innerHTML = '<span class="status-dot"></span> Diverifikasi (Siap Dikerjakan)';
        statusBadge.className = 'received-badge';
        steps[0].className = 'progress-step completed';
        steps[0].querySelector('.step-circle').innerHTML = CHECK;
        steps[1].className = 'progress-step completed';
        steps[1].querySelector('.step-circle').innerHTML = CHECK;
        steps[2].className = 'progress-step pending active';
    }
    else if (s === 'proses') {
        statusBadge.innerHTML = '<span class="status-dot" style="background:#f59e0b;"></span> Dalam Proses';
        statusBadge.className = 'received-badge';
        steps[0].className = 'progress-step completed';
        steps[0].querySelector('.step-circle').innerHTML = CHECK;
        steps[1].className = 'progress-step completed';
        steps[1].querySelector('.step-circle').innerHTML = CHECK;
        steps[2].className = 'progress-step completed';
        steps[2].querySelector('.step-circle').innerHTML = CHECK;
        steps[3].className = 'progress-step pending active';
    }
    else if (s === 'selesai') {
        statusBadge.innerHTML = '<span class="status-dot" style="background:#10b981;"></span> Selesai';
        statusBadge.className = 'received-badge';
        steps.forEach((step) => {
            step.className = 'progress-step completed';
            step.querySelector('.step-circle').innerHTML = CHECK;
        });
        const workButton = document.getElementById('workButton');
        if (workButton) workButton.style.display = 'none';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    updatePetugasInfo();
    loadTaskDetail();
});