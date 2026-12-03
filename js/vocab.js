(function () {
  "use strict";

  var UKURAN_HALAMAN = 50;

  var el = {
    cari: document.getElementById("vCari"),
    level: document.getElementById("vLevel"),
    kategori: document.getElementById("vKategori"),
    jumlah: document.getElementById("vJumlah"),
    daftar: document.getElementById("vDaftar"),
    lagi: document.getElementById("vLagi"),
    pesan: document.getElementById("vPesan")
  };

  var semuaKata = [];
  var hasil = [];
  var tampil = 0;
  var namaLevel = {};      // id level -> nama
  var namaKategori = {};   // id kategori -> nama
  var suaraJepang = null;

  /* ---------- Util ---------- */
  function esc(teks) {
    return String(teks == null ? "" : teks)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function tampilkanPesan(teks, galat) {
    el.pesan.textContent = teks;
    el.pesan.className = "vocab-pesan" + (galat ? " galat" : "");
    el.pesan.hidden = false;
  }

  function ambilJson(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) { throw new Error(url + " tidak ditemukan (" + r.status + ")"); }
      return r.json();
    });
  }

  function kapital(s) {
    s = String(s || "");
    return s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, " ");
  }

  /* ---------- Membaca vocab-index.json secara toleran ---------- */
  function cariDaftarLevel(indeks) {
    if (Array.isArray(indeks)) { return indeks; }
    var kunci = Object.keys(indeks);
    for (var i = 0; i < kunci.length; i++) {
      var v = indeks[kunci[i]];
      if (Array.isArray(v) && v.length && v[0] && typeof v[0] === "object" && v[0].file) {
        return v;
      }
    }
    return [];
  }

  function bacaKategori(indeks) {
    var peta = {};
    var kunci = Object.keys(indeks);
    for (var i = 0; i < kunci.length; i++) {
      var k = kunci[i];
      var v = indeks[k];
      if (!/kategori/i.test(k)) { continue; }
      if (Array.isArray(v)) {
        v.forEach(function (it) {
          if (typeof it === "string") { peta[it] = kapital(it); }
          else if (it && it.id) { peta[it.id] = it.nama || it.label || kapital(it.id); }
        });
      } else if (v && typeof v === "object") {
        Object.keys(v).forEach(function (id) {
          var nilai = v[id];
          peta[id] = typeof nilai === "string" ? nilai : (nilai && (nilai.nama || nilai.label)) || kapital(id);
        });
      }
    }
    return peta;
  }

  /* ---------- Suara ---------- */
  function pilihSuara() {
    if (!("speechSynthesis" in window)) { return; }
    var daftar = window.speechSynthesis.getVoices() || [];
    for (var i = 0; i < daftar.length; i++) {
      if (/^ja/i.test(daftar[i].lang)) { suaraJepang = daftar[i]; return; }
    }
  }

  function ucapkan(teks) {
    if (!("speechSynthesis" in window)) {
      tampilkanPesan("Peramban ini tidak mendukung suara.", true);
      return;
    }
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(teks);
    u.lang = "ja-JP";
    u.rate = 0.9;
    if (suaraJepang) { u.voice = suaraJepang; }
    window.speechSynthesis.speak(u);
  }

  /* ---------- Filter & tampilan ---------- */
  function isiPilihan(select, semuaLabel, peta, urutan) {
    var html = '<option value="">' + esc(semuaLabel) + "</option>";
    urutan.forEach(function (id) {
      html += '<option value="' + esc(id) + '">' + esc(peta[id] || id) + "</option>";
    });
    select.innerHTML = html;
  }

  function terapkanFilter() {
    var q = el.cari.value.trim().toLowerCase();
    var lv = el.level.value;
    var kt = el.kategori.value;

    hasil = semuaKata.filter(function (k) {
      if (lv && k._level !== lv) { return false; }
      if (kt && k.kategori !== kt) { return false; }
      if (!q) { return true; }
      var gabung = [k.kanji, k.kana, k.romaji, k.arti].join(" ").toLowerCase();
      return gabung.indexOf(q) !== -1;
    });

    tampil = 0;
    el.daftar.innerHTML = "";
    el.pesan.hidden = true;
    tambahKartu();
  }

  function kartuHtml(k) {
    var utama = k.kanji ? esc(k.kanji) + "<small>" + esc(k.kana) + "</small>" : esc(k.kana);
    return '<article class="vocab-kartu">' +
      '<div class="vocab-isi">' +
        '<div class="vocab-jepang" lang="ja">' + utama + "</div>" +
        '<div class="vocab-romaji">' + esc(k.romaji) + "</div>" +
        '<div class="vocab-arti">' + esc(k.arti) + "</div>" +
        '<div class="vocab-meta">' +
          '<span class="vocab-lencana level">' + esc((namaLevel[k._level] || k._level)) + "</span>" +
          '<span class="vocab-lencana">' + esc(namaKategori[k.kategori] || kapital(k.kategori)) + "</span>" +
        "</div>" +
      "</div>" +
      '<button class="vocab-suara" type="button" data-kana="' + esc(k.kana) + '" aria-label="Dengarkan ' + esc(k.kana) + '">&#9654;</button>' +
    "</article>";
  }

  function tambahKartu() {
    var potong = hasil.slice(tampil, tampil + UKURAN_HALAMAN);
    el.daftar.insertAdjacentHTML("beforeend", potong.map(kartuHtml).join(""));
    tampil += potong.length;

    el.jumlah.textContent = hasil.length
      ? "Menampilkan " + tampil + " dari " + hasil.length + " kata"
      : "0 kata";
    el.lagi.hidden = tampil >= hasil.length;

    if (!hasil.length) {
      tampilkanPesan("Tidak ada kata yang cocok. Coba kata kunci lain atau ubah filter.", false);
    }
  }

  /* ---------- Muat data ---------- */
  function mulai() {
    ambilJson("../data/vocab-index.json").then(function (indeks) {
      namaKategori = bacaKategori(indeks);
      var levelSiap = cariDaftarLevel(indeks).filter(function (l) { return l.siap !== false; });

      if (!levelSiap.length) {
        throw new Error("Tidak ada level yang siap di vocab-index.json");
      }

      return Promise.all(levelSiap.map(function (l) {
        var idLevel = l.id || l.nama;
        namaLevel[idLevel] = l.nama || String(idLevel).toUpperCase();
        return ambilJson("../data/" + l.file).then(function (data) {
          var daftar = Array.isArray(data) ? data : (data.kata || data.words || []);
          return daftar.map(function (k) { k._level = idLevel; return k; });
        });
      })).then(function (kelompok) {
        semuaKata = [].concat.apply([], kelompok);

        var urutLevel = levelSiap.map(function (l) { return l.id || l.nama; });
        isiPilihan(el.level, "Semua level", namaLevel, urutLevel);

        var adaDiData = {};
        semuaKata.forEach(function (k) { adaDiData[k.kategori] = true; });
        var urutKategori = Object.keys(namaKategori);
        Object.keys(adaDiData).forEach(function (id) {
          if (urutKategori.indexOf(id) === -1) { urutKategori.push(id); }
        });
        isiPilihan(el.kategori, "Semua kategori", namaKategori, urutKategori);

        terapkanFilter();
      });
    }).catch(function (err) {
      el.jumlah.textContent = "";
      tampilkanPesan("GALAT: " + err.message + ". Buka lewat preview index.html lalu menu Kosakata (bukan langsung dari pages/).", true);
    });
  }

  /* ---------- Peristiwa ---------- */
  var tundaCari = null;
  el.cari.addEventListener("input", function () {
    clearTimeout(tundaCari);
    tundaCari = setTimeout(terapkanFilter, 150);
  });
  el.level.addEventListener("change", terapkanFilter);
  el.kategori.addEventListener("change", terapkanFilter);
  el.lagi.addEventListener("click", tambahKartu);
  el.daftar.addEventListener("click", function (e) {
    var tombol = e.target.closest(".vocab-suara");
    if (tombol) { ucapkan(tombol.getAttribute("data-kana")); }
  });

  if ("speechSynthesis" in window) {
    pilihSuara();
    window.speechSynthesis.onvoiceschanged = pilihSuara;
  }

  mulai();
})();