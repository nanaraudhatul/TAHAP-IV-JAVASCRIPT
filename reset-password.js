// Reset kata sandi SIPKJ menggunakan OTP dari email asli.
let userEmail = '';
let currentOTP = '';
let timerInterval = null;
let timeLeft = 120; // OTP berlaku 2 menit

async function sendOTP() {
    const email = document.getElementById('resetEmail').value.trim();
    const btnSendCode = document.getElementById('btnSendCode');
    const otpSection = document.getElementById('otpSection');
    const codeSentHint = document.getElementById('codeSentHint');

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showMessage('Masukkan alamat email yang valid.', 'error');
        return;
    }

    userEmail = email;
    btnSendCode.disabled = true;
    btnSendCode.textContent = 'Mengirim...';

    try {
        const response = await fetch(API_CONFIG.BASE_URL + API_CONFIG.ENDPOINTS.SEND_OTP, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email })
        });
        const result = await response.json();

        if (!response.ok || !result.success) {
            showMessage(result.message || 'Gagal mengirim OTP.', 'error');
            return;
        }

        if (otpSection) otpSection.style.display = 'block';
        if (codeSentHint) {
            codeSentHint.style.display = 'flex';
            codeSentHint.textContent = 'Jika email terdaftar, kode OTP dikirim. Periksa Inbox dan Spam.';
        }
        document.querySelectorAll('.otp-box').forEach(box => box.value = '');
        currentOTP = '';
        const firstOtp = document.querySelector('.otp-box');
        if (firstOtp) firstOtp.focus();
        startTimer();
        showMessage(result.message, 'success');
    } catch (error) {
        console.error('Send OTP error:', error);
        showMessage('Tidak dapat terhubung ke server SIPKJ.', 'error');
    } finally {
        btnSendCode.disabled = false;
        btnSendCode.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="22" y1="2" x2="11" y2="13"/>
                <polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
            Kirim Kode`;
    }
}

const otpBoxes = document.querySelectorAll('.otp-box');
otpBoxes.forEach((box, index) => {
    box.addEventListener('input', event => {
        const digits = event.target.value.replace(/\D/g, '').slice(-1);
        event.target.value = digits;
        if (digits && index < otpBoxes.length - 1) otpBoxes[index + 1].focus();
        currentOTP = Array.from(otpBoxes).map(item => item.value).join('');
    });
    box.addEventListener('keydown', event => {
        if (event.key === 'Backspace' && !event.target.value && index > 0) otpBoxes[index - 1].focus();
        if (event.key === 'ArrowLeft' && index > 0) otpBoxes[index - 1].focus();
        if (event.key === 'ArrowRight' && index < otpBoxes.length - 1) otpBoxes[index + 1].focus();
    });
    box.addEventListener('paste', event => {
        event.preventDefault();
        const digits = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
        digits.split('').forEach((digit, i) => { if (otpBoxes[i]) otpBoxes[i].value = digit; });
        currentOTP = digits;
        const focusIndex = Math.min(digits.length, otpBoxes.length - 1);
        if (otpBoxes[focusIndex]) otpBoxes[focusIndex].focus();
    });
});

function startTimer() {
    timeLeft = 120;
    const timerEl = document.getElementById('otpTimer');
    const resendLink = document.getElementById('resendLink');
    if (timerEl) timerEl.style.display = 'flex';
    if (resendLink) resendLink.style.display = 'none';
    if (timerInterval) clearInterval(timerInterval);
    updateTimerDisplay();
    timerInterval = setInterval(() => {
        timeLeft--;
        updateTimerDisplay();
        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            if (timerEl) timerEl.style.display = 'none';
            if (resendLink) resendLink.style.display = 'flex';
        }
    }, 1000);
}

function updateTimerDisplay() {
    const timerText = document.getElementById('timerText');
    if (timerText) {
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        timerText.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }
}
function resendOTP() {
    if (timerInterval) clearInterval(timerInterval);
    sendOTP();
}

async function verifyOTP() {
    const btn = document.getElementById('btnVerifyReset');
    currentOTP = Array.from(document.querySelectorAll('.otp-box')).map(box => box.value).join('');
    if (!userEmail || currentOTP.length !== 6) {
        showMessage('Masukkan email dan kode OTP 6 digit.', 'error');
        return;
    }

    btn.disabled = true;
    btn.textContent = 'Memverifikasi...';
    try {
        const response = await fetch(API_CONFIG.BASE_URL + API_CONFIG.ENDPOINTS.VERIFY_OTP, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: userEmail, otp: currentOTP })
        });
        const result = await response.json();
        if (!response.ok || !result.success) {
            showMessage(result.message || 'OTP tidak valid.', 'error');
            document.querySelectorAll('.otp-box').forEach(box => box.value = '');
            currentOTP = '';
            if (otpBoxes[0]) otpBoxes[0].focus();
            return;
        }
        window.location.href = `set-new-password.html?email=${encodeURIComponent(userEmail)}&token=${encodeURIComponent(result.reset_token)}`;
    } catch (error) {
        console.error('Verify OTP error:', error);
        showMessage('Tidak dapat terhubung ke server SIPKJ.', 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                <path d="M9 12l2 2 4-4"/>
            </svg>
            VERIFIKASI & ATUR ULANG KATA SANDI`;
    }
}

function showMessage(message, type) {
    const box = document.getElementById('messageBox');
    if (!box) return;
    box.textContent = message;
    box.className = 'message-box show ' + type;
    box.style.display = 'flex';
    setTimeout(() => {
        box.classList.remove('show');
        box.style.display = 'none';
    }, 6000);
}

document.addEventListener('DOMContentLoaded', () => {
    console.info('SIPKJ reset password email OTP siap digunakan.');
});
