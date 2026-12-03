/*
  storage.js
  Tugas: menyimpan dan membaca progres belajar di LocalStorage.
  Dipakai oleh dashboard, kuis, dan halaman Progres.
*/

const NihongoStorage = (function () {
  const KUNCI = "nihongoLab.data";
  const TARGET_MIN = 5;
  const TARGET_MAX = 100;
  const TARGET_LANGKAH = 5;
  const KUASAI_MIN_BENAR = 2;  // materi dianggap "dikuasai" setelah dijawab benar minimal 2 kali
  const RIWAYAT_HARI = 90;     // riwayat harian yang disimpan (hari)

  // ----- Fungsi bantu untuk tanggal (memakai waktu lokal HP) -----
  function formatTanggal(d) {
    const tahun = d.getFullYear();
    const bulan = String(d.getMonth() + 1).padStart(2, "0");
    const hari = String(d.getDate()).padStart(2, "0");
    return tahun + "-" + bulan + "-" + hari;
  }

  // n = 0 hari ini, 1 kemarin, dst.
  function tanggalMundur(n) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return formatTanggal(d);
  }

  function tanggalHariIni() {
    return tanggalMundur(0);
  }

  function tanggalKemarin() {
    return tanggalMundur(1);
  }

  // ----- Data awal untuk pengguna baru -----
  function dataAwal() {
    return {
      targetHarian: 10,
      streak: 0,
      streakTerpanjang: 0,
      tanggalTerakhir: null,
      hariIni: { tanggal: tanggalHariIni(), jumlah: 0 },
      totalBenar: 0,
      totalSalah: 0,
      materiSelesai: [],   // daftar kunci materi yang sudah dikuasai
      materi: {},          // per materi: { b: jumlah benar, s: jumlah salah }
      riwayat: {}          // per tanggal: { jumlah, benar, salah }
    };
  }

  function adalahObjek(x) {
    return typeof x === "object" && x !== null && !Array.isArray(x);
  }

  // ----- Membaca dan menyimpan -----
  function bacaMentah() {
    try {
      const teks = localStorage.getItem(KUNCI);
      if (!teks) return dataAwal();
      const data = Object.assign(dataAwal(), JSON.parse(teks));
      if (!adalahObjek(data.hariIni)) {
        data.hariIni = { tanggal: tanggalHariIni(), jumlah: 0 };
      }
      if (!adalahObjek(data.materi)) data.materi = {};
      if (!adalahObjek(data.riwayat)) data.riwayat = {};
      if (!Array.isArray(data.materiSelesai)) data.materiSelesai = [];
      return data;
    } catch (e) {
      return dataAwal();
    }
  }

  function simpan(data) {
    try {
      localStorage.setItem(KUNCI, JSON.stringify(data));
    } catch (e) {
      console.error("Gagal menyimpan progres:", e);
    }
  }

  // Mengambil data; jika sudah ganti hari, hitungan "hari ini" mulai dari 0
  function ambilData() {
    const data = bacaMentah();
    if (data.hariIni.tanggal !== tanggalHariIni()) {
      data.hariIni = { tanggal: tanggalHariIni(), jumlah: 0 };
    }
    return data;
  }

  // Streak hanya dihitung aktif jika terakhir belajar hari ini atau kemarin
  function ambilStreakAktif(data) {
    if (data.tanggalTerakhir === tanggalHariIni() ||
        data.tanggalTerakhir === tanggalKemarin()) {
      return data.streak;
    }
    return 0;
  }

  function ambilStreakTerpanjang(data) {
    return Math.max(data.streakTerpanjang || 0, data.streak || 0);
  }

  // Satu materi dikuasai bila benar >= 2 kali dan lebih banyak benar daripada salah
  function dikuasai(rec) {
    return !!rec && rec.b >= KUASAI_MIN_BENAR && rec.b > rec.s;
  }

  // Membuang riwayat yang lebih lama dari RIWAYAT_HARI
  function pangkasRiwayat(data) {
    const batas = tanggalMundur(RIWAYAT_HARI);
    Object.keys(data.riwayat).forEach(function (t) {
      if (t < batas) delete data.riwayat[t];
    });
  }

  // Mencatat satu jawaban.
  // benar = true / false; kunci (opsional) = penanda materi, mis. "v:n5-001"
  function catatJawaban(benar, kunci) {
    const data = ambilData();
    const hariIni = tanggalHariIni();

    if (benar) {
      data.totalBenar += 1;
    } else {
      data.totalSalah += 1;
    }

    data.hariIni.jumlah += 1;

    // Riwayat harian
    const r = data.riwayat[hariIni] || (data.riwayat[hariIni] = { jumlah: 0, benar: 0, salah: 0 });
    r.jumlah += 1;
    if (benar) { r.benar += 1; } else { r.salah += 1; }
    pangkasRiwayat(data);

    // Per materi (hanya jika kuis memberi kunci)
    if (kunci) {
      const rec = data.materi[kunci] || (data.materi[kunci] = { b: 0, s: 0 });
      if (benar) { rec.b += 1; } else { rec.s += 1; }

      const posisi = data.materiSelesai.indexOf(kunci);
      if (dikuasai(rec)) {
        if (posisi < 0) data.materiSelesai.push(kunci);
      } else if (posisi >= 0) {
        data.materiSelesai.splice(posisi, 1);
      }
    }

    // Streak (simpan dulu rekor lama sebelum streak bisa tereset)
    if (data.streak > data.streakTerpanjang) {
      data.streakTerpanjang = data.streak;
    }
    if (data.tanggalTerakhir !== hariIni) {
      if (data.tanggalTerakhir === tanggalKemarin()) {
        data.streak += 1;
      } else {
        data.streak = 1;
      }
      data.tanggalTerakhir = hariIni;
    }
    if (data.streak > data.streakTerpanjang) {
      data.streakTerpanjang = data.streak;
    }

    simpan(data);
    return data;
  }

  // Riwayat N hari terakhir (urut dari yang terlama ke hari ini), hari kosong tetap ada
  function ambilRiwayat(jumlahHari) {
    const data = ambilData();
    const hasil = [];
    for (let i = jumlahHari - 1; i >= 0; i--) {
      const t = tanggalMundur(i);
      const r = data.riwayat[t] || { jumlah: 0, benar: 0, salah: 0 };
      hasil.push({ tanggal: t, jumlah: r.jumlah, benar: r.benar, salah: r.salah });
    }
    return hasil;
  }

  function ambilMateri() {
    return ambilData().materi;
  }

  // Mengubah target harian (selisih = +5 atau -5)
  function aturTarget(selisih) {
    const data = ambilData();
    let baru = data.targetHarian + selisih;
    if (baru < TARGET_MIN) baru = TARGET_MIN;
    if (baru > TARGET_MAX) baru = TARGET_MAX;
    data.targetHarian = baru;
    simpan(data);
    return data;
  }

  // Menghapus semua progres
  function reset() {
    try {
      localStorage.removeItem(KUNCI);
    } catch (e) {
      console.error("Gagal reset:", e);
    }
  }

  return {
    TARGET_MIN: TARGET_MIN,
    TARGET_MAX: TARGET_MAX,
    TARGET_LANGKAH: TARGET_LANGKAH,
    KUASAI_MIN_BENAR: KUASAI_MIN_BENAR,
    ambilData: ambilData,
    ambilStreakAktif: ambilStreakAktif,
    ambilStreakTerpanjang: ambilStreakTerpanjang,
    dikuasai: dikuasai,
    catatJawaban: catatJawaban,
    ambilRiwayat: ambilRiwayat,
    ambilMateri: ambilMateri,
    aturTarget: aturTarget,
    reset: reset
  };
})();