
// ========================================
// BUAT PENGADUAN - JAVASCRIPT SIPKJ
// ========================================

// ========================================
// 1. PROTEKSI HALAMAN
// ========================================

if (typeof Auth !== 'undefined' && Auth.protectPage) {
    Auth.protectPage();
}

// ========================================
// 2. SIDEBAR TOGGLE
// ========================================

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const mainContent = document.getElementById('mainContent');
    const overlay = document.getElementById('sidebarOverlay');

    if (!sidebar) return;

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

// Tutup sidebar ketika klik di luar
document.addEventListener('click', function(e) {
    const sidebar = document.getElementById('sidebar');
    const menuToggle = document.querySelector('.menu-toggle');
    const overlay = document.getElementById('sidebarOverlay');

    const isMobile = window.innerWidth <= 768;

    if (
        isMobile &&
        sidebar &&
        sidebar.classList.contains('open')
    ) {
        const clickedOutside =
            !sidebar.contains(e.target) &&
            (!menuToggle || !menuToggle.contains(e.target));

        if (clickedOutside) {
            sidebar.classList.remove('open');

            if (overlay) {
                overlay.classList.remove('show');
            }
        }
    }
});

// ========================================
// 3. LOGOUT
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
// 4. CHARACTER COUNTER
// ========================================

function updateCharCount(textarea) {
    const counter = document.getElementById('charCount');

    if (counter && textarea) {
        counter.textContent = textarea.value.length;
    }
}

// ========================================
// 5. UPLOAD FOTO
// ========================================

const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');

let selectedFile = null;

if (uploadArea && fileInput) {

    uploadArea.addEventListener('click', (e) => {

        // Hindari klik berulang dari input file
        if (e.target === fileInput) return;

        if (e.target.closest('.remove-file')) return;

        fileInput.click();
    });

    // Drag over
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });

    // Drag leave
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('dragover');
    });

    // Drop file
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();

        uploadArea.classList.remove('dragover');

        if (e.dataTransfer.files.length > 0) {
            handleFileSelect(e.dataTransfer.files[0]);
        }
    });

    // Pilih file
    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFileSelect(e.target.files[0]);
        }
    });
}

// ========================================
// 6. VALIDASI DAN PREVIEW FOTO
// ========================================

function handleFileSelect(file) {

    const allowedTypes = [
        'image/jpeg',
        'image/png'
    ];

    const maxSize = 5 * 1024 * 1024;

    if (!allowedTypes.includes(file.type)) {
        alert('Format foto harus JPG, JPEG, atau PNG.');

        if (fileInput) fileInput.value = '';

        return;
    }

    if (file.size > maxSize) {
        alert('Ukuran foto maksimal 5 MB.');

        if (fileInput) fileInput.value = '';

        return;
    }

    selectedFile = file;

    const reader = new FileReader();

    reader.onload = (e) => {

        const container = document.getElementById('uploadedFiles');
        const status = document.getElementById('fileStatus');

        if (container) {
            container.innerHTML = `
                <div class="file-preview">
                    <img
                        src="${e.target.result}"
                        alt="Preview Foto Pengaduan"
                    >

                    <div class="file-size">
                        ${(file.size / 1024 / 1024).toFixed(2)} MB
                    </div>

                    <button
                        type="button"
                        class="remove-file"
                        onclick="removeFile()"
                    >
                        ✕
                    </button>
                </div>
            `;
        }

        if (status) {
            status.textContent = `✅ ${file.name} siap diunggah`;
            status.style.color = '#059669';
        }
    };

    reader.readAsDataURL(file);
}

// ========================================
// 7. HAPUS FOTO
// ========================================

function removeFile() {

    selectedFile = null;

    if (fileInput) {
        fileInput.value = '';
    }

    const container = document.getElementById('uploadedFiles');
    const status = document.getElementById('fileStatus');

    if (container) {
        container.innerHTML = '';
    }

    if (status) {
        status.textContent = '';
        status.style.color = '';
    }
}

// ========================================
// 8. PENGUNCI PENGIRIMAN
// ========================================

let isSubmitting = false;

// ========================================
// 9. HANDLE SUBMIT PENGADUAN
// ========================================

const pengaduanForm = document.getElementById('pengaduanForm');

