BALINOMICS — WEBSITE SIG BALI 2025

CARA MENJALANKAN DAN HOSTING
1. Unggah seluruh isi folder BALINOMICS ke document root hosting statis.
2. Pertahankan struktur relatif folder maps, css, js, dan assets.
3. Buka index.html melalui URL hosting. Untuk pengujian lokal, gunakan server HTTP
   (contoh: python -m http.server 8000) dan buka http://localhost:8000.
4. Jangan membuka melalui file:// karena peta ekspor memuat file JavaScript lokal.

ISI
- index.html: halaman utama, menu peta cepat, tabel, grafik, referensi, dan tombol cetak.
- assets/logo-balinomics.svg: logo vektor transparan yang disesuaikan dari aset logo web.
- css/style.css dan css/enhancements.css: gaya dasar, responsivitas, tampilan tambahan, dan tata letak media cetak.
- js/main.js: navigasi aktif, pergantian peta, mode gelap, pengisian tabel/grafik dari dataset, dan fungsi cetak.
- maps/*/css/qgis2web.css: penegasan label wilayah di atas layer polygon peta.
- js/data.js: rekap data kabupaten/kota yang digunakan bersama oleh tabel dan grafik.
- maps/peta1, maps/peta2, maps/peta3: hasil ekspor QGIS dengan popup dan basemap Esri World Street Map.
- Tombol "Fit to Bali" mengatur ulang peta aktif berdasarkan batas layer poligon Bali pada ekspor QGIS terkait.
- Setiap ekspor peta menyediakan fungsi fitBaliView() khusus berdasarkan nama layer wilayahnya sendiri.
- Bootstrap 5 digunakan untuk komponen tombol/kartu dan utility UI; CSS kustom tetap mengatur tema Balinomics.
- Popup peta menormalkan nama wilayah agar variasi penulisan seperti "Karang Asem" dan "Karangasem" tetap menemukan data yang benar.
- Navigasi cepat peta tersedia sebagai panel mengambang yang mengikuti scroll dan menyesuaikan posisi pada layar kecil.

CATATAN DATA
- Nilai pada popup wilayah, tabel, dan grafik diambil dari rekap dataset proyek, bukan dari beberapa kolom atribut ekspor QGIS yang teridentifikasi tidak sejajar.
- Jumlah restoran Tabanan pada CSV tercatat 0, sedangkan Excel sumber yang sebelumnya diperiksa menunjukkan tanda '-'. Website menampilkan "Belum tersedia" sampai nilai ini dikonfirmasi; angka 0 pada CSV rekap tidak diasumsikan sebagai nol faktual.
- Bagian Analisis menampilkan tiga scatter plot berkuadran: restoran/rumah makan vs PDRB per kapita, PDRB per kapita vs kemiskinan, dan restoran/rumah makan vs kemiskinan.
- Garis pembagi setiap grafik memakai median dari observasi lengkap pada pasangan variabel tersebut; ringkasan otomatis memuat kelompok kuadran, jumlah wilayah, dan korelasi Spearman.
- Grafik yang melibatkan restoran memakai 8 wilayah karena nilai restoran Tabanan belum tersedia; grafik PDRB-kemiskinan memakai 9 wilayah. Nilai Tabanan tetap null/NA, tidak diubah menjadi nol.
- Korelasi Spearman dihitung dari peringkat data dengan peringkat rata-rata untuk nilai seri. Nilai signifikansi/p-value tidak ditampilkan karena belum diuji.
- Bagian Referensi memuat 20 entri bibliografi yang diberikan, dengan DOI/URL tertaut dan nomor sitasi
  pada sumber yang disebut di latar belakang.
- Data tabel dan grafik bersumber dari js/data.js. Sumber resmi yang dirujuk adalah BPS Provinsi Bali (https://bali.bps.go.id); judul publikasi/tabel rinci perlu dicocokkan dengan dokumen sumber sebelum publikasi.
- Nilai restoran Tabanan yang kosong ditampilkan sebagai "Belum tersedia", tidak diganti dengan angka perkiraan.
- Koefisien Spearman dihitung dari peringkat data lintas wilayah. Grafik ini bukan pertumbuhan antar-tahun dan tidak menunjukkan hubungan sebab-akibat.
- Label nama wilayah pada peta diberi latar kontras dan bayangan agar terbaca di atas polygon.
- Basemap Esri memerlukan koneksi internet; atribusi sumber ditampilkan di kontrol peta.
