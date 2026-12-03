(function () {
  "use strict";

  var SUMBER = ["../data/grammar-n5.json"]; // level lain ditambah di sini nanti

  var el = {
    cari: document.getElementById("gCari"),
    kategori: document.getElementById("gKategori"),
    jumlah: document.getElementById("gJumlah"),
    daftar: document.getElementById("gDaftar"),
    pesan: document.getElementById("gPesan")
  };

  var semua = [];
  var namaKategori = {};
  var suaraJepang = null;

  function esc(t) {
    return String(t == null ? "" : t)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function pesan(teks, galat) {
    el.pesan.textContent = teks;
    el.pesan.className = "gram-pesan" + (galat ? " galat" : "");
    el.pesan.hidden = false;
  }

  function ambilJson(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) { throw new Error(url + " tidak ditemukan (" + r.status + ")"); }
      return r.json();
    });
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
      pesan("Peramban ini tidak mendukung suara.", true);
      return;
    }
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(teks);
    u.lang = "ja-JP";
    u.rate = 0.9;
    if (suaraJepang) { u.voice = suaraJepang; }
    window.speechSynthesis.speak(u);
  }

  /* ---------- Tampilan ---------- */
  function kartuHtml(p, buka) {
    var contoh = p.contoh.map(function (c) {
      return "<li>" +
        '<div class="isi">' +
          '<div class="jp" lang="ja">' + esc(c.jp) + "</div>" +
          '<div class="romaji">' + esc(c.romaji) + "</div>" +
          '<div class="arti">' + esc(c.arti) + "</div>" +
        "</div>" +
        '<button class="gram-suara" type="button" data-jp="' + esc(c.jp) + '" aria-label="Dengarkan contoh">&#9654;</button>' +
      "</li>";
    }).join("");

    return '<details class="gram-kartu"' + (buka ? " open" : "") + ">" +
      "<summary>" +
        '<div class="gram-kepala">' +
          '<div class="gram-nama">' + esc(p.judul) + "</div>" +
          '<span class="gram-pola" lang="ja">' + esc(p.pola) + "</span>" +
        "</div>" +
      "</summary>" +
      '<div class="gram-isi">' +
        '<p class="gram-penjelasan">' + esc(p.penjelasan) + "</p>" +
        (p.catatan ? '<p class="gram-catatan">' + esc(p.catatan) + "</p>" : "") +
        '<div class="gram-contoh-judul">Contoh kalimat</div>' +
        '<ul class="gram-contoh">' + contoh + "</ul>" +
      "</div>" +
    "</details>";
  }

  function terapkan() {
    var q = el.cari.value.trim().toLowerCase();
    var kt = el.kategori.value;

    var hasil = semua.filter(function (p) {
      if (kt && p.kategori !== kt) { return false; }
      return !q || p._cari.indexOf(q) !== -1;
    });

    el.pesan.hidden = true;
    el.daftar.innerHTML = hasil.map(function (p) {
      return kartuHtml(p, !!q && hasil.length <= 5);
    }).join("");

    el.jumlah.textContent = hasil.length + " pola";
    if (!hasil.length) {
      pesan("Tidak ada pola yang cocok. Coba kata kunci lain atau ubah filter.", false);
    }
  }

  /* ---------- Muat data ---------- */
  function siapkan(p) {
    p.contoh = p.contoh || [];
    var teksContoh = p.contoh.map(function (c) { return c.jp + " " + c.romaji + " " + c.arti; }).join(" ");
    p._cari = [p.judul, p.pola, p.penjelasan, p.catatan || "", teksContoh].join(" ").toLowerCase();
    return p;
  }

  function mulai() {
    Promise.all(SUMBER.map(ambilJson)).then(function (berkas) {
      berkas.forEach(function (b) {
        Object.keys(b.kategori || {}).forEach(function (id) { namaKategori[id] = b.kategori[id]; });
        (b.pola || []).forEach(function (p) { semua.push(siapkan(p)); });
      });

      var html = '<option value="">Semua kategori</option>';
      Object.keys(namaKategori).forEach(function (id) {
        html += '<option value="' + esc(id) + '">' + esc(namaKategori[id]) + "</option>";
      });
      el.kategori.innerHTML = html;

      terapkan();
    }).catch(function (err) {
      el.jumlah.textContent = "";
      pesan("GALAT: " + err.message + ". Buka lewat preview index.html lalu menu Grammar (bukan langsung dari pages/).", true);
    });
  }

  /* ---------- Peristiwa ---------- */
  var tunda = null;
  el.cari.addEventListener("input", function () {
    clearTimeout(tunda);
    tunda = setTimeout(terapkan, 150);
  });
  el.kategori.addEventListener("change", terapkan);

  el.daftar.addEventListener("click", function (e) {
    var tombol = e.target.closest(".gram-suara");
    if (tombol) { ucapkan(tombol.getAttribute("data-jp")); }
  });

  if ("speechSynthesis" in window) {
    pilihSuara();
    window.speechSynthesis.onvoiceschanged = pilihSuara;
  }

  mulai();
})();