if (
    pengaduanForm &&
    pengaduanForm.dataset.submitHandlerAttached !== 'true'
) {

    // Mencegah event submit dipasang dua kali
    pengaduanForm.dataset.submitHandlerAttached = 'true';

    pengaduanForm.addEventListener('submit', async (e) => {

        e.preventDefault();

        // Cegah request ganda
        if (isSubmitting) {
            console.warn('Pengiriman sedang berlangsung.');
            return;
        }

        // Validasi foto
        if (!selectedFile) {
            alert('⚠️ Wajib mengunggah minimal 1 foto bukti kerusakan!');
            return;
        }

        const btn = document.getElementById('submitBtn');

        if (!btn) {
            alert('Tombol pengiriman tidak ditemukan.');
            return;
        }

        // Aktifkan pengunci sebelum menjalankan proses
        isSubmitting = true;

        const originalHTML = btn.innerHTML;

        btn.disabled = true;
        btn.textContent = 'Mengirim...';

        // Mencegah pengiriman ulang melalui keyboard
        pengaduanForm.setAttribute('aria-busy', 'true');

        // ========================================
        // 10. SIAPKAN FORMDATA
        // ========================================

        const formData = new FormData();

        formData.append(
            'judul',
            document.getElementById('judul').value.trim()
        );

        formData.append(
            'kategori',
            document.getElementById('kategori').value
        );

        formData.append(
            'deskripsi',
            document.getElementById('deskripsi').value.trim()
        );

        formData.append(
            'lokasi',
            document.getElementById('lokasi').value.trim()
        );

        formData.append(
            'maps_link',
            document.getElementById('maps_link').value.trim()
        );

        formData.append('foto', selectedFile);

        console.log('📤 Memulai pengiriman pengaduan...');

        try {

            // ========================================
            // 11. VALIDASI TOKEN
            // ========================================

            const token = localStorage.getItem('sipkj_token');

            if (!token) {
                throw new Error(
                    'Token tidak ditemukan. Silakan login ulang.'
                );
            }

            // ========================================
            // 12. KIRIM KE BACKEND
            // ========================================

            const response = await fetch(
                API_CONFIG.BASE_URL +
                API_CONFIG.ENDPOINTS.CREATE_PENGADUAN,
                {
                    method: 'POST',

                    headers: {
                        'Authorization': 'Bearer ' + token
                    },

                    body: formData
                }
            );

            console.log('HTTP Status:', response.status);

            // ========================================
            // 13. VALIDASI RESPONSE
            // ========================================

            const contentType = response.headers.get('content-type');

            if (
                !contentType ||
                !contentType.includes('application/json')
            ) {
                const text = await response.text();

                console.error('Response bukan JSON:', text);

                throw new Error(
                    'Server tidak memberikan response JSON. Periksa backend PHP.'
                );
            }

            const result = await response.json();

            console.log('Response API:', result);

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || 'Gagal mengirim pengaduan.'
                );
            }

            // ========================================
            // 14. BERHASIL ATAU DUPLIKAT
            // ========================================

            if (result.duplicate) {

                alert(
                    'ℹ️ ' +
                    result.message +
                    '\nID Pengaduan: ' + result.data.id
                );

            } else {

                alert(
                    '✅ Pengaduan berhasil diajukan!' +
                    '\nID Pengaduan: ' + result.data.id +
                    '\nStatus: Diajukan'
                );

            }

            // ========================================
            // 15. PINDAH KE PENGADUAN SAYA
            // ========================================

            window.location.href = 'pengaduan-saya.html';

        } catch (error) {

            console.error('❌ Error pengaduan:', error);

            alert('❌ ' + error.message);

        } finally {

            // ========================================
            // 16. KEMBALIKAN TOMBOL
            // ========================================

            isSubmitting = false;

            pengaduanForm.removeAttribute('aria-busy');

            if (btn) {
                btn.disabled = false;
                btn.innerHTML = originalHTML;
            }
        }

    });
}

// ========================================
// 17. UPDATE INFORMASI USER
// ========================================

document.addEventListener('DOMContentLoaded', () => {

    console.log('📝 Halaman Buat Pengaduan siap.');

    const userData = localStorage.getItem('sipkj_user');

    if (userData) {

        try {

            const user = JSON.parse(userData);

            const nameEl = document.getElementById('userName');

            if (nameEl) {
                nameEl.textContent = user.username || 'User';
            }

        } catch (error) {

            console.error('Error membaca data user:', error);

        }
    }

});

// ========================================
// 18. TRANSISI HALAMAN
// ========================================

function smoothContentTransition(targetUrl) {

    const mainContent =
        document.getElementById('mainContent') ||
        document.querySelector('.main-content');

    if (mainContent) {

        mainContent.classList.add('page-transition-out');

        setTimeout(() => {
            window.location.href = targetUrl;
        }, 300);

    } else {

        window.location.href = targetUrl;

    }
}

// ========================================
// 19. ANIMASI NAVIGASI
// ========================================

document.addEventListener('click', function(e) {

    const link = e.target.closest('a');

    if (!link || !link.href) return;

    const href = link.getAttribute('href') || '';

    const isInternal =
        link.href.startsWith(window.location.origin);

    const isHash =
        href.startsWith('#') || href === '';

    const isJavascript =
        href.startsWith('javascript:');

    const isNewTab =
        link.getAttribute('target') === '_blank';

    const isDownload =
        link.hasAttribute('download');

    const isNoTransition =
        link.classList.contains('no-transition');

    if (
        isInternal &&
        !isHash &&
        !isJavascript &&
        !isNewTab &&
        !isDownload &&
        !isNoTransition
    ) {

        e.preventDefault();

        smoothContentTransition(link.href);

    }

});

// ========================================
// 20. SMOOTH SCROLL
// ========================================

document.querySelectorAll('a[href^="#"]').forEach(anchor => {

    anchor.addEventListener('click', function(e) {

        const href = this.getAttribute('href');

        if (href && href.length > 1) {

            e.preventDefault();

            const target = document.querySelector(href);

            if (target) {

                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });

            }
        }

    });

});

// ========================================
// 21. ANIMASI CONTENT
// ========================================

document.addEventListener('DOMContentLoaded', () => {

    const mainContent = document.querySelector('.main-content');

    if (mainContent) {

        mainContent.style.animation =
            'contentFadeIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards';

    }

});
