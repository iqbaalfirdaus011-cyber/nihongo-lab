(function () {
  "use strict";

  var SUMBER = ["../data/kanji-n5.json"]; // level lain ditambah di sini nanti

  var el = {
    cari: document.getElementById("kCari"),
    kategori: document.getElementById("kKategori"),
    jumlah: document.getElementById("kJumlah"),
    grid: document.getElementById("kGrid"),
    pesan: document.getElementById("kPesan"),
    overlay: document.getElementById("kOverlay"),
    detail: document.getElementById("kDetail"),
    tutup: document.getElementById("kTutup"),
    dKanji: document.getElementById("dKanji"),
    dArti: document.getElementById("dArti"),
    dGoresan: document.getElementById("dGoresan"),
    dOn: document.getElementById("dOn"),
    dKun: document.getElementById("dKun"),
    dContoh: document.getElementById("dContoh")
  };

  var semua = [];
  var namaKategori = {};
  var suaraJepang = null;

  function esc(t) {
    return String(t == null ? "" : t)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  /* ---------- Kana -> romaji (Hepburn sederhana) ---------- */
  var BARIS = [
    ["あいうえお", ["a", "i", "u", "e", "o"]],
    ["かきくけこ", ["ka", "ki", "ku", "ke", "ko"]],
    ["さしすせそ", ["sa", "shi", "su", "se", "so"]],
    ["たちつてと", ["ta", "chi", "tsu", "te", "to"]],
    ["なにぬねの", ["na", "ni", "nu", "ne", "no"]],
    ["はひふへほ", ["ha", "hi", "fu", "he", "ho"]],
    ["まみむめも", ["ma", "mi", "mu", "me", "mo"]],
    ["やゆよ", ["ya", "yu", "yo"]],
    ["らりるれろ", ["ra", "ri", "ru", "re", "ro"]],
    ["わをん", ["wa", "o", "n"]],
    ["がぎぐげご", ["ga", "gi", "gu", "ge", "go"]],
    ["ざじずぜぞ", ["za", "ji", "zu", "ze", "zo"]],
    ["だぢづでど", ["da", "ji", "zu", "de", "do"]],
    ["ばびぶべぼ", ["ba", "bi", "bu", "be", "bo"]],
    ["ぱぴぷぺぽ", ["pa", "pi", "pu", "pe", "po"]]
  ];
  var PETA = {};
  BARIS.forEach(function (b) {
    for (var i = 0; i < b[0].length; i++) { PETA[b[0].charAt(i)] = b[1][i]; }
  });
  var KECIL = { "ゃ": "a", "ゅ": "u", "ょ": "o" };

  function kataKeHira(s) {
    return String(s).replace(/[\u30A1-\u30F6]/g, function (c) {
      return String.fromCharCode(c.charCodeAt(0) - 0x60);
    });
  }

  function keRomaji(kana) {
    var s = kataKeHira(kana);
    var out = "";
    var dobel = false;
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      if (c === "っ") { dobel = true; continue; }
      if (c === "ー") { out += out.charAt(out.length - 1); continue; }
      var r = PETA[c];
      if (!r) { out += c; continue; }
      var lanjut = s.charAt(i + 1);
      if (c === "ん" && "あいうえおやゆよ".indexOf(lanjut) !== -1 && lanjut !== "") { r = "n'"; }
      if (KECIL[lanjut]) {
        if (r === "shi" || r === "chi" || r === "ji") { r = r.slice(0, -1) + KECIL[lanjut]; }
        else { r = r.slice(0, -1) + "y" + KECIL[lanjut]; }
        i++;
      }
      if (dobel) {
        r = (r.indexOf("ch") === 0 ? "t" : r.charAt(0)) + r;
        dobel = false;
      }
      out += r;
    }
    return out;
  }

  /* Bacaan utama untuk kotak: kun'yomi (tanpa okurigana) bila ada, kalau tidak on'yomi */
  function bacaUtama(k) {
    var kana = k.kun.length ? k.kun[0].split("(")[0] : (k.on[0] || "");
    return { kana: kana, romaji: keRomaji(kana) };
  }

  /* Daftar bacaan di panel detail: kana + romaji */
  function bacaanHtml(daftar) {
    if (!daftar.length) { return "–"; }
    return daftar.map(function (b) {
      return '<span class="baca-item"><span lang="ja">' + esc(b) + "</span> <em>" + esc(keRomaji(b)) + "</em></span>";
    }).join("");
  }

  function pesan(teks, galat) {
    el.pesan.textContent = teks;
    el.pesan.className = "kanji-pesan" + (galat ? " galat" : "");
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

  /* ---------- Daftar & filter ---------- */
  function terapkan() {
    var q = el.cari.value.trim().toLowerCase();
    var kt = el.kategori.value;

    var hasil = semua.filter(function (k) {
      if (kt && k.kategori !== kt) { return false; }
      if (!q) { return true; }
      return k._cari.indexOf(q) !== -1;
    });

    el.pesan.hidden = true;
    el.grid.innerHTML = hasil.map(function (k) {
      var u = k._utama;
      return '<button class="kanji-kotak" type="button" data-id="' + esc(k.id) + '" aria-label="' + esc(k.kanji + ", " + k.arti) + '">' +
        '<span class="kk-kanji">' + esc(k.kanji) + "</span>" +
        '<span class="kk-kana">' + esc(u.kana) + "</span>" +
        '<span class="kk-romaji">' + esc(u.romaji) + "</span>" +
        '<span class="kk-arti">' + esc(k.arti.split(",")[0]) + "</span>" +
      "</button>";
    }).join("");

    el.jumlah.textContent = hasil.length + " kanji";
    if (!hasil.length) {
      pesan("Tidak ada kanji yang cocok. Coba kata kunci lain atau ubah filter.", false);
    }
  }

  /* ---------- Detail ---------- */
  function bukaDetail(id) {
    var k = semua.filter(function (x) { return x.id === id; })[0];
    if (!k) { return; }

    el.dKanji.textContent = k.kanji;
    el.dArti.textContent = k.arti;
    el.dGoresan.textContent = k.goresan + " goresan · " + (namaKategori[k.kategori] || k.kategori);
    el.dOn.innerHTML = bacaanHtml(k.on);
    el.dKun.innerHTML = bacaanHtml(k.kun);

    el.dContoh.innerHTML = k.contoh.map(function (c) {
      return "<li>" +
        '<div class="isi">' +
          '<div><span class="kata" lang="ja">' + esc(c.kata) + '</span><span class="kana" lang="ja">' + esc(c.kana) + "</span></div>" +
          '<div class="romaji">' + esc(keRomaji(c.kana)) + "</div>" +
          '<div class="arti">' + esc(c.arti) + "</div>" +
        "</div>" +
        '<button class="kanji-suara" type="button" data-kana="' + esc(c.kana) + '" aria-label="Dengarkan ' + esc(c.kana) + '">&#9654;</button>' +
      "</li>";
    }).join("");

    el.detail.scrollTop = 0;
    el.overlay.hidden = false;
    el.detail.hidden = false;
    document.body.classList.add("kanji-terkunci");
  }

  function tutupDetail() {
    el.detail.hidden = true;
    el.overlay.hidden = true;
    document.body.classList.remove("kanji-terkunci");
    if ("speechSynthesis" in window) { window.speechSynthesis.cancel(); }
  }

  /* ---------- Muat data ---------- */
  function siapkan(k) {
    k.on = k.on || [];
    k.kun = k.kun || [];
    k.contoh = k.contoh || [];
    k._utama = bacaUtama(k);

    var romaji = k.on.concat(k.kun).map(keRomaji);
    var contoh = k.contoh.map(function (c) { return c.kata + " " + c.kana + " " + keRomaji(c.kana) + " " + c.arti; });
    k._cari = [k.kanji, k.arti, k.on.join(" "), k.kun.join(" "), romaji.join(" "), contoh.join(" ")]
      .join(" ").toLowerCase();
    return k;
  }

  function mulai() {
    Promise.all(SUMBER.map(ambilJson)).then(function (berkas) {
      berkas.forEach(function (b) {
        Object.keys(b.kategori || {}).forEach(function (id) { namaKategori[id] = b.kategori[id]; });
        (b.kanji || []).forEach(function (k) { semua.push(siapkan(k)); });
      });

      var html = '<option value="">Semua kategori</option>';
      Object.keys(namaKategori).forEach(function (id) {
        html += '<option value="' + esc(id) + '">' + esc(namaKategori[id]) + "</option>";
      });
      el.kategori.innerHTML = html;

      terapkan();
    }).catch(function (err) {
      el.jumlah.textContent = "";
      pesan("GALAT: " + err.message + ". Buka lewat preview index.html lalu menu Kanji (bukan langsung dari pages/).", true);
    });
  }

  /* ---------- Peristiwa ---------- */
  var tunda = null;
  el.cari.addEventListener("input", function () {
    clearTimeout(tunda);
    tunda = setTimeout(terapkan, 150);
  });
  el.kategori.addEventListener("change", terapkan);

  el.grid.addEventListener("click", function (e) {
    var kotak = e.target.closest(".kanji-kotak");
    if (kotak) { bukaDetail(kotak.getAttribute("data-id")); }
  });
  el.dContoh.addEventListener("click", function (e) {
    var tombol = e.target.closest(".kanji-suara");
    if (tombol) { ucapkan(tombol.getAttribute("data-kana")); }
  });
  el.tutup.addEventListener("click", tutupDetail);
  el.overlay.addEventListener("click", tutupDetail);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !el.detail.hidden) { tutupDetail(); }
  });

  if ("speechSynthesis" in window) {
    pilihSuara();
    window.speechSynthesis.onvoiceschanged = pilihSuara;
  }

  mulai();
})();