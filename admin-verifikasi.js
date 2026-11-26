// ========================================
// ADMIN VERIFIKASI - JavaScript (DATABASE MODE)
// ========================================

(function() {
    const token = localStorage.getItem('sipkj_token');
    const role = localStorage.getItem('sipkj_role');
    if (!token) { window.location.href = '../auth/login.html'; return; }
    if (role !== 'admin') { alert('Anda tidak memiliki akses sebagai admin'); window.location.href = '../auth/login.html'; }
})();

let allPengaduan = [];
let filteredPengaduan = [];
let currentDetailId = null;
let selectedVerifikasi = 'valid';
let currentPage = 1;
const itemsPerPage = 10;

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

function updateAdminInfo() {
    const userData = localStorage.getItem('sipkj_user');
    if (userData) {
        try {
            const user = JSON.parse(userData);
            document.getElementById('adminName').textContent = user.username || 'Admin';
        } catch (e) { console.error('Error parsing user data:', e); }
    }
}

function setCurrentDate() {
    const now = new Date();
    const options = { day: '2-digit', month: 'short', year: 'numeric' };
    const dateEl = document.getElementById('currentDate');
    if (dateEl) dateEl.textContent = now.toLocaleDateString('id-ID', options);
}

function formatDateTime(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    const options = { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' };
    return date.toLocaleDateString('id-ID', options);
}

async function loadVerifikasiData() {
    try {
        const response = await API.get(API_CONFIG.ENDPOINTS.LIST_PENGADUAN);
        if (!response.success) throw new Error(response.message || 'Gagal mengambil data dari database');
        const result = response.data || [];

        const totalPengaduan = result.length;
        const menungguVerifikasi = result.filter(d => d.status === 'diajukan' || d.status === 'baru').length;
        const dalamProses = result.filter(d => d.status === 'proses' || d.status === 'verifikasi').length;
        const selesai = result.filter(d => d.status === 'selesai').length;

        document.getElementById('statTotal').textContent = totalPengaduan;
        document.getElementById('statPending').textContent = menungguVerifikasi;
        document.getElementById('statProcess').textContent = dalamProses;
        document.getElementById('statDone').textContent = selesai;

        let dataMenunggu = result.filter(item => {
            const status = (item.status || '').toLowerCase();
            return status === 'diajukan' || status === 'baru';
        });

        dataMenunggu.forEach((item, index) => { item.noUrut = index + 1; });
        allPengaduan = dataMenunggu;

        if (allPengaduan.length === 0) {
            document.getElementById('verifikasiTableBody').innerHTML = '<tr><td colspan="8" style="text-align:center;padding:40px;color:#94a3b8;">Tidak ada pengaduan yang menunggu verifikasi</td></tr>';
            renderPagination(0);
        } else {
            applyFilters();
        }
    } catch (error) {
        document.getElementById('verifikasiTableBody').innerHTML = `<tr><td colspan="8" style="text-align:center;padding:40px;color:#ef4444;">Gagal memuat data database.</td></tr>`;
        renderPagination(0);
    }
}

function applyFilters() {
    const search = document.getElementById('searchInput')?.value.toLowerCase().trim() || '';
    const kategori = document.getElementById('filterKategori')?.value.toLowerCase().trim() || '';
    const status = document.getElementById('filterStatus')?.value.toLowerCase().trim() || '';

    const bulanShort = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agu', 'sep', 'okt', 'nov', 'des'];
    const bulanLong = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];
    const containsMonth = bulanShort.some(b => search.includes(b)) || bulanLong.some(b => search.includes(b));
    const isPureNumber = /^\d+$/.test(search);

    filteredPengaduan = allPengaduan.filter(item => {
        const noUrutStr = item.noUrut ? item.noUrut.toString() : '';
        const idStr = item.id ? item.id.toString() : '';
        const judul = (item.judul || '').toLowerCase();
        const pelapor = (item.pelapor || item.nama_pelapor || '').toLowerCase();
        const kategoriItem = (item.kategori || '').toLowerCase();
        const lokasi = (item.lokasi || '').toLowerCase();
        const deskripsi = (item.deskripsi || '').toLowerCase();
        const statusItem = (item.status || '').toLowerCase();

        let dateSearchable = '';
        if (item.created_at) {
            const d = new Date(item.created_at);
            const yyyy = d.getFullYear().toString();
            const mm = String(d.getMonth() + 1).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            const mShort = bulanShort[d.getMonth()];
            const mLong = bulanLong[d.getMonth()];
            dateSearchable = `${dd} ${mShort} ${yyyy} ${dd} ${mLong} ${yyyy} ${mShort} ${yyyy} ${mLong} ${yyyy} ${dd}-${mShort}-${yyyy} ${dd}/${mShort}/${yyyy}`.toLowerCase();
        }

        let matchSearch = true;
        if (search) {
            if (isPureNumber && !containsMonth) {
                matchSearch = noUrutStr.includes(search) || idStr.includes(search);
            } else if (containsMonth) {
                matchSearch = dateSearchable.includes(search) || judul.includes(search) || pelapor.includes(search) || kategoriItem.includes(search) || lokasi.includes(search) || deskripsi.includes(search);
            } else {
                matchSearch = judul.includes(search) || pelapor.includes(search) || kategoriItem.includes(search) || lokasi.includes(search) || deskripsi.includes(search) || statusItem.includes(search);
            }
        }

        const matchKategori = !kategori || (kategoriItem === kategori);
        const matchStatus = !status || (statusItem === status);
        return matchSearch && matchKategori && matchStatus;
    });

    currentPage = 1;
    renderTable();
}

