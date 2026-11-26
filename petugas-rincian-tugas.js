// Detail tugas petugas menggunakan data dari API detail-tugas.php.
document.addEventListener('DOMContentLoaded', () => {
  const id = new URLSearchParams(location.search).get('id');
  if (!id) { location.href = 'tugas-saya.html'; return; }
  // Halaman detail-pengaduan menjadi tampilan detail; datanya dimuat oleh API.
});
