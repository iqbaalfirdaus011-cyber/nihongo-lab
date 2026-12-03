/* ===== Quiz & JLPT (Tahap 11) =====
   Soal dibuat otomatis dari data yang sudah ada:
   kosakata (vocab-*.json), kanji (kanji-*.json), grammar (grammar-*.json).
   Dua mode: Latihan (jawaban langsung dibahas) dan Simulasi ujian.
*/
(function () {
  "use strict";

  var DATA = "../data/";
  var SUMBER_KANJI = ["kanji-n5.json"];      // level lain ditambah di sini nanti
  var SUMBER_GRAMMAR = ["grammar-n5.json"];  // level lain ditambah di sini nanti

  // Susunan simulasi ujian (berurutan per bagian)
  var SIMULASI = [
    { bagian: "kosakata", jumlah: 12 },
    { bagian: "kanji", jumlah: 10 },
    { bagian: "grammar", jumlah: 8 }
  ];
  var NAMA_BAGIAN = { kosakata: "Kosakata", kanji: "Kanji", grammar: "Grammar" };
  var TARGET_LULUS = 60;   // persen; target belajar versi Nihongo Lab (bukan skor resmi JLPT)
  var JUMLAH_PILIHAN = 4;

  function $(id) { return document.getElementById(id); }

  var el = {
    siap: $("qSiap"), main: $("qMain"), hasil: $("qHasil"),
    mode: $("qMode"), levelWrap: $("qLevelWrap"), level: $("qLevel"),
    bagianWrap: $("qBagianWrap"), bagian: $("qBagian"),
    jumlahWrap: $("qJumlahWrap"), jumlah: $("qJumlah"),
    timerLabel: $("qTimerLabel"), timer: $("qTimer"),
    info: $("qInfo"), mulai: $("qMulai"), galat: $("qGalat"),
    nomor: $("qNomor"), skor: $("qSkor"), waktu: $("qWaktu"), bar: $("qBar"),
    jenis: $("qJenis"), tanya: $("qTanya"), tampil: $("qTampil"), kecil: $("qKecil"),
    pilihan: $("qPilihan"), umpan: $("qUmpan"), bahas: $("qBahas"),
    kembali: $("qKembali"), lanjut: $("qLanjut"), batal: $("qBatal"),
    hasilJudul: $("qHasilJudul"), hasilAngka: $("qHasilAngka"),
    hasilPersen: $("qHasilPersen"), hasilTeks: $("qHasilTeks"),
    rincian: $("qRincian"), catatan: $("qHasilCatatan"),
    ulang: $("qUlang"), ubah: $("qUbah"),
    ulasDetail: $("qUlasDetail"), salahSaja: $("qSalahSaja"), ulasan: $("qUlasan")
  };

  var koleksi = { vocab: [], kanji: [], grammar: [] };
  var dataSiap = false;
  var soal = [];
  var indeks = 0;
  var mode = "latihan";
  var mulaiWaktu = 0;
  var timerId = null;
  var sudahSelesai = false;

  /* ---------- Alat bantu ---------- */
  function acak(daftar) {
    var salinan = daftar.slice();
    for (var i = salinan.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = salinan[i];
      salinan[i] = salinan[j];
      salinan[j] = tmp;
    }
    return salinan;
  }

  function esc(t) {
    return String(t == null ? "" : t)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function formatWaktu(detik) {
    var m = Math.floor(detik / 60);
    var s = detik % 60;
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  function ambilJson(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) { throw new Error(url + " tidak ditemukan (" + r.status + ")"); }
      return r.json();
    });
  }

  function tampilkanLayar(nama) {
    el.siap.hidden = nama !== "siap";
    el.main.hidden = nama !== "main";
    el.hasil.hidden = nama !== "hasil";
    window.scrollTo(0, 0);
  }

  function tampilGalat(teks) {
    el.galat.textContent = teks;
    el.galat.hidden = !teks;
  }

  // Mencatat satu jawaban ke progres dashboard (jika storage.js termuat)
    function catat(betul, kunci) {
    try {
      if (typeof NihongoStorage !== "undefined") { NihongoStorage.catatJawaban(betul, kunci); }
    } catch (e) {
      /* abaikan: kuis tetap jalan walau pencatatan gagal */
    }
  }

  /* ---------- Timer ---------- */
  function hentikanTimer() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function mulaiTimer(detik, saatHabis) {
    hentikanTimer();
    if (!detik) {
      el.waktu.hidden = true;
      return;
    }
    el.waktu.hidden = false;
    var akhir = Date.now() + detik * 1000;

    function tik() {
      var sisa = Math.max(0, Math.ceil((akhir - Date.now()) / 1000));
      el.waktu.textContent = "\u23F1 " + formatWaktu(sisa);
      el.waktu.classList.toggle("mendesak", sisa <= 10);
      if (sisa <= 0) {
        hentikanTimer();
        saatHabis();
      }
    }

    tik();
    if (timerId === null && Date.now() < akhir) {
      timerId = setInterval(tik, 250);
    }
  }

  /* ---------- Membuat pengecoh (pilihan salah) ---------- */
  // sumber: daftar objek; ambilNilai: fungsi yang mengambil teks pilihan;
  // benar: teks jawaban benar; disukai: (opsional) pengecoh yang cocok didahulukan
  function pilihPengecoh(sumber, ambilNilai, benar, jumlah, disukai) {
    var dipakai = {};
    dipakai[String(benar).toLowerCase()] = true;
    var hasil = [];

    function isi(saring) {
      acak(sumber).forEach(function (x) {
        if (hasil.length >= jumlah) { return; }
        if (saring && !saring(x)) { return; }
        var nilai = ambilNilai(x);
        if (!nilai) { return; }
        var kunci = String(nilai).toLowerCase();
        if (dipakai[kunci]) { return; }
        dipakai[kunci] = true;
        hasil.push(nilai);
      });
    }

    if (disukai) { isi(disukai); }
    isi(null);
    return hasil.length === jumlah ? hasil : null;
  }

  function gabung(daftar) {
    return daftar && daftar.length ? daftar.join("\u3001") : "-";
  }

  /* ---------- Pembuat soal ---------- */
  function soalVocabArti(v, k) {
    var pengecoh = pilihPengecoh(k.vocab, function (x) { return x.arti; }, v.arti,
      JUMLAH_PILIHAN - 1, function (x) { return x.kategori === v.kategori; });
    if (!pengecoh) { return null; }
    return {
      bagian: "kosakata", jenis: "Arti kata", tanya: "Apa arti kata ini?",
      tampil: v.kanji || v.kana, kecil: "", bahasaTampil: "ja",
      pilihan: acak(pengecoh.concat([v.arti])), bahasaPilihan: "id",
      jawaban: v.arti,
      pembahasan: (v.kanji ? v.kanji + " dibaca " + v.kana : v.kana) +
        " (" + v.romaji + ") dan berarti \"" + v.arti + "\"."
    };
  }

  function soalVocabBaca(v, k) {
    var pengecoh = pilihPengecoh(k.vocab, function (x) { return x.kana; }, v.kana,
      JUMLAH_PILIHAN - 1, function (x) { return x.kana.length === v.kana.length; });
    if (!pengecoh) { return null; }
    return {
      bagian: "kosakata", jenis: "Cara baca", tanya: "Bagaimana cara membaca kata ini?",
      tampil: v.kanji, kecil: "", bahasaTampil: "ja",
      pilihan: acak(pengecoh.concat([v.kana])), bahasaPilihan: "ja",
      jawaban: v.kana,
      pembahasan: v.kanji + " dibaca " + v.kana + " (" + v.romaji + "), artinya \"" + v.arti + "\"."
    };
  }

  function soalKanjiArti(kj, k) {
    var pengecoh = pilihPengecoh(k.kanji, function (x) { return x.arti; }, kj.arti,
      JUMLAH_PILIHAN - 1, function (x) { return x.kategori === kj.kategori; });
    if (!pengecoh) { return null; }
    return {
      bagian: "kanji", jenis: "Arti kanji", tanya: "Apa arti kanji ini?",
      tampil: kj.kanji, kecil: "", bahasaTampil: "ja",
      pilihan: acak(pengecoh.concat([kj.arti])), bahasaPilihan: "id",
      jawaban: kj.arti,
      pembahasan: kj.kanji + " berarti \"" + kj.arti + "\". On'yomi: " + gabung(kj.on) +
        ". Kun'yomi: " + gabung(kj.kun) + ". Jumlah goresan: " + kj.goresan + "."
    };
  }

  function soalKanjiBaca(u, k) {
    var semua = [];
    k.kanji.forEach(function (x) {
      (x.contoh || []).forEach(function (c) { semua.push(c); });
    });
    var c = u.contoh;
    var pengecoh = pilihPengecoh(semua, function (x) { return x.kana; }, c.kana,
      JUMLAH_PILIHAN - 1, function (x) { return x.kana.length === c.kana.length; });
    if (!pengecoh) { return null; }
    return {
      bagian: "kanji", jenis: "Cara baca", tanya: "Bagaimana cara membaca kata ini?",
      tampil: c.kata, kecil: "", bahasaTampil: "ja",
      pilihan: acak(pengecoh.concat([c.kana])), bahasaPilihan: "ja",
      jawaban: c.kana,
      pembahasan: c.kata + " dibaca " + c.kana + " dan berarti \"" + c.arti + "\". Kanji " +
        u.kanji.kanji + " sendiri berarti \"" + u.kanji.arti + "\"."
    };
  }

  function soalGrammarArti(u, k) {
    var semua = [];
    k.grammar.forEach(function (p) {
      (p.contoh || []).forEach(function (c) { semua.push(c); });
    });
    var c = u.contoh;
    var pengecoh = pilihPengecoh(semua, function (x) { return x.arti; }, c.arti,
      JUMLAH_PILIHAN - 1, null);
    if (!pengecoh) { return null; }
    return {
      bagian: "grammar", jenis: "Arti kalimat", tanya: "Apa arti kalimat ini?",
      tampil: c.jp, kecil: c.romaji, bahasaTampil: "ja",
      pilihan: acak(pengecoh.concat([c.arti])), bahasaPilihan: "id",
      jawaban: c.arti,
      pembahasan: "Pola \"" + u.pola.judul + "\": " + u.pola.pola + ". " + u.pola.penjelasan
    };
  }

  function soalGrammarPola(p, k) {
    var pengecoh = pilihPengecoh(k.grammar, function (x) { return x.judul; }, p.judul,
      JUMLAH_PILIHAN - 1, function (x) { return x.kategori === p.kategori; });
    if (!pengecoh) { return null; }
    var c = p.contoh && p.contoh.length ? p.contoh[0] : null;
    return {
      bagian: "grammar", jenis: "Fungsi pola", tanya: "Pola kalimat ini dipakai untuk apa?",
      tampil: p.pola, kecil: "", bahasaTampil: "ja",
      pilihan: acak(pengecoh.concat([p.judul])), bahasaPilihan: "id",
      jawaban: p.judul,
      pembahasan: p.penjelasan + (c ? " Contoh: " + c.jp + " = " + c.arti : "")
    };
  }

  function kandidatContohKanji(k) {
    var u = [];
    var sudah = {};   // satu kata (mis. 電車) bisa jadi contoh di dua kanji; ambil sekali saja
    k.kanji.forEach(function (kj) {
      (kj.contoh || []).forEach(function (c) {
        if (sudah[c.kata]) { return; }
        sudah[c.kata] = true;
        u.push({ kanji: kj, contoh: c });
      });
    });
    return u;
  }

  function kandidatContohGrammar(k) {
    var u = [];
    k.grammar.forEach(function (p) {
      (p.contoh || []).forEach(function (c) { u.push({ pola: p, contoh: c }); });
    });
    return u;
  }

  // Tiap bagian punya dua jenis soal; dipakai bergantian
  // "kunci" = penanda materi untuk progres (v = kosakata, k = kanji, g = grammar)
  var GENERATOR = {
    kosakata: [
      { kandidat: function (k) { return k.vocab; }, buat: soalVocabArti,
        kunci: function (x) { return "v:" + x.id; } },
      { kandidat: function (k) { return k.vocab.filter(function (v) { return v.kanji; }); }, buat: soalVocabBaca,
        kunci: function (x) { return "v:" + x.id; } }
    ],
    kanji: [
      { kandidat: function (k) { return k.kanji; }, buat: soalKanjiArti,
        kunci: function (x) { return "k:" + x.id; } },
      { kandidat: kandidatContohKanji, buat: soalKanjiBaca,
        kunci: function (x) { return "k:" + x.kanji.id; } }
    ],
    grammar: [
      { kandidat: kandidatContohGrammar, buat: soalGrammarArti,
        kunci: function (x) { return "g:" + x.pola.id; } },
      { kandidat: function (k) { return k.grammar; }, buat: soalGrammarPola,
        kunci: function (x) { return "g:" + x.id; } }
    ]
  };

  function buatSoalBagian(bagian, jumlah, kolam) {
    var antrian = GENERATOR[bagian].map(function (g) {
      return acak(g.kandidat(kolam)).map(function (x) { return { g: g, x: x }; });
    });
    var hasil = [];
    var giliran = 0;
    var sisa = antrian.reduce(function (n, a) { return n + a.length; }, 0);

    while (hasil.length < jumlah && sisa > 0) {
      var daftar = antrian[giliran % antrian.length];
      giliran++;
      if (!daftar.length) { continue; }
      var unit = daftar.shift();
      sisa--;
      var q = unit.g.buat(unit.x, kolam);
      if (q) {
        q.kunci = unit.g.kunci(unit.x);
        q.dijawab = null;
        q.terkunci = false;
        hasil.push(q);
      }
    }
    return hasil;
  }

  function susunSoal(rencana, kolam) {
    var semua = [];
    rencana.forEach(function (r) {
      semua = semua.concat(buatSoalBagian(r.bagian, r.jumlah, kolam));
    });
    return semua;
  }

  function rencanaCampuran(total) {
    var a = Math.round(total * 0.4);
    var b = Math.round(total * 0.3);
    return [
      { bagian: "kosakata", jumlah: a },
      { bagian: "kanji", jumlah: b },
      { bagian: "grammar", jumlah: total - a - b }
    ];
  }

  function kolamLevel(level) {
    function saring(daftar) {
      return daftar.filter(function (x) { return !level || x._level === level; });
    }
    return { vocab: saring(koleksi.vocab), kanji: saring(koleksi.kanji), grammar: saring(koleksi.grammar) };
  }

  /* ---------- Pengaturan ---------- */
  function totalSimulasi() {
    return SIMULASI.reduce(function (n, r) { return n + r.jumlah; }, 0);
  }

  function siapkanPengaturan() {
    var sim = el.mode.value === "simulasi";
    el.bagianWrap.hidden = sim;
    el.jumlahWrap.hidden = sim;
    el.timerLabel.textContent = sim ? "Batas waktu ujian" : "Timer per soal";

    var opsi = sim
      ? [["1200", "20 menit"], ["1800", "30 menit"], ["0", "Tanpa timer"]]
      : [["0", "Tanpa timer"], ["15", "15 detik per soal"], ["30", "30 detik per soal"], ["60", "60 detik per soal"]];
    var html = "";
    opsi.forEach(function (o) { html += '<option value="' + o[0] + '">' + o[1] + "</option>"; });
    el.timer.innerHTML = html;

    var rincian = SIMULASI.map(function (r) { return NAMA_BAGIAN[r.bagian] + " " + r.jumlah; }).join(", ");
    el.info.textContent = sim
      ? "Simulasi " + totalSimulasi() + " soal berurutan (" + rincian + "). Tidak ada umpan balik selama ujian; " +
        "pembahasan muncul di akhir. Ini simulasi sederhana dari materi Nihongo Lab, bukan skor resmi JLPT."
      : "Latihan bebas: setiap jawaban langsung dibahas. Hasil tercatat di progres belajar.";
    el.mulai.textContent = sim ? "Mulai simulasi" : "Mulai latihan";
    el.mulai.disabled = !dataSiap;
  }

  function isiLevel() {
    var level = {};
    koleksi.vocab.concat(koleksi.kanji, koleksi.grammar).forEach(function (x) { level[x._level] = true; });
    var daftar = Object.keys(level).sort();
    var html = '<option value="">Semua level</option>';
    daftar.forEach(function (l) { html += '<option value="' + esc(l) + '">' + esc(l) + "</option>"; });
    el.level.innerHTML = html;
    el.levelWrap.hidden = daftar.length < 2;   // disembunyikan selama baru ada satu level
  }

  /* ---------- Memuat data ---------- */
  function muatData() {
    ambilJson(DATA + "vocab-index.json").then(function (idx) {
      var daftar = (idx.level || []).filter(function (l) { return l.siap && l.file; });
      return Promise.all([
        Promise.all(daftar.map(function (l) {
          return ambilJson(DATA + l.file).then(function (b) { return { level: l.nama, kata: b.kata || [] }; });
        })),
        Promise.all(SUMBER_KANJI.map(function (f) { return ambilJson(DATA + f); })),
        Promise.all(SUMBER_GRAMMAR.map(function (f) { return ambilJson(DATA + f); }))
      ]);
    }).then(function (h) {
      h[0].forEach(function (b) {
        b.kata.forEach(function (v) { v._level = b.level; koleksi.vocab.push(v); });
      });
      h[1].forEach(function (b) {
        (b.kanji || []).forEach(function (x) { x._level = b.level || "N5"; koleksi.kanji.push(x); });
      });
      h[2].forEach(function (b) {
        (b.pola || []).forEach(function (x) { x._level = b.level || "N5"; koleksi.grammar.push(x); });
      });
      dataSiap = true;
      isiLevel();
      siapkanPengaturan();
    }).catch(function (err) {
      tampilGalat("Data gagal dimuat: " + err.message +
        ". Buka lewat preview index.html lalu menu Kuis JLPT (bukan langsung dari pages/).");
    });
  }

  /* ---------- Jalannya kuis ---------- */
  function hitungBenar() {
    return soal.filter(function (s) { return s.dijawab === s.jawaban; }).length;
  }

  function mulaiKuis() {
    tampilGalat("");
    mode = el.mode.value;
    var kolam = kolamLevel(el.level.value);
    var rencana;

    if (mode === "simulasi") {
      rencana = SIMULASI;
    } else {
      var total = parseInt(el.jumlah.value, 10) || 10;
      rencana = el.bagian.value === "campuran"
        ? rencanaCampuran(total)
        : [{ bagian: el.bagian.value, jumlah: total }];
    }

    soal = susunSoal(rencana, kolam);
    if (mode !== "simulasi") { soal = acak(soal); }

    if (soal.length < 4) {
      tampilGalat("Soal terlalu sedikit untuk dibuat. Coba pilih bagian atau level lain.");
      return;
    }

    indeks = 0;
    sudahSelesai = false;
    mulaiWaktu = Date.now();
    tampilkanLayar("main");

    var detik = parseInt(el.timer.value, 10) || 0;
    if (mode === "simulasi") {
      mulaiTimer(detik, function () { selesai(true); });
    } else {
      el.waktu.hidden = true;
    }
    tampilSoal();
  }

  function tampilSoal() {
    var s = soal[indeks];
    var sim = mode === "simulasi";

    el.nomor.textContent = "Soal " + (indeks + 1) + " / " + soal.length;
    el.bar.style.width = Math.round((indeks / soal.length) * 100) + "%";
    el.jenis.textContent = NAMA_BAGIAN[s.bagian] + " \u00B7 " + s.jenis;
    el.tanya.textContent = s.tanya;
    el.tampil.textContent = s.tampil;
    el.tampil.className = "q-tampil" + (s.tampil.length > 6 ? " panjang" : "");
    if (s.bahasaTampil) { el.tampil.setAttribute("lang", s.bahasaTampil); }
    el.kecil.textContent = s.kecil || "";
    el.kecil.hidden = !s.kecil;
    el.umpan.textContent = "";
    el.umpan.className = "q-umpan";
    el.bahas.hidden = true;
    el.pilihan.innerHTML = "";

    s.pilihan.forEach(function (teks) {
      var tombol = document.createElement("button");
      tombol.type = "button";
      tombol.className = "q-opsi" + (sim && s.dijawab === teks ? " dipilih" : "");
      tombol.textContent = teks;
      if (s.bahasaPilihan === "ja") { tombol.setAttribute("lang", "ja"); }
      tombol.addEventListener("click", function () { pilih(tombol, teks); });
      el.pilihan.appendChild(tombol);
    });

    if (sim) {
      el.kembali.hidden = indeks === 0;
      el.lanjut.hidden = false;
      el.lanjut.textContent = indeks === soal.length - 1 ? "Selesai ujian" : "Berikutnya";
      tampilTerjawab();
    } else {
      el.kembali.hidden = true;
      el.lanjut.hidden = true;
      el.skor.textContent = "Benar: " + hitungBenar();
      var detik = parseInt(el.timer.value, 10) || 0;
      mulaiTimer(detik, function () { jawabLatihan(null, true); });
    }
  }

  function tampilTerjawab() {
    var n = soal.filter(function (s) { return s.dijawab !== null; }).length;
    el.skor.textContent = "Terjawab: " + n + " / " + soal.length;
  }

  function pilih(tombol, teks) {
    if (mode === "simulasi") {
      soal[indeks].dijawab = teks;
      Array.prototype.forEach.call(el.pilihan.children, function (t) {
        t.classList.remove("dipilih");
      });
      tombol.classList.add("dipilih");
      tampilTerjawab();
    } else {
      jawabLatihan(teks, false);
    }
  }

  function jawabLatihan(teks, waktuHabis) {
    var s = soal[indeks];
    if (s.terkunci) { return; }
    s.terkunci = true;
    hentikanTimer();
    s.dijawab = teks;

    var betul = teks === s.jawaban;
    Array.prototype.forEach.call(el.pilihan.children, function (t) {
      t.disabled = true;
      if (t.textContent === s.jawaban) { t.classList.add("benar"); }
      else if (t.textContent === teks) { t.classList.add("salah"); }
    });

    if (betul) {
      el.umpan.textContent = "Yeayyy Benar 😆🥳!";
    } else if (waktuHabis) {
      el.umpan.textContent = "Waktu habis. Jawabannya: " + s.jawaban;
    } else {
      el.umpan.textContent = "Salah Apinaa 😑🙄. Jawabannya: " + s.jawaban;
    }
    el.umpan.className = "q-umpan " + (betul ? "benar" : "salah");
    el.bahas.textContent = s.pembahasan;
    el.bahas.hidden = false;
    el.skor.textContent = "Benar: " + hitungBenar();
    catat(betul, s.kunci);

    el.lanjut.textContent = indeks + 1 < soal.length ? "Soal berikutnya" : "Lihat hasil";
    el.lanjut.hidden = false;
  }

  function lanjut() {
    if (mode === "simulasi" && indeks === soal.length - 1) {
      var kosong = soal.filter(function (s) { return s.dijawab === null; }).length;
      if (kosong > 0 && !window.confirm(kosong + " soal belum dijawab. Selesaikan ujian sekarang?")) {
        return;
      }
      selesai(false);
      return;
    }
    if (indeks + 1 < soal.length) {
      indeks++;
      tampilSoal();
    } else {
      selesai(false);
    }
  }

  function kembaliSoal() {
    if (indeks > 0) {
      indeks--;
      tampilSoal();
    }
  }

  function hentikanKuis() {
    if (window.confirm("Hentikan kuis ini? Hasil kuis tidak akan ditampilkan.")) {
      hentikanTimer();
      sudahSelesai = true;
         tampilkanLayar("siap");
    }
  }

  function selesai(habisWaktu) {
    if (sudahSelesai) { return; }
    sudahSelesai = true;
    hentikanTimer();
    var lama = Math.round((Date.now() - mulaiWaktu) / 1000);

    // Simulasi: semua jawaban dicatat ke progres di akhir (soal kosong = salah)
    if (mode === "simulasi") {
       soal.forEach(function (s) { catat(s.dijawab === s.jawaban, s.kunci); });
    }
    tampilHasil(lama, habisWaktu);
  }

  /* ---------- Hasil dan pembahasan ---------- */
  function tampilHasil(lama, habisWaktu) {
    var total = soal.length;
    var benar = hitungBenar();
    var persen = Math.round((benar / total) * 100);

    el.hasilJudul.textContent = mode === "simulasi" ? "Simulasi selesai" : "Latihan selesai";
    el.hasilAngka.textContent = benar + " / " + total;
    el.hasilPersen.textContent = persen + "% \u00B7 waktu " + formatWaktu(lama);

    var teks = "Jangan menyerah. Ulangi materinya lalu coba lagi.";
    if (persen >= 90) { teks = "Luar biasa! Kamu sangat siap."; }
    else if (persen >= 70) { teks = "Bagus! Tinggal sedikit lagi."; }
    else if (persen >= 50) { teks = "Cukup baik. Pelajari pembahasan soal yang salah."; }
    el.hasilTeks.textContent = teks;

    var rincian = {};
    soal.forEach(function (s) {
      var r = rincian[s.bagian] || (rincian[s.bagian] = { benar: 0, total: 0 });
      r.total++;
      if (s.dijawab === s.jawaban) { r.benar++; }
    });
    var html = "";
    Object.keys(NAMA_BAGIAN).forEach(function (b) {
      if (rincian[b]) {
        html += "<li><span>" + NAMA_BAGIAN[b] + "</span><b>" + rincian[b].benar + " / " + rincian[b].total + "</b></li>";
      }
    });
    el.rincian.innerHTML = html;

    var catatan = "";
    if (mode === "simulasi") {
      catatan = "Target belajar " + TARGET_LULUS + "%: " + (persen >= TARGET_LULUS ? "tercapai." : "belum tercapai.") +
        " Soal yang tidak dijawab dihitung salah. Ini simulasi sederhana dari materi Nihongo Lab, bukan skor resmi JLPT.";
      if (habisWaktu) { catatan = "Waktu habis. " + catatan; }
    }
    el.catatan.textContent = catatan;
    el.catatan.hidden = !catatan;

    el.salahSaja.checked = false;
    el.ulasDetail.open = false;
    renderUlasan();
    tampilkanLayar("hasil");
  }

  function renderUlasan() {
    var hanyaSalah = el.salahSaja.checked;
    var html = "";

    soal.forEach(function (s, i) {
      var betul = s.dijawab === s.jawaban;
      if (hanyaSalah && betul) { return; }
      html += '<li class="q-ulas-item ' + (betul ? "benar" : "salah") + '">' +
        '<div class="q-ulas-judul">' + (i + 1) + ". " + esc(NAMA_BAGIAN[s.bagian]) + " \u00B7 " + esc(s.jenis) + "</div>" +
        '<div class="q-ulas-tanya">' + esc(s.tanya) + "</div>" +
        '<div class="q-ulas-tampil" lang="ja">' + esc(s.tampil) + "</div>" +
        (s.kecil ? '<div class="q-ulas-kecil">' + esc(s.kecil) + "</div>" : "") +
        (betul
          ? "<div>Jawabanmu benar: <b>" + esc(s.jawaban) + "</b></div>"
          : "<div>Jawabanmu: <b>" + (s.dijawab === null ? "(kosong)" : esc(s.dijawab)) + "</b></div>" +
            "<div>Jawaban benar: <b>" + esc(s.jawaban) + "</b></div>") +
        '<div class="q-ulas-bahas">' + esc(s.pembahasan) + "</div>" +
      "</li>";
    });

    el.ulasan.innerHTML = html || '<li class="q-ulas-kosong">Tidak ada soal yang salah. Sempurna!</li>';
  }

  /* ---------- Peristiwa ---------- */
  el.mode.addEventListener("change", siapkanPengaturan);
  el.mulai.addEventListener("click", mulaiKuis);
  el.lanjut.addEventListener("click", lanjut);
  el.kembali.addEventListener("click", kembaliSoal);
  el.batal.addEventListener("click", hentikanKuis);
  el.ulang.addEventListener("click", mulaiKuis);
  el.ubah.addEventListener("click", function () { tampilkanLayar("siap"); });
  el.salahSaja.addEventListener("change", renderUlasan);

  siapkanPengaturan();
  muatData();
})();