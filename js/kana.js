/* ===== Halaman Kana generik (Tahap 4) =====
   Dipakai Hiragana sekarang dan Katakana nanti.
   Sumber data & bahasa suara diatur lewat atribut di #kanaHalaman.
*/
(function () {
  "use strict";

  var halaman = document.getElementById("kanaHalaman");
  if (!halaman) return;

  var sumber = halaman.getAttribute("data-sumber");
  var bahasa = halaman.getAttribute("data-bahasa") || "ja-JP";

  var elTab = document.getElementById("kanaTab");
  var elGrid = document.getElementById("kanaGrid");
  var elGalat = document.getElementById("kanaGalat");
  var elHuruf = document.getElementById("detailHuruf");
  var elRomaji = document.getElementById("detailRomaji");
  var elKet = document.getElementById("detailKet");
  var elSuara = document.getElementById("tombolSuara");

  var data = null;
  var kategoriAktif = 0;
  var kartuTerpilih = null;
  var hurufTerpilih = null;

  function tampilkanGalat(pesan) {
    elGrid.textContent = "";
    elGalat.textContent = pesan;
    elGalat.hidden = false;
  }

  function buatTab() {
    elTab.textContent = "";
    data.kategori.forEach(function (kat, indeks) {
      var tombol = document.createElement("button");
      tombol.type = "button";
      tombol.textContent = kat.nama;
      tombol.setAttribute("role", "tab");
      tombol.addEventListener("click", function () {
        tampilkanKategori(indeks);
      });
      elTab.appendChild(tombol);
    });
  }

  function tandaiTab() {
    var semua = elTab.querySelectorAll("button");
    for (var i = 0; i < semua.length; i++) {
      var aktif = i === kategoriAktif;
      semua[i].classList.toggle("aktif", aktif);
      semua[i].setAttribute("aria-selected", aktif ? "true" : "false");
    }
  }

  function tampilkanKategori(indeks) {
    kategoriAktif = indeks;
    kartuTerpilih = null;
    tandaiTab();
    elGrid.textContent = "";

    var kat = data.kategori[indeks];
    kat.baris.forEach(function (baris) {
      var wadah = document.createElement("div");
      wadah.className = "kana-baris kolom-" + kat.kolom;

      baris.forEach(function (h) {
        var kartu = document.createElement("button");
        kartu.type = "button";
        kartu.className = "kana-kartu";
        kartu.setAttribute("aria-label", h.kana + " dibaca " + h.romaji);

        var spanHuruf = document.createElement("span");
        spanHuruf.className = "kana-huruf";
        spanHuruf.textContent = h.kana;

        var spanRomaji = document.createElement("span");
        spanRomaji.className = "kana-romaji";
        spanRomaji.textContent = h.romaji;

        kartu.appendChild(spanHuruf);
        kartu.appendChild(spanRomaji);
        kartu.addEventListener("click", function () {
          pilih(h, kartu, kat.nama);
        });
        wadah.appendChild(kartu);
      });

      elGrid.appendChild(wadah);
    });
  }

  function pilih(h, kartu, namaKategori) {
    if (kartuTerpilih) kartuTerpilih.classList.remove("terpilih");
    kartu.classList.add("terpilih");
    kartuTerpilih = kartu;
    hurufTerpilih = h;

    elHuruf.textContent = h.kana;
    elRomaji.textContent = h.romaji;
    elKet.textContent = "Kategori: " + namaKategori;
    elSuara.disabled = false;
  }

  function ucapkan() {
    if (!hurufTerpilih) return;
    if (!("speechSynthesis" in window)) {
      elKet.textContent = "Perangkat ini tidak mendukung suara.";
      return;
    }
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(hurufTerpilih.kana);
    u.lang = bahasa;
    u.rate = 0.8;
    window.speechSynthesis.speak(u);
  }

  function muat() {
    fetch(sumber)
      .then(function (r) {
        if (!r.ok) throw new Error("Status " + r.status);
        return r.json();
      })
      .then(function (json) {
        data = json;
        buatTab();
        tampilkanKategori(0);
      })
      .catch(function (e) {
        tampilkanGalat(
          "Data huruf gagal dimuat (" + e.message + "). " +
          "Pastikan file data ada dan halaman dibuka lewat preview Acode."
        );
      });
  }

  elSuara.addEventListener("click", ucapkan);
  muat();
})();