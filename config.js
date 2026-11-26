
// ========================================
// KONFIGURASI API SIPKJ
// XAMPP + PHP + MYSQL
// ========================================

const API_CONFIG = {
    BASE_URL: `${window.location.origin}/sipkj/backend/api`,

    ENDPOINTS: {
        // AUTH
        LOGIN: '/auth/login.php',
        REGISTER: '/auth/register.php',
        FORGOT_PASSWORD: '/auth/forgot-password.php',
        RESET_PASSWORD: '/auth/reset-password.php',
        SEND_OTP: '/auth/send-otp.php',
        VERIFY_OTP: '/auth/verify-otp.php',

        // PENGADUAN
        CREATE_PENGADUAN: '/pengaduan/create.php',
        LIST_PENGADUAN: '/pengaduan/list.php',
        DETAIL_PENGADUAN: '/pengaduan/detail.php',
        UPDATE_STATUS: '/pengaduan/update-status.php',

        // USER
        GET_PROFILE: '/user/profile.php',
        UPDATE_PROFILE: '/user/update-profile.php',
        CHANGE_PASSWORD: '/user/change-password.php',

        // ADMIN
        ADMIN_STATS: '/admin/dashboard-stats.php',
        ADMIN_USERS: '/admin/user-list.php',
        ADMIN_USER_SAVE: '/admin/user-save.php',
        ADMIN_USER_DELETE: '/admin/user-delete.php',
        ADMIN_VERIFIKASI: '/admin/verifikasi-pengaduan.php',
        ADMIN_LAPORAN: '/admin/laporan-stats.php',
        ADMIN_PENGADUAN: '/admin/pengaduan-list.php',
        ADMIN_PETUGAS: '/admin/petugas-list.php',
        NAIVE_BAYES: '/admin/naive-bayes.php',

        // PETUGAS
        PETUGAS_STATS: '/petugas/dashboard-stats.php',
        PETUGAS_TUGAS: '/petugas/tugas-list.php',
        PETUGAS_DETAIL: '/pengaduan/detail.php',
        PETUGAS_UPDATE_STATUS: '/petugas/update-status.php',
        PETUGAS_RIWAYAT: '/petugas/riwayat-tugas.php',

        // ALIAS UNTUK KOMPATIBILITAS KODE LAMA
        TUGAS_LIST: '/petugas/tugas-list.php'
    }
};

const STORAGE_KEYS = {
    TOKEN: 'sipkj_token',
    USER_DATA: 'sipkj_user',
    USER_ROLE: 'sipkj_role'
};

console.info('SIPKJ API:', API_CONFIG.BASE_URL);

// ========================================
// API OBJECT
// ========================================

const API = {

    getToken() {
        return localStorage.getItem(STORAGE_KEYS.TOKEN);
    },

    setToken(token) {
        localStorage.setItem(STORAGE_KEYS.TOKEN, token);
    },

    clearToken() {
        localStorage.removeItem(STORAGE_KEYS.TOKEN);
        localStorage.removeItem(STORAGE_KEYS.USER_DATA);
        localStorage.removeItem(STORAGE_KEYS.USER_ROLE);
    },

    getUserData() {
        try {
            const data = localStorage.getItem(STORAGE_KEYS.USER_DATA);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error('Data user tidak valid:', error);
            return null;
        }
    },

    setUserData(data) {
        localStorage.setItem(
            STORAGE_KEYS.USER_DATA,
            JSON.stringify(data)
        );
    },

    async request(endpoint, options = {}) {

        const url = API_CONFIG.BASE_URL + endpoint;

        const headers = {
            'Accept': 'application/json',
            ...options.headers
        };

        // Jangan paksa Content-Type JSON untuk FormData.
        if (!(options.body instanceof FormData)) {
            headers['Content-Type'] = 'application/json';
        }

        const token = this.getToken();

        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        try {
            const response = await fetch(url, {
                ...options,
                headers
            });

            const contentType =
                response.headers.get('content-type') || '';

            if (!contentType.includes('application/json')) {
                const text = await response.text();

                console.error('Response server bukan JSON:', text);

                throw new Error(
                    'Server tidak mengembalikan JSON. Periksa PHP dan endpoint.'
                );
            }

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || `HTTP Error ${response.status}`
                );
            }

            return data;

        } catch (error) {

            console.error('API Error:', error);

            if (
                error instanceof TypeError ||
                error.message.includes('Failed to fetch')
            ) {
                throw new Error(
                    'Tidak dapat terhubung ke server. Periksa XAMPP dan URL API.'
                );
            }

            throw error;
        }
    },

    async get(endpoint) {
        return this.request(endpoint, {
            method: 'GET'
        });
    },

    async post(endpoint, data) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    },

    async put(endpoint, data) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    },

    async upload(endpoint, formData) {
        return this.request(endpoint, {
            method: 'POST',
            body: formData
        });
    }
};

// ========================================
// AUTH OBJECT
// ========================================

const Auth = {

    isLoggedIn() {
        return !!API.getToken();
    },

    getUserRole() {
        return localStorage.getItem(STORAGE_KEYS.USER_ROLE);
    },

    setUserRole(role) {
        localStorage.setItem(STORAGE_KEYS.USER_ROLE, role);
    },

    redirectByRole() {

        const role = this.getUserRole();

        const pages = {
            masyarakat: 'dashboard.html',
            admin: '../admin/dashboard.html',
            petugas: '../petugas/dashboard.html'
        };

        window.location.href =
            pages[role] || 'dashboard.html';
    },

    logout() {
        if (confirm('Apakah Anda yakin ingin keluar?')) {
            API.clearToken();
            window.location.href = '../auth/login.html';
        }
    },

    protectPage() {

        if (!this.isLoggedIn()) {
            alert('Silakan login terlebih dahulu.');
            window.location.href = '../auth/login.html';
            return false;
        }

        return true;
    },

    updateUI() {

        const userData = API.getUserData();

        if (!userData) return;

        document.querySelectorAll('.user-name').forEach(el => {
            el.textContent = userData.username || 'User';
        });

        document.querySelectorAll('.user-role').forEach(el => {
            const role = userData.role || 'masyarakat';

            el.textContent =
                role.charAt(0).toUpperCase() + role.slice(1);
        });
    }
};