function renderTable() {
    const tbody = document.getElementById('verifikasiTableBody');
    if (!tbody) return;
    tbody.innerHTML = '';

    if (filteredPengaduan.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:40px;color:#94a3b8;">Tidak ada data yang cocok</td></tr>';
        renderPagination(0);
        return;
    }

    const statusConfig = {
        'diajukan': { text: 'Menunggu Verifikasi', class: 'menunggu' },
        'baru': { text: 'Menunggu Verifikasi', class: 'menunggu' },
        'verifikasi': { text: 'Dalam Proses', class: 'proses' },
        'proses': { text: 'Dalam Proses', class: 'proses' },
        'selesai': { text: 'Selesai', class: 'selesai' },
        'ditolak': { text: 'Ditolak', class: 'ditolak' }
    };

    const totalPages = Math.ceil(filteredPengaduan.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const pageData = filteredPengaduan.slice(startIndex, endIndex);

    pageData.forEach((item, index) => {
        const status = statusConfig[item.status] || statusConfig['diajukan'];
        const kategoriText = item.kategori ? item.kategori.charAt(0).toUpperCase() + item.kategori.slice(1) : '-';
        const pelapor = item.pelapor || item.nama_pelapor || 'Masyarakat';

        const row = document.createElement('tr');
        row.innerHTML = `
            <td><input type="checkbox" class="row-checkbox" data-id="${item.id}"></td>
            <td>${item.noUrut || startIndex + index + 1}</td>
            <td>
                <strong>${item.judul || '-'}</strong><br>
                <small style="color:#64748b;">Oleh: ${pelapor}</small>
            </td>
            <td>${kategoriText}</td>
            <td>${item.lokasi || '-'}</td>
            <td>${formatDateTime(item.created_at)}</td>
            <td><span class="status-badge-verif ${status.class}">${status.text}</span></td>
            <td>
                <div class="action-buttons">
                    <button class="btn-verifikasi" onclick="openVerifikasiModal(${item.id})">
                        Verifikasi
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });

    renderPagination(totalPages);
}

function renderPagination(totalPages) {
    let paginationContainer = document.getElementById('verifikasiPagination');
    if (!paginationContainer) {
        paginationContainer = document.createElement('div');
        paginationContainer.id = 'verifikasiPagination';
        paginationContainer.className = 'pagination-container';
        const tableCard = document.querySelector('.table-card');
        if (tableCard) tableCard.appendChild(paginationContainer);
    }
    paginationContainer.innerHTML = '';

    if (totalPages <= 1) { paginationContainer.style.display = 'none'; return; }
    paginationContainer.style.display = 'flex';

    const prevBtn = document.createElement('button');
    prevBtn.className = `pagination-btn ${currentPage === 1 ? 'disabled' : ''}`;
    prevBtn.innerHTML = '‹';
    prevBtn.onclick = () => { if (currentPage > 1) { currentPage--; renderTable(); } };
    paginationContainer.appendChild(prevBtn);

    for (let i = 1; i <= totalPages; i++) {
        const btn = document.createElement('button');
        btn.className = `pagination-btn ${i === currentPage ? 'active' : ''}`;
        btn.textContent = i;
        btn.onclick = () => { currentPage = i; renderTable(); };
        paginationContainer.appendChild(btn);
    }

    const nextBtn = document.createElement('button');
    nextBtn.className = `pagination-btn ${currentPage === totalPages ? 'disabled' : ''}`;
    nextBtn.innerHTML = '›';
    nextBtn.onclick = () => { if (currentPage < totalPages) { currentPage++; renderTable(); } };
    paginationContainer.appendChild(nextBtn);
}

async function openVerifikasiModal(id) {
    currentDetailId = id;
    const modal = document.getElementById('verifikasiModal');
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = '<div style="text-align:center;padding:40px;color:#94a3b8;">Memuat data...</div>';
    modal.classList.add('show');

    try {
        const responseDetail = await API.get(API_CONFIG.ENDPOINTS.DETAIL_PENGADUAN + '?id=' + id);
        if (!responseDetail.success || !responseDetail.data) {
            modalBody.innerHTML = '<div style="text-align:center;padding:40px;color:#ef4444;">Data tidak ditemukan</div>';
            return;
        }

        const data = responseDetail.data;
        let aiPrediction = null;
        try {
            const endpointAI = API_CONFIG.ENDPOINTS.NAIVE_BAYES || '/backend/api/admin/naive-bayes.php';
            const responseAI = await API.post(endpointAI, {
                judul: data.judul || '',
                deskripsi: data.deskripsi || '',
                kategori: data.kategori || ''
            });
            if (responseAI.success && responseAI.prediction) aiPrediction = responseAI.prediction;
        } catch (err) { console.warn('⚠️ Gagal memuat AI:', err); }

        renderModalContent(data, aiPrediction);
    } catch (error) {
        modalBody.innerHTML = '<div style="text-align:center;padding:40px;color:#ef4444;">Gagal memuat data</div>';
    }
}

function renderModalContent(data, aiPrediction) {
    const modalBody = document.getElementById('modalBody');
    const statusConfig = {
        'diajukan': { text: 'Menunggu Verifikasi', class: 'menunggu' },
        'baru': { text: 'Menunggu Verifikasi', class: 'menunggu' },
        'verifikasi': { text: 'Dalam Proses', class: 'proses' },
        'proses': { text: 'Dalam Proses', class: 'proses' },
        'selesai': { text: 'Selesai', class: 'selesai' },
        'ditolak': { text: 'Ditolak', class: 'ditolak' }
    };

    const statusInfo = statusConfig[data.status] || statusConfig['diajukan'];
    const kategoriText = data.kategori ? data.kategori.charAt(0).toUpperCase() + data.kategori.slice(1) : '-';
    const pelaporName = data.pelapor || data.nama_pelapor || 'Masyarakat';
    const pelaporPhone = data.telepon || 'Tidak ada nomor telepon';
    const pelaporEmail = data.email || 'Tidak ada email';
    
    let fotoHtml = '';
    let fotoList = [];
    if (data.foto && Array.isArray(data.foto) && data.foto.length > 0) fotoList = data.foto;
    else if (data.foto && typeof data.foto === 'string' && data.foto.length > 0) fotoList = [data.foto];

    if (fotoList.length > 1) {
        const fotoUtama = fotoList[0];
        const fotoKedua = fotoList[1];
        const fotoKetiga = fotoList[2] || fotoList[1];
        const sisaFoto = fotoList.length - 1;
        fotoHtml = `
            <div class="foto-grid-modal">
                <div class="foto-main"><img src="${fotoUtama}" alt="Foto Utama"></div>
                <div class="foto-side">
                    <div class="foto-side-item"><img src="${fotoKedua}" alt="Foto 2"></div>
                    <div class="foto-side-item"><img src="${fotoKetiga}" alt="Foto 3">${sisaFoto > 1 ? `<div class="foto-overlay">+${sisaFoto} Foto</div>` : ''}</div>
                </div>
            </div>
        `;
    } else if (fotoList.length === 1) {
        fotoHtml = `<div style="margin-bottom: 20px;"><div style="border-radius:12px; overflow:hidden; height:250px; width:100%;"><img src="${fotoList[0]}" alt="Foto Bukti" style="width:100%; height:100%; object-fit:cover;"></div></div>`;
    } else {
        fotoHtml = '<div style="padding:40px;text-align:center;color:#94a3b8;background:#f8fafc;border-radius:10px;border:1px dashed #cbd5e1;margin-bottom:20px;">Tidak ada foto yang dilampirkan</div>';
    }

    let aiPredictionHtml = '';
    if (aiPrediction) {
        const isMatch = aiPrediction.match_status === 'match';
        const matchBadge = aiPrediction.match_status ? `<span class="ai-match-badge ${isMatch ? 'match' : 'mismatch'}">${isMatch ? '✓ Sesuai Kategori' : '⚠ Berbeda Kategori'}</span>` : '';
        aiPredictionHtml = `
            <div class="ai-prediction-box" style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:16px; margin-bottom:20px;">
                <div style="display:flex; align-items:center; gap:8px; margin-bottom:12px; font-weight:700; color:#1e293b; font-size:13px;">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
                    PREDIKSI AI (NAIVE BAYES)
                </div>
                <div style="background:white; border:1px solid #e2e8f0; border-radius:8px; padding:12px; display:flex; align-items:center; gap:12px;">
                    <div style="width:36px; height:36px; background:#1e3a5f; border-radius:8px; display:flex; align-items:center; justify-content:center; color:white;">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                    </div>
                    <div style="flex:1;">
                        <div style="font-size:11px; color:#64748b; margin-bottom:2px;">Kategori Terprediksi</div>
                        <div style="font-size:14px; font-weight:700; color:#1e293b; display:flex; align-items:center; gap:8px;">
                            ${aiPrediction.category_label || aiPrediction.category}
                            ${matchBadge}
                        </div>
                    </div>
                </div>
                <div style="margin-top:12px;">
                    <div style="display:flex; justify-content:space-between; font-size:11px; color:#64748b; margin-bottom:4px;">
                        <span>Confidence Level</span>
                        <span style="font-weight:700; color:#059669;">${aiPrediction.confidence}%</span>
                    </div>
                    <div style="height:8px; background:#e2e8f0; border-radius:4px; overflow:hidden;">
                        <div style="height:100%; width:${aiPrediction.confidence}%; background:linear-gradient(90deg, #10b981, #059669); border-radius:4px; transition:width 1s ease;"></div>
                    </div>
                </div>
            </div>
        `;
    }

    modalBody.innerHTML = `
        <span class="modal-status-badge ${statusInfo.class}">${statusInfo.text}</span>
        <h2 class="modal-judul">${data.judul}</h2>
        <div class="modal-meta">
            <span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>${data.lokasi || '-'}</span>
            <span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>${formatDateTime(data.created_at)}</span>
        </div>
        <span class="modal-kategori-badge" style="margin-bottom:12px;">${kategoriText}</span>
        ${fotoHtml}
        <div class="info-section">
            <div class="info-section-title"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>PELAPOR</div>
            <div class="pelapor-info" style="align-items: flex-start; background: transparent; padding: 0;">
                <div class="pelapor-avatar" style="background: #f1f5f9; color: #64748b; border: 1px solid #e2e8f0;"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></div>
                <div class="pelapor-details">
                    <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 2px;">
                        <div class="pelapor-name" style="margin-bottom: 0;">${pelaporName}</div>
                        <span class="pelapor-role-badge" style="background: #f1f5f9; color: #475569; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">Masyarakat</span>
                    </div>
                    <div class="pelapor-contact-info" style="display: flex; gap: 12px; font-size: 12px; color: #64748b;">
                        <span style="display: flex; align-items: center; gap: 4px;"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>${pelaporPhone}</span>
                        <span style="display: flex; align-items: center; gap: 4px;"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>${pelaporEmail}</span>
                    </div>
                </div>
            </div>
        </div>
        <div class="info-section">
            <div class="info-section-title"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/></svg>DESKRIPSI</div>
            <div class="deskripsi-box">${data.deskripsi || '-'}</div>
        </div>
        ${aiPredictionHtml}
        <div class="modal-divider"></div>
        <div class="verifikasi-form">
            <div class="verifikasi-form-title">VERIFIKASI ADMIN</div>
            
            <!-- ⭐ TAMBAHAN: DROPDOWN PRIORITAS -->
            <div class="form-group" style="margin-bottom: 16px;">
                <label style="font-size: 13px; font-weight: 600; color: #1e293b; display: block; margin-bottom: 8px;">Tingkat Prioritas Penanganan</label>
                <select id="prioritasSelect" style="width: 100%; padding: 10px; border: 1.5px solid #e2e8f0; border-radius: 8px; font-family: inherit; font-size: 14px;">
                    <option value="rendah">Rendah (Bisa ditunda)</option>
                    <option value="sedang" selected>Sedang (Normal)</option>
                    <option value="tinggi">Tinggi (Membahayakan / Urgent)</option>
                </select>
            </div>

            <label class="radio-option selected" id="optionValid" onclick="selectVerifikasi('valid')">
                <input type="radio" name="verifikasi" value="valid" checked>
                <div class="radio-option-content"><div class="radio-option-title">Valid</div><div class="radio-option-desc">Pengaduan sesuai dan layak diproses</div></div>
            </label>
            <label class="radio-option" id="optionInvalid" onclick="selectVerifikasi('invalid')">
                <input type="radio" name="verifikasi" value="invalid">
                <div class="radio-option-content"><div class="radio-option-title">Tidak Valid</div><div class="radio-option-desc">Data tidak sesuai / duplikat</div></div>
            </label>
            <div class="catatan-verifikasi">
                <label>Catatan Verifikasi (opsional)</label>
                <textarea id="catatanVerifikasi" placeholder="Tulis catatan..."></textarea>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn-tolak" onclick="submitVerifikasi('ditolak')">Tolak</button>
            <button class="btn-verifikasi-final" onclick="submitVerifikasi('verifikasi')">Verifikasi & Tugaskan Otomatis</button>
        </div>
    `;
}

function selectVerifikasi(value) {
    selectedVerifikasi = value;
    document.getElementById('optionValid').classList.toggle('selected', value === 'valid');
    document.getElementById('optionInvalid').classList.toggle('selected', value === 'invalid');
    document.querySelector('#optionValid input').checked = value === 'valid';
    document.querySelector('#optionInvalid input').checked = value === 'invalid';
}

async function submitVerifikasi(newStatus) {
    if (!currentDetailId) return;
    const catatan = document.getElementById('catatanVerifikasi')?.value?.trim() || '';
    const prioritas = document.getElementById('prioritasSelect')?.value || 'sedang'; // ⭐ AMBIL PRIORITAS
    
    try {
        const result = await API.post(API_CONFIG.ENDPOINTS.ADMIN_VERIFIKASI, {
            pengaduan_id: Number(currentDetailId), 
            status: newStatus, 
            catatan: catatan,
            prioritas: prioritas // ⭐ KIRIM KE API
        });
        if (!result.success) throw new Error(result.message || 'Verifikasi gagal');
        alert(result.message || 'Status pengaduan berhasil diperbarui.');
        closeModal();
        await loadVerifikasiData();
    } catch (error) { alert(error.message); }
}

function closeModal() {
    document.getElementById('verifikasiModal').classList.remove('show');
    currentDetailId = null;
}

document.addEventListener('DOMContentLoaded', () => {
    updateAdminInfo();
    setCurrentDate();
    loadVerifikasiData();

    const searchInput = document.getElementById('searchInput');
    const filterKategori = document.getElementById('filterKategori');
    const filterStatus = document.getElementById('filterStatus');

    if (searchInput) {
        let timeout;
        searchInput.addEventListener('input', () => { clearTimeout(timeout); timeout = setTimeout(applyFilters, 300); });
    }
    if (filterKategori) filterKategori.addEventListener('change', applyFilters);
    if (filterStatus) filterStatus.addEventListener('change', applyFilters);

    document.getElementById('selectAll')?.addEventListener('change', function() {
        document.querySelectorAll('.row-checkbox').forEach(cb => { cb.checked = this.checked; });
    });

    document.getElementById('verifikasiModal')?.addEventListener('click', function(e) {
        if (e.target === this) closeModal();
    });
});