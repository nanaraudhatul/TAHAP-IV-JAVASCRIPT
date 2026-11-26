(() => {
  const token = localStorage.getItem('sipkj_token');
  if (!token || localStorage.getItem('sipkj_role') !== 'petugas') {
    location.href = '../auth/login.html'; return;
  }

  const $ = id => document.getElementById(id);
  const taskId = new URLSearchParams(location.search).get('id');
  let task = null;
  let selectedProcessPhoto = null;

  // ========================================
  // FUNGSI FORMAT WAKTU DARI DATABASE
  // ========================================
  function formatWaktu(dateString) {
    if (!dateString) return '-';
    try {
      const date = new Date(dateString);
      // Format: 08:15 WIT • Sistem
      const time = date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':');
      return `${time} WIT • Sistem`;
    } catch (e) {
      return '-';
    }
  }

  // ========================================
  // 1. LOAD DATA
  // ========================================
  async function load() {
    try {
      const r = await API.get(`${API_CONFIG.ENDPOINTS.PETUGAS_DETAIL}?id=${taskId}`);
      task = r.data;
      
      $('taskTitle').textContent = task.judul || 'Tanpa Judul';
      $('taskKendala').textContent = task.kategori || '-';
      $('taskLocation').textContent = task.lokasi || '-';
      $('taskPelapor').textContent = task.pelapor || '-';
      
      $('bapTextarea').value = task.keterangan_penanganan || '';
      updateCount();
      
      // Menampilkan Waktu Real-time dari Database ke dalam Stepper
      if ($('stepDiajukan')) {
          // Menggunakan field created_at (sesuaikan jika nama field di DB Anda berbeda)
          $('stepDiajukan').textContent = formatWaktu(task.created_at || task.tanggal_lapor);
      }
      if ($('stepVerifikasi')) {
          // Menggunakan field verified_at (sesuaikan jika nama field di DB Anda berbeda)
          $('stepVerifikasi').textContent = formatWaktu(task.verified_at || task.tanggal_verifikasi);
      }
      
      initUpload();
    } catch (e) { 
      alert(e.message); 
      location.href = 'tugas-saya.html'; 
    }
  }

  function updateCount() {
    const t = $('bapTextarea'), c = $('charCount');
    if (t && c) c.textContent = `${t.value.length} karakter`;
  }

  // ========================================
  // 2. LOGIKA UPLOAD FOTO
  // ========================================
  function initUpload() {
    const area = $('uploadArea');
    const input = $('fileInput');
    const grid = $('photoGrid');
    
    if (!area || !input || !grid) return;

    area.addEventListener('click', () => input.click());

    input.addEventListener('change', () => {
      Array.from(input.files).forEach(f => handleFile(f, grid));
    });

    ['dragover', 'dragenter'].forEach(ev =>
      area.addEventListener(ev, e => {
        e.preventDefault();
        area.classList.add('drag');
      })
    );
    ['dragleave', 'drop'].forEach(ev =>
      area.addEventListener(ev, e => {
        e.preventDefault();
        area.classList.remove('drag');
      })
    );
    area.addEventListener('drop', e => {
      Array.from(e.dataTransfer.files).forEach(f => handleFile(f, grid));
    });
  }

  function handleFile(file, grid) {
    if (selectedProcessPhoto) {
      alert('Untuk dokumentasi proses, unggah satu foto terlebih dahulu.');
      return;
    }
    if (!file.type.startsWith('image/')) {
      alert('File harus berupa gambar (JPG, PNG).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('Ukuran file maksimal 5MB.');
      return;
    }

    selectedProcessPhoto = file;
    const card = document.createElement('div');
    card.className = 'photo-card';

    const reader = new FileReader();
    reader.onload = e => {
      card.innerHTML = `
        <div class="photo-wrapper">
          <span class="photo-badge badge-process">Progress</span>
          <button class="photo-remove" type="button" title="Hapus">✕</button>
          <img src="${e.target.result}" alt="${file.name}">
        </div>
        <div class="photo-meta">
          <span class="photo-name">${file.name}</span>
          <span class="photo-size">${(file.size / 1024).toFixed(0)} KB</span>
        </div>`;
      
      card.querySelector('.photo-remove').onclick = () => { selectedProcessPhoto = null; card.remove(); };
    };
    reader.readAsDataURL(file);
    grid.appendChild(card);
  }

  // ========================================
  // 3. KONFIRMASI PROSES
  // ========================================
  document.addEventListener('DOMContentLoaded', () => {
    $('bapTextarea')?.addEventListener('input', updateCount);

    $('btnKonfirmasiProses')?.addEventListener('click', async () => {
      const keterangan = $('bapTextarea')?.value.trim() || '';
      if (!keterangan) {
        alert('Masukkan keterangan penanganan terlebih dahulu.');
        $('bapTextarea')?.focus();
        return;
      }

      const btn = $('btnKonfirmasiProses'), old = btn.innerHTML;
      btn.disabled = true; btn.textContent = 'Menyimpan...';

      try {
        const formData = new FormData();
        formData.append('id', Number(taskId));
        formData.append('status', 'proses');
        formData.append('keterangan_penanganan', keterangan);

        // Ambil foto yang dipilih
        if (selectedProcessPhoto) formData.append('foto_proses', selectedProcessPhoto);

        const r = await API.upload(API_CONFIG.ENDPOINTS.PETUGAS_UPDATE_STATUS, formData);
        
        if (!r.success) throw new Error(r.message || 'Gagal update status');
        
        alert('Status penanganan berhasil disimpan.');
        location.href = 'tugas-saya.html';
        
      } catch (e) {
        alert(e.message);
        btn.disabled = false; btn.innerHTML = old;
      }
    });

    load();
  });
})();