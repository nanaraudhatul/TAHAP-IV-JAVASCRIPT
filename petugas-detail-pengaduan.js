(() => {
  // Proteksi Akses
  const token = localStorage.getItem('sipkj_token');
  const role = localStorage.getItem('sipkj_role');
  if (!token || role !== 'petugas') {
    window.location.href = '../auth/login.html';
    return;
  }

  const $ = id => document.getElementById(id);
  const taskId = new URLSearchParams(window.location.search).get('id');

  // Helper Format Tanggal
  function formatDate(dateStr) {
    if (!dateStr) return '-';
    const d = new Date(String(dateStr).replace(' ', 'T'));
    if (isNaN(d)) return '-';
    return d.toLocaleDateString('id-ID', { 
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' 
    });
  }

  // Helper Render Timeline
  function renderTimeline(status, task) {
    const container = $('statusTimeline');
    if (!container) return;
    container.innerHTML = '';
    
    const logs = Array.isArray(task.status_log) ? task.status_log : [];
    const logTime = key => logs.find(item => String(item.status || item.new_status || '').toLowerCase() === key)?.created_at || null;
    const steps = [
      { key: 'diajukan', title: 'Pengaduan Diajukan', date: task.status_diajukan_at || task.created_at },
      { key: 'verifikasi', title: 'Diverifikasi Admin', date: task.status_verifikasi_at || logTime('verifikasi') },
      { key: 'proses', title: 'Sedang Ditangani Petugas', date: task.status_proses_at || logTime('proses') || task.mulai_at },
      { key: 'selesai', title: 'Selesai Ditangani', date: task.status_selesai_at || logTime('selesai') || task.selesai_at }
    ];

    let currentIndex = 0;
    if (status === 'verifikasi') currentIndex = 1;
    if (status === 'proses') currentIndex = 2;
    if (status === 'selesai') currentIndex = 3;

    steps.forEach((step, index) => {
      let stateClass = 'pending';
      
      if (index < currentIndex) {
        stateClass = 'completed';
      } else if (index === currentIndex) {
        if (status === 'selesai') {
          stateClass = 'completed';
        } else {
          stateClass = 'active';
        }
      }

      const el = document.createElement('div');
      el.className = `timeline-item ${stateClass}`;
      
      let iconSvg = '<span style="width:8px;height:8px;background:#cbd5e1;border-radius:50%;"></span>';
      if (stateClass === 'completed') {
        iconSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" width="12" height="12"><polyline points="20 6 9 17 4 12"/></svg>';
      } else if (stateClass === 'active') {
        iconSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" width="12" height="12"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';
      }

      el.innerHTML = `
        <div class="timeline-icon">${iconSvg}</div>
        <div class="timeline-content">
          <div class="timeline-title">${step.title}</div>
          <div class="timeline-date">${step.date ? formatDate(step.date) : '-'}</div>
        </div>
      `;
      container.appendChild(el);
    });
  }

  // Helper Render Foto (Menerima 3 jenis foto)
  function renderFoto(fotoData, fotoProsesData, fotoSelesaiData) {
    const fotoGrid = $('fotoGrid');
    const fotoSection = $('fotoSection');
    
    if (!fotoGrid || !fotoSection) return;
    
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
        div.style.position = 'relative';
        div.style.backgroundColor = '#f1f5f9';
        
        let badge = labelText ? `<span style="position:absolute;top:8px;left:8px;background:${color};color:white;padding:4px 8px;border-radius:4px;font-size:10px;font-weight:bold;z-index:10;">${labelText}</span>` : '';
        
        div.innerHTML = `
            ${badge}
            <img src="${src}" alt="Foto" style="width:100%;height:100%;object-fit:cover;cursor:pointer;" 
                 onerror="this.style.display='none'; this.parentElement.innerHTML='${badge}<div style=\\'display:flex;align-items:center;justify-content:center;height:100%;color:#94a3b8;font-size:12px;text-align:center;padding:10px;\\'>Gambar tidak ditemukan</div>';">
        `;
        
        const img = div.querySelector('img');
        if (img) img.onclick = () => window.open(src, '_blank');
        
        return div;
    };

    // 1. Foto Laporan Awal
    if (fotoData && fotoData.length > 0) {
        const title = document.createElement('h4');
        title.style.cssText = 'font-size: 14px; font-weight: 600; color: #475569; margin: 10px 0 5px 0; grid-column: 1 / -1;';
        title.textContent = 'Foto Laporan Awal';
        fotoGrid.appendChild(title);
        fotoData.forEach(foto => { if (foto) fotoGrid.appendChild(createFotoElement(getFullUrl(foto))); });
        adaFoto = true;
    }

    // 2. Foto Proses Petugas
    if (fotoProsesData && fotoProsesData.length > 0) {
        const title = document.createElement('h4');
        title.style.cssText = 'font-size: 14px; font-weight: 600; color: #d97706; margin: 15px 0 5px 0; grid-column: 1 / -1; border-top: 1px solid #e2e8f0; padding-top: 10px;';
        title.textContent = 'Dokumentasi Proses Penanganan';
        fotoGrid.appendChild(title);
        fotoProsesData.forEach(foto => { if (foto) fotoGrid.appendChild(createFotoElement(getFullUrl(foto), 'PROSES', '#f59e0b')); });
        adaFoto = true;
    }

    // 3. Foto Selesai Petugas
    if (fotoSelesaiData && fotoSelesaiData.length > 0) {
        const title = document.createElement('h4');
        title.style.cssText = 'font-size: 14px; font-weight: 600; color: #10b981; margin: 15px 0 5px 0; grid-column: 1 / -1; border-top: 1px solid #e2e8f0; padding-top: 10px;';
        title.textContent = 'Dokumentasi Hasil Akhir (Selesai)';
        fotoGrid.appendChild(title);
        fotoSelesaiData.forEach(foto => { if (foto) fotoGrid.appendChild(createFotoElement(getFullUrl(foto), 'SELESAI', '#10b981')); });
        adaFoto = true;
    }

    if (!adaFoto) {
        fotoGrid.innerHTML = '<p style="color:#94a3b8; font-size:14px; grid-column: 1 / -1;">Belum ada foto dokumentasi untuk pengaduan ini.</p>';
    }
    
    fotoSection.style.display = 'block';
  }

  async function loadDetail() {
    if (!taskId) {
      alert('ID pengaduan tidak valid.');
      window.history.back();
      return;
    }

    try {
      // ⭐ PERUBAHAN PENTING: Gunakan DETAIL_PENGADUAN, bukan PETUGAS_DETAIL
      const res = await API.get(`${API_CONFIG.ENDPOINTS.DETAIL_PENGADUAN}?id=${encodeURIComponent(taskId)}`);
      
      if (!res.success || !res.data) throw new Error(res.message || 'Data tidak ditemukan');
      const task = res.data;

      // Isi Data Teks
      $('detailJudul').textContent = task.judul || '-';
      $('detailDeskripsi').textContent = task.deskripsi || '-';
      $('detailKategori').textContent = task.kategori ? task.kategori.toUpperCase() : 'UMUM';
      $('detailLokasi').textContent = task.lokasi || '-';
      $('pelaporName').textContent = task.pelapor || 'Masyarakat';
      $('detailDate').textContent = formatDate(task.created_at);

      // Link Maps
      const mapsLink = $('mapsLink');

      if (mapsLink) {

          if (task.maps_link) {

              mapsLink.href = task.maps_link;
              mapsLink.style.display = 'inline-flex';

          } else if (task.lokasi) {

              mapsLink.href =
                  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(task.lokasi)}`;

              mapsLink.style.display = 'inline-flex';

          } else {

              mapsLink.style.display = 'none';

          }

      }

      // Status Badge
      const status = (task.status || '').toLowerCase();
      const statusBadge = $('statusBadge');
      statusBadge.textContent = status === 'verifikasi' ? 'VERIFIKASI' : status.toUpperCase();
      
      if (status === 'proses') {
        statusBadge.style.background = '#fef3c7';
        statusBadge.style.color = '#d97706';
      } else if (status === 'selesai') {
        statusBadge.style.background = '#d1fae5';
        statusBadge.style.color = '#059669';
      } else {
        statusBadge.style.background = '#eff6ff';
        statusBadge.style.color = '#1e3a5f';
      }

      // Render Foto (Menggunakan properti dari detail.php)
      const fotoAwal = task.foto || []; 
      const fotoProses = task.foto_proses || (task.foto_proses_url ? [task.foto_proses_url] : []);
      const fotoSelesai = task.foto_selesai || (task.foto_bukti_selesai_url ? [task.foto_bukti_selesai_url] : []);
      
      renderFoto(fotoAwal, fotoProses, fotoSelesai);

      // Render Timeline
      renderTimeline(status, task);

    } catch (err) {
      console.error(err);
      alert(err.message);
      window.history.back();
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const user = JSON.parse(localStorage.getItem('sipkj_user') || '{}');
    if ($('petugasName')) $('petugasName').textContent = user.username || 'Petugas';

    loadDetail();
  });

  window.handleLogout = () => {
    if (confirm('Apakah Anda yakin ingin logout?')) {
      localStorage.removeItem('sipkj_token');
      localStorage.removeItem('sipkj_user');
      localStorage.removeItem('sipkj_role');
      window.location.href = '../auth/login.html';
    }
  };
})();