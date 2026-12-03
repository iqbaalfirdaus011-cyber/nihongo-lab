/* ===== Kuis Kana (Tahap 6) ===== */
(function () {
  "use strict";

  var JUMLAH_SOAL = 10;
  var SUMBER = {
    hiragana: "../data/hiragana.json",
    katakana: "../data/katakana.json",
    kanji   : "../data/kanji-n5.json"
  };

  var el = {
    siap: document.getElementById("kuisSiap"),
    main: document.getElementById("kuisMain"),
    hasil: document.getElementById("kuisHasil"),
    jenis: document.getElementById("pilihJenis"),
    kategori: document.getElementById("pilihKategori"),
    mulai: document.getElementById("tombolMulai"),
    galat: document.getElementById("kuisGalat"),
    nomor: document.getElementById("kuisNomor"),
    skor: document.getElementById("kuisSkor"),
    huruf: document.getElementById("kuisHuruf"),
    pilihan: document.getElementById("kuisPilihan"),
    umpan: document.getElementById("kuisUmpan"),
    lanjut: document.getElementById("tombolLanjut"),
    hasilAngka: document.getElementById("hasilAngka"),
    hasilTeks: document.getElementById("hasilTeks"),
    ulang: document.getElementById("tombolUlang"),
    pengaturan: document.getElementById("tombolPengaturan")
  };

  var data = null;      // data JSON jenis yang dipilih
  var soal = [];        // daftar soal putaran ini
  var indeks = 0;
  var benar = 0;
  var sudahJawab = false;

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

  function tampilkan(layar) {
    el.siap.hidden = layar !== "siap";
    el.main.hidden = layar !== "main";
    el.hasil.hidden = layar !== "hasil";
  }

  function tampilGalat(pesan) {
    el.galat.textContent = pesan;
    el.galat.hidden = !pesan;
  }

  /* ---- Memuat data ---- */
  function muatJenis(jenis) {
    el.mulai.disabled = true;
    el.kategori.disabled = true;
    el.kategori.innerHTML = "<option>Memuat...</option>";
    tampilGalat("");

    fetch(SUMBER[jenis])
      .then(function (res) {
        if (!res.ok) { throw new Error("Berkas tidak ditemukan (" + res.status + ")"); }
        return res.json();
      })
      .then(function (json) {
        data = json;
        isiKategori();
      })
      .catch(function (err) {
        data = null;
        el.kategori.innerHTML = "<option>Gagal memuat</option>";
        tampilGalat("Data " + jenis + " gagal dimuat: " + err.message +
          ". Pastikan halaman dibuka lewat server preview, bukan file://.");
      });
  }

  function isiKategori() {
    var html = '<option value="semua">Semua huruf</option>';
    data.kategori.forEach(function (k) {
      html += '<option value="' + k.id + '">' + k.nama + "</option>";
    });
    el.kategori.innerHTML = html;
    el.kategori.disabled = false;
    el.mulai.disabled = false;
  }

  /* ---- Menyusun soal ---- */
  function kumpulkanHuruf(idKategori) {
    var hasil = [];
    data.kategori.forEach(function (k) {
      if (idKategori !== "semua" && k.id !== idKategori) { return; }
      k.baris.forEach(function (baris) {
        baris.forEach(function (h) { hasil.push(h); });
      });
    });
    return hasil;
  }

  function buatSoal(kolam) {
    var terpilih = acak(kolam).slice(0, JUMLAH_SOAL);
    return terpilih.map(function (h) {
      var pengecoh = [];
      var dipakai = {};
      dipakai[h.romaji] = true;
      acak(kolam).forEach(function (lain) {
        if (pengecoh.length < 3 && !dipakai[lain.romaji]) {
          dipakai[lain.romaji] = true;
          pengecoh.push(lain.romaji);
        }
      });
      return {
        kunci: (el.jenis.value === "katakana" ? "t:" : "h:") + h.kana,
        kana: h.kana,
        jawaban: h.romaji,
        pilihan: acak(pengecoh.concat([h.romaji]))
      };
    });
  }

  /* ---- Jalannya kuis ---- */
  function mulaiKuis() {
    var kolam = kumpulkanHuruf(el.kategori.value);
    if (kolam.length < 4) {
      tampilGalat("Huruf terlalu sedikit untuk dibuat kuis.");
      return;
    }
    soal = buatSoal(kolam);
    indeks = 0;
    benar = 0;
    tampilkan("main");
    tampilSoal();
  }

  function tampilSoal() {
    var s = soal[indeks];
    sudahJawab = false;
    el.nomor.textContent = "Soal " + (indeks + 1) + " / " + soal.length;
    el.skor.textContent = "Benar: " + benar;
    el.huruf.textContent = s.kana;
    el.umpan.textContent = "";
    el.lanjut.hidden = true;
    el.pilihan.innerHTML = "";

    s.pilihan.forEach(function (romaji) {
      var tombol = document.createElement("button");
      tombol.type = "button";
      tombol.className = "kuis-opsi";
      tombol.textContent = romaji;
      tombol.addEventListener("click", function () { jawab(tombol, romaji); });
      el.pilihan.appendChild(tombol);
    });
  }

  function jawab(tombol, romaji) {
    if (sudahJawab) { return; }
    sudahJawab = true;

    var s = soal[indeks];
    var betul = romaji === s.jawaban;

    Array.prototype.forEach.call(el.pilihan.children, function (t) {
      t.disabled = true;
      if (t.textContent === s.jawaban) { t.classList.add("benar"); }
    });

    if (betul) {
      benar++;
      el.umpan.textContent = "Benar!";
    } else {
      tombol.classList.add("salah");
      el.umpan.textContent = "Salah. Jawabannya: " + s.jawaban;
    }
    el.skor.textContent = "Benar: " + benar;

    // Catat ke progres dashboard (jika storage.js termuat)
        try {
      if (typeof NihongoStorage !== "undefined") { NihongoStorage.catatJawaban(betul, s.kunci); }
    } catch (e) {
      /* abaikan: kuis tetap jalan walau pencatatan gagal */
        }
    
    el.lanjut.textContent = indeks + 1 < soal.length ? "Soal berikutnya" : "Lihat hasil";
    el.lanjut.hidden = false;
  }

  function lanjut() {
    indeks++;
    if (indeks < soal.length) {
      tampilSoal();
    } else {
      tampilHasil();
    }
  }

  function tampilHasil() {
    el.hasilAngka.textContent = benar + " / " + soal.length;
    var persen = benar / soal.length;
    if (persen === 1) {
      el.hasilTeks.textContent = "Sempurna!";
    } else if (persen >= 0.7) {
      el.hasilTeks.textContent = "Bagus, terus berlatih.";
    } else {
      el.hasilTeks.textContent = "Ayo ulangi, pelan-pelan saja.";
    }
    tampilkan("hasil");
  }

  /* ---- Peristiwa ---- */
  el.jenis.addEventListener("change", function () { muatJenis(el.jenis.value); });
  el.mulai.addEventListener("click", mulaiKuis);
  el.lanjut.addEventListener("click", lanjut);
  el.ulang.addEventListener("click", mulaiKuis);
  el.pengaturan.addEventListener("click", function () { tampilkan("siap"); });

  /* ---- Awal: baca ?jenis=... dari alamat ---- */
  var param = new URLSearchParams(window.location.search).get("jenis");
  if (param && SUMBER[param]) { el.jenis.value = param; }
  muatJenis(el.jenis.value);
})();