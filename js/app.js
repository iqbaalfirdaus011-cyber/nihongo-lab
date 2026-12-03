function tampilkanSapaan() {
  const jam = new Date().getHours();
  let sapaan = "Selamat malam";

  if (jam >= 4 && jam < 11) {
    sapaan = "Selamat pagi Apinaa🌷🥰 ";
  } else if (jam >= 11 && jam < 15) {
    sapaan = "Selamat siang Apinaa😙✨";
  } else if (jam >= 15 && jam < 18) {
    sapaan = "Selamat sore Apinaa🫶🏻💗";
  } else if (jam >= 18 && jam < 4) {
    sapaan = "Selamat malam Apinaa🤗🌙";
  }

  document.getElementById("sapaan").textContent =
    sapaan + "! Ayo belajar bahasa Jepang.";
}

// Menampilkan semua angka progres di dashboard
function tampilkanDashboard() {
  const data = NihongoStorage.ambilData();
  const jumlah = data.hariIni.jumlah;
  const target = data.targetHarian;

  // Lingkaran progres
  let persen = Math.round((jumlah / target) * 100);
  if (persen > 100) persen = 100;
  document.getElementById("cincin").style.setProperty("--persen", persen);

  document.getElementById("angka-hari-ini").textContent = jumlah;
  document.getElementById("angka-target").textContent = target;
  document.getElementById("label-target").textContent = target;

  // Teks penyemangat
  let teks = "Ayo mulai belajar hari ini!";
  if (jumlah >= target) {
    teks = "Target tercapai! Kerja bagus Apinaa🤗🥰.";
  } else if (jumlah > 0) {
    teks = "Ayoo Sedikit lagi Apin🤩, " + (target - jumlah) + " latihan lagi yaaa Apin🫶🏻😙.";
  }
  document.getElementById("teks-target").textContent = teks;

  // Statistik
  document.getElementById("stat-streak").textContent =
    NihongoStorage.ambilStreakAktif(data);
  document.getElementById("stat-materi").textContent = data.materiSelesai.length;

  const totalJawaban = data.totalBenar + data.totalSalah;
  let akurasi = "–";
  if (totalJawaban > 0) {
    akurasi = Math.round((data.totalBenar / totalJawaban) * 100) + "%";
  }
  document.getElementById("stat-akurasi").textContent = akurasi;

  // Tombol target dinonaktifkan jika sudah di batas
  document.getElementById("btn-kurang").disabled =
    target <= NihongoStorage.TARGET_MIN;
  document.getElementById("btn-tambah").disabled =
    target >= NihongoStorage.TARGET_MAX;
}

// Menghubungkan tombol dengan aksinya
function pasangTombol() {
  document.getElementById("btn-kurang").addEventListener("click", function () {
    NihongoStorage.aturTarget(-NihongoStorage.TARGET_LANGKAH);
    tampilkanDashboard();
  });

  document.getElementById("btn-tambah").addEventListener("click", function () {
    NihongoStorage.aturTarget(NihongoStorage.TARGET_LANGKAH);
    tampilkanDashboard();
  });
}

// Menjalankan semuanya saat halaman dibuka
tampilkanSapaan();
tampilkanDashboard();
pasangTombol();