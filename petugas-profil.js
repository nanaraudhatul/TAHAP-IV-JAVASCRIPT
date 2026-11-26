// PROFIL PETUGAS - SELALU MENGIKUTI AKUN YANG SEDANG LOGIN
document.addEventListener('DOMContentLoaded', () => {
    if (!localStorage.getItem('sipkj_token') || localStorage.getItem('sipkj_role') !== 'petugas') {
        window.location.href='../auth/login.html'; return;
    }
    loadProfilePetugas();
    const form=document.getElementById('editProfileForm');
    form?.addEventListener('submit', saveProfilePetugas);
});
function profileEscape(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));}
function setText(id,value){const e=document.getElementById(id);if(e)e.textContent=value??'-';}
function setAvatar(url, username) {
    const initials=String(username||'P').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
    setText('profileInitials',initials); setText('editInitials',initials);
    ['profileAvatar','editAvatar'].forEach(id=>{
        const el=document.getElementById(id); if(!el)return;
        let img=el.querySelector('img.profile-photo');
        if(url){
            if(!img){img=document.createElement('img');img.className='profile-photo';img.alt='Foto profil petugas';img.style.cssText='width:100%;height:100%;object-fit:cover;border-radius:50%';el.prepend(img);}
            img.src=url;
        } else if(img) img.remove();
    });
}
async function loadProfilePetugas(){
    try{
        const r=await API.get(API_CONFIG.ENDPOINTS.GET_PROFILE);
        if(!r.success)throw new Error(r.message||'Gagal memuat profil');
        applyProfilePetugas(r.data);
    }catch(e){console.error(e);alert('Profil petugas gagal dimuat: '+e.message);}
}
function applyProfilePetugas(u){
    API.setUserData(u);
    setText('topbarUserName',u.username);setText('profileName',u.username);
    setText('profileUsername',u.email);setText('profileRole','Petugas Lapangan');
    setText('profileEmail',u.email);setText('profilePhone',u.telepon||'Belum diisi');
    setText('editDisplayName',u.username);setText('editDisplayUsername',u.email);
    setText('editRoleBadge','Petugas Lapangan');
    setText('profileKecamatan',u.kecamatan||'Belum ditentukan');
    const username=document.getElementById('editUsername');if(username)username.value=u.username||'';
    const email=document.getElementById('editEmail');if(email)email.value=u.email||'';
    const phone=document.getElementById('editTelepon');if(phone)phone.value=u.telepon||'';
    setAvatar(u.avatar_url,u.username);
}
async function saveProfilePetugas(e){
    e.preventDefault();
    const btn=document.getElementById('saveProfileBtn');
    const payload={
        username:document.getElementById('editUsername')?.value.trim()||'',
        email:document.getElementById('editEmail')?.value.trim()||'',
        telepon:document.getElementById('editTelepon')?.value.trim()||''
    };
    if(btn){btn.disabled=true;btn.textContent='Menyimpan...';}
    try{
        const r=await API.post(API_CONFIG.ENDPOINTS.UPDATE_PROFILE,payload);
        if(!r.success)throw new Error(r.message||'Profil gagal diperbarui');
        applyProfilePetugas(r.data);
        const view=document.getElementById('viewProfile'),edit=document.getElementById('editProfile');
        if(view)view.style.display='block';if(edit)edit.style.display='none';
        alert('Profil berhasil diperbarui.');
    }catch(err){alert(err.message);}
    finally{if(btn){btn.disabled=false;btn.textContent='Simpan Perubahan';}}
}

window.handleLogout = function () {
    if (confirm('Apakah Anda yakin ingin logout?')) {
        localStorage.removeItem('sipkj_token');
        localStorage.removeItem('sipkj_user');
        localStorage.removeItem('sipkj_role');
        window.location.href = '../auth/login.html';
    }
};
