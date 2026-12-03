/* ===== Progres Belajar (Tahap 12) =====
   Menampilkan target, streak, jawaban benar/salah, grafik 7 hari,
   materi dikuasai, materi yang perlu diulang, dan riwayat belajar.
   Angka diambil dari NihongoStorage (storage.js).
*/
(function () {
  "use strict";

  var DATA = "../data/";
  var SUMBER_KANJI = ["kanji-n5.json"];      // level lain ditambah di sini nanti
  var SUMBER_GRAMMAR = ["grammar-n5.json"];  // level lain ditambah di sini nanti

  var NAMA_HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  var NAMA_BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  var TINGGI_BATANG = 110;   // px, tinggi batang tertinggi
  var MAKS_ULANG = 8;        // jumlah materi di daftar "Perlu diulang"
  var MAKS_RIWAYAT = 14;     // jumlah hari di daftar riwayat

  // Awalan kunci materi -> nama kelompok (sama dengan yang dicatat kuis)
  var KELOMPOK = [
    { id: "h", nama: "Hiragana" },
    { id: "t", nama: "Katakana" },
    { id: "v", nama: "Kosakata" },
    { id: "k", nama: "Kanji" },
    { id: "g", nama: "Grammar" }
  ];

  function $(id) { return document.getElementById(id); }

  function esc(t) {
    return String(t == null ? "" : t)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function tanggalDariTeks(teks) {
    var p = teks.split("-");
    return new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
  }

  function ambilJson(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) { throw new Error(url + " tidak ditemukan (" + r.status + ")"); }
      return r.json();
    });
  }

  /* ---------- Ringkasan: target, streak, jawaban ---------- */
  function tampilRingkasan() {
    var data = NihongoStorage.ambilData();
    var jumlah = data.hariIni.jumlah;
    var target = data.targetHarian;

    var persen = Math.min(100, Math.round((jumlah / target) * 100));
    $("pCincin").style.setProperty("--persen", persen);
    $("pHariIni").textContent = jumlah;
    $("pTarget").textContent = target;
    $("pLabelTarget").textContent = target;

    var teks = "Ayo mulai belajar hari ini!";
    if (jumlah >= target) {
      teks = "Target tercapai! Kerja bagus.";
    } else if (jumlah > 0) {
      teks = "Sedikit lagi, " + (target - jumlah) + " latihan lagi.";
    }
    $("pTeksTarget").textContent = teks;

    $("pKurang").disabled = target <= NihongoStorage.TARGET_MIN;
    $("pTambah").disabled = target >= NihongoStorage.TARGET_MAX;

    var total = data.totalBenar + data.totalSalah;
    $("pStreak").textContent = NihongoStorage.ambilStreakAktif(data);
    $("pTerpanjang").textContent = NihongoStorage.ambilStreakTerpanjang(data);
    $("pAkurasi").textContent = total > 0 ? Math.round((data.totalBenar / total) * 100) + "%" : "–";
    $("pTotal").textContent = total;
    $("pBenar").textContent = data.totalBenar;
    $("pSalah").textContent = data.totalSalah;
  }

  /* ---------- Grafik 7 hari ---------- */
  function tampilGrafik() {
    var hari = NihongoStorage.ambilRiwayat(7);
    var maks = 1;
    hari.forEach(function (h) { if (h.jumlah > maks) { maks = h.jumlah; } });

    var html = "";
    hari.forEach(function (h, i) {
      var tinggi = h.jumlah ? Math.max(6, Math.round((h.jumlah / maks) * TINGGI_BATANG)) : 3;
      var nama = NAMA_HARI[tanggalDariTeks(h.tanggal).getDay()];
      html += '<div class="p-kolom">' +
        '<div class="p-nilai">' + (h.jumlah ? h.jumlah : "") + "</div>" +
        '<div class="p-batang' + (h.jumlah ? "" : " kosong") + '" style="height:' + tinggi + 'px">' +
          (h.jumlah
            ? '<div class="p-salah" style="flex:' + h.salah + '"></div><div class="p-benar" style="flex:' + h.benar + '"></div>'
            : "") +
        "</div>" +
        '<div class="p-hari' + (i === hari.length - 1 ? " hariini" : "") + '">' + nama + "</div>" +
      "</div>";
    });
    $("pGrafik").innerHTML = html;
  }

  /* ---------- Riwayat belajar ---------- */
  function tampilRiwayat() {
    var hari = NihongoStorage.ambilRiwayat(30).reverse().filter(function (h) { return h.jumlah > 0; });
    hari = hari.slice(0, MAKS_RIWAYAT);
    var hariIni = NihongoStorage.ambilRiwayat(1)[0].tanggal;

    if (!hari.length) {
      $("pRiwayat").innerHTML = '<li class="p-kosong">Belum ada riwayat belajar. Coba kerjakan Kuis JLPT atau Kuis Kana.</li>';
      return;
    }

    var html = "";
    hari.forEach(function (h) {
      var t = tanggalDariTeks(h.tanggal);
      var label = h.tanggal === hariIni
        ? "Hari ini"
        : NAMA_HARI[t.getDay()] + ", " + t.getDate() + " " + NAMA_BULAN[t.getMonth()];
      var akurasi = Math.round((h.benar / h.jumlah) * 100);
      html += "<li>" +
        '<div class="p-r-tgl">' + esc(label) + "</div>" +
        '<div class="p-r-isi">' + h.jumlah + " jawaban \u00B7 " +
          '<span class="p-r-benar">' + h.benar + " benar</span> \u00B7 " +
          '<span class="p-r-salah">' + h.salah + " salah</span> \u00B7 " + akurasi + "%</div>" +
      "</li>";
    });
    $("pRiwayat").innerHTML = html;
  }

  /* ---------- Materi dikuasai & perlu diulang ---------- */
  function muatKamus() {
    return Promise.all([
      ambilJson(DATA + "vocab-index.json").then(function (idx) {
        var daftar = (idx.level || []).filter(function (l) { return l.siap && l.file; });
        return Promise.all(daftar.map(function (l) { return ambilJson(DATA + l.file); }));
      }),
      Promise.all(SUMBER_KANJI.map(function (f) { return ambilJson(DATA + f); })),
      Promise.all(SUMBER_GRAMMAR.map(function (f) { return ambilJson(DATA + f); })),
      ambilJson(DATA + "hiragana.json"),
      ambilJson(DATA + "katakana.json")
    ]).then(function (h) {
      var kamus = {};   // kunci -> { grup, label, arti }

      function kana(json, awalan, grup) {
        json.kategori.forEach(function (k) {
          k.baris.forEach(function (baris) {
            baris.forEach(function (x) {
              kamus[awalan + ":" + x.kana] = { grup: grup, label: x.kana, arti: x.romaji };
            });
          });
        });
      }

      kana(h[3], "h", "Hiragana");
      kana(h[4], "t", "Katakana");
      h[0].forEach(function (b) {
        (b.kata || []).forEach(function (v) {
          kamus["v:" + v.id] = { grup: "Kosakata", label: v.kanji || v.kana, arti: v.arti };
        });
      });
      h[1].forEach(function (b) {
        (b.kanji || []).forEach(function (x) {
          kamus["k:" + x.id] = { grup: "Kanji", label: x.kanji, arti: x.arti };
        });
      });
      h[2].forEach(function (b) {
        (b.pola || []).forEach(function (p) {
          kamus["g:" + p.id] = { grup: "Grammar", label: p.pola, arti: p.judul };
        });
      });
      return kamus;
    });
  }

  function tampilMateri(kamus) {
    var materi = NihongoStorage.ambilMateri();
    var jumlah = {};   // awalan -> { dikuasai, total }
    KELOMPOK.forEach(function (g) { jumlah[g.id] = { dikuasai: 0, total: 0 }; });

    var lemah = [];
    Object.keys(kamus).forEach(function (kunci) {
      var g = jumlah[kunci.charAt(0)];
      if (!g) { return; }
      g.total++;
      var rec = materi[kunci];
      if (NihongoStorage.dikuasai(rec)) {
        g.dikuasai++;
      } else if (rec && rec.s > 0) {
        lemah.push({ kunci: kunci, b: rec.b, s: rec.s });
      }
    });

    var html = "";
    KELOMPOK.forEach(function (g) {
      var j = jumlah[g.id];
      if (!j.total) { return; }
      var persen = Math.round((j.dikuasai / j.total) * 100);
      html += '<li><div class="p-baris"><span>' + g.nama + "</span><b>" + j.dikuasai + " / " + j.total + "</b></div>" +
        '<div class="p-bar"><div class="p-bar-isi" style="width:' + persen + '%"></div></div></li>';
    });
    $("pMateri").innerHTML = html;
    $("pMateriGalat").hidden = true;

    lemah.sort(function (a, b) { return (b.s - b.b) - (a.s - a.b) || b.s - a.s; });
    lemah = lemah.slice(0, MAKS_ULANG);

    if (!lemah.length) {
      $("pUlang").innerHTML = '<li class="p-kosong">Belum ada materi yang perlu diulang. Terus berlatih!</li>';
      return;
    }
    var ul = "";
    lemah.forEach(function (x) {
      var k = kamus[x.kunci];
      ul += '<li><span class="p-u-label" lang="ja">' + esc(k.label) + "</span>" +
        '<span class="p-u-arti">' + esc(k.arti) + " <small>(" + esc(k.grup) + ")</small></span>" +
        '<span class="p-u-skor">benar ' + x.b + ", salah " + x.s + "</span></li>";
    });
    $("pUlang").innerHTML = ul;
  }

  function muatMateri() {
    muatKamus().then(tampilMateri).catch(function (err) {
      $("pMateri").innerHTML = "";
      $("pUlang").innerHTML = '<li class="p-kosong">Data materi belum bisa dimuat.</li>';
      $("pMateriGalat").hidden = false;
      $("pMateriGalat").textContent = "Data materi gagal dimuat: " + err.message +
        ". Buka halaman ini lewat preview index.html (bukan langsung dari pages/).";
    });
  }

  /* ---------- Semua tampilan ---------- */
  function tampilSemua() {
    tampilRingkasan();
    tampilGrafik();
    tampilRiwayat();
    muatMateri();
  }

  /* ---------- Tombol ---------- */
  $("pKurang").addEventListener("click", function () {
    NihongoStorage.aturTarget(-NihongoStorage.TARGET_LANGKAH);
    tampilRingkasan();
  });

  $("pTambah").addEventListener("click", function () {
    NihongoStorage.aturTarget(NihongoStorage.TARGET_LANGKAH);
    tampilRingkasan();
  });

  $("pReset").addEventListener("click", function () {
    if (window.confirm("Hapus semua progres belajar (jawaban, streak, riwayat, materi dikuasai)? Ini tidak bisa dibatalkan.")) {
      NihongoStorage.reset();
      tampilSemua();
    }
  });

  tampilSemua();
})();