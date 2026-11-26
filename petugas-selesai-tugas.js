(() => {
    const token = localStorage.getItem('sipkj_token');
    if (!token || localStorage.getItem('sipkj_role') !== 'petugas') {
        location.href = '../auth/login.html';
        return;
    }

    const $ = id => document.getElementById(id);
    const taskId = new URLSearchParams(location.search).get('id');
    let task = null;

    // ========================================
    // FORMAT TANGGAL STEPPER (DENGAN FALLBACK)
    // ========================================
    function formatStepperDate(dateString, defaultText = 'Menunggu') {
        if (!dateString) return defaultText;
        
        // Handle format MySQL "YYYY-MM-DD HH:MM:SS"
        const d = new Date(String(dateString).replace(' ', 'T'));
        if (isNaN(d.getTime())) return defaultText;

        // Format: "25 Nov 2026, 08:30 WIB"
        const options = {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        };
        return d.toLocaleDateString('id-ID', options) + ' WIB';
    }

    function getInitialName(name) {
        if (!name) return 'Sistem';
        const parts = String(name).trim().split(/\s+/);
        if (parts.length === 1) return parts[0];
        return parts[0] + ' ' + parts[parts.length - 1][0] + '.';
    }

    // ========================================
    // UPDATE PENGHITUNG KARAKTER BAP (LIVE)
    // ========================================
    function updateBapCounter() {
        const ta = $('bapTextarea');
        const counter = $('bapCharCount');
        if (!ta || !counter) return;
        const len = ta.value.length;
        counter.textContent = `${len} karakter • Auto-saved`;
    }

    // ========================================
    // LOAD DETAIL TUGAS DARI DATABASE
    // ========================================
    async function load() {
        if (!taskId) {
            alert('ID tugas tidak ditemukan.');
            location.href = 'tugas-saya.html';
            return;
        }
        try {
            const r = await API.get(`${API_CONFIG.ENDPOINTS.PETUGAS_DETAIL}?id=${encodeURIComponent(taskId)}`);
            if (!r.success) throw new Error(r.message || 'Detail tugas gagal dimuat');
            
            task = r.data;
            if (task.status !== 'proses') throw new Error('Tugas belum dalam status proses atau sudah selesai.');

            // 1. Isi Info Box
            $('taskKendala').textContent = task.kategori || task.judul || '-';
            $('taskLocation').textContent = task.lokasi || '-';
            $('taskPelapor').textContent = task.pelapor || 'Masyarakat';

            // 2. Isi BAP Textarea (dengan fallback)
            const bapInitial = task.keterangan_penanganan || task.hasil_petugas || '';
            if ($('bapTextarea')) {
                $('bapTextarea').value = bapInitial;
            }
            updateBapCounter();

            // 3. ✅ ISI TANGGAL STEPPER DARI DATABASE
            const petugasName = getInitialName(task.petugas_name || task.pelapor || 'Petugas');
            
            // Step 1: Diajukan (mengambil created_at)
            if ($('step1Date')) {
                $('step1Date').textContent = formatStepperDate(task.created_at, 'Menunggu');
            }
            
            // Step 2: Verifikasi (mengambil status_verifikasi_at, fallback ke updated_at)
            if ($('step2Date')) {
                $('step2Date').textContent = formatStepperDate(
                    task.status_verifikasi_at || task.status_log?.find(x => x.status === 'verifikasi')?.created_at, 
                    'Menunggu Admin'
                );
            }
            
            // Step 3: Proses (mengambil status_proses_at, fallback ke updated_at)
            if ($('step3Date')) {
                $('step3Date').textContent = formatStepperDate(
                    task.status_proses_at || task.status_log?.find(x => x.status === 'proses')?.created_at || task.mulai_at, 
                    petugasName
                );
            }
            
            const step4 = document.getElementById('step4Date');
            if (step4) step4.textContent = formatStepperDate(
                task.status_selesai_at || task.status_log?.find(x => x.status === 'selesai')?.created_at || task.selesai_at,
                'Menunggu Selesai Pengerjaan'
            );

        } catch (e) {
            alert(e.message);
            location.href = 'tugas-saya.html';
        }
    }

    // ========================================
    // INIT EVENT LISTENER
    // ========================================
    document.addEventListener('DOMContentLoaded', () => {
        // Preview foto
        const input = $('fotoBuktiSelesai');
        const preview = $('previewFotoSelesai');

        if (input && preview) {
            input.addEventListener('change', () => {
                const f = input.files?.[0];
                if (!f) {
                    preview.style.display = 'none';
                    preview.innerHTML = '';
                    return;
                }
                preview.style.display = 'flex';
                const url = URL.createObjectURL(f);
                const sizeMB = (f.size / 1024 / 1024).toFixed(1);
                preview.innerHTML = `
                    <div class="file-item">
                        <div class="file-preview">
                            <img src="${url}" alt="Pratinjau foto bukti selesai">
                            <span class="file-size-badge">${sizeMB} MB</span>
                            <button type="button" class="remove-file" onclick="removeFotoSelesai()" aria-label="Hapus foto">✕</button>
        </div>
                        <span class="file-status">1 file menunggu untuk diupload</span>
                    </div>`;
            });
        }

        // Drag & drop visual pada upload area
        const uploadArea = $('uploadArea');
        if (uploadArea && input) {
            ['dragenter', 'dragover'].forEach(ev =>
                uploadArea.addEventListener(ev, e => {
                    e.preventDefault();
                    uploadArea.classList.add('dragover');
                })
            );
            ['dragleave', 'drop'].forEach(ev =>
                uploadArea.addEventListener(ev, e => {
                    e.preventDefault();
                    uploadArea.classList.remove('dragover');
                })
            );
            uploadArea.addEventListener('drop', e => {
                const f = e.dataTransfer.files?.[0];
                if (f) {
                    const dt = new DataTransfer();
                    dt.items.add(f);
                    input.files = dt.files;
                    input.dispatchEvent(new Event('change'));
                }
            });
        }

        // Live counter untuk textarea BAP
        const bapTa = $('bapTextarea');
        if (bapTa) {
            bapTa.addEventListener('input', updateBapCounter);
        }

        load();
    });

    // ========================================
    // HAPUS FOTO
    // ========================================
    window.removeFotoSelesai = () => {
        const input = $('fotoBuktiSelesai');
        const preview = $('previewFotoSelesai');
        if (input) input.value = '';
        if (preview) {
            preview.innerHTML = '';
            preview.style.display = 'none';
        }
    };

    // ========================================
    // KONFIRMASI SELESAI
    // ========================================
    window.konfirmasiSelesai = async () => {
        if (!task) return;

        const bapCatatan = $('bapTextarea')?.value.trim() || '';
        const foto = $('fotoBuktiSelesai')?.files?.[0];
        const isSopChecked = $('sopCheckbox')?.checked;

        if (!bapCatatan) {
            alert('Tuliskan Catatan Berita Acara Pengerjaan (BAP) terlebih dahulu.');
            $('bapTextarea')?.focus();
            return;
        }
        if (!foto) {
            alert('Unggah foto bukti selesai terlebih dahulu.');
            $('fotoBuktiSelesai')?.click();
            return;
        }
        if (!isSopChecked) {
            alert('Anda harus menyetujui Pernyataan Tanggung Jawab & Kepatuhan SOP.');
            return;
        }
        if (foto.size > 5 * 1024 * 1024) {
            alert('Ukuran foto maksimal 5 MB.');
            return;
        }

        if (!confirm('Konfirmasi bahwa penanganan pengaduan ini sudah selesai?')) return;

        const btn = document.querySelector('.btn-primary');
        const old = btn?.innerHTML;
        if (btn) {
            btn.disabled = true;
            btn.textContent = 'Menyimpan...';
        }

        try {
            const fd = new FormData();
            fd.append('id', String(task.id));
            fd.append('status', 'selesai');
            fd.append('keterangan_penanganan', bapCatatan);
            fd.append('hasil_penanganan', bapCatatan); // Kompatibilitas backend lama
            fd.append('foto_bukti_selesai', foto);

            const r = await API.upload(API_CONFIG.ENDPOINTS.PETUGAS_UPDATE_STATUS, fd);
            if (!r.success) throw new Error(r.message || 'Gagal menyelesaikan tugas');

            alert(r.message || 'Tugas berhasil diselesaikan.');
            location.href = 'riwayat-tugas.html';
        } catch (e) {
            alert(e.message);
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = old;
            }
        }
    };

    // ========================================
    // LOGOUT
    // ========================================
    window.handleLogout = () => {
        if (confirm('Apakah Anda yakin ingin logout?')) {
            localStorage.removeItem('sipkj_token');
            localStorage.removeItem('sipkj_user');
            localStorage.removeItem('sipkj_role');
            location.href = '../auth/login.html';
        }
    };
})();