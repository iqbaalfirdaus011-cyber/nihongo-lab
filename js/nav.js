/* ===== Navigasi Nihongo Lab (Tahap 3, disempurnakan Tahap 13) =====
   Atribut di tag <script>:
   data-root  : "" untuk index.html, "../" untuk file di folder pages/
   data-aktif : id menu halaman yang sedang dibuka (contoh: "beranda")
*/
(function () {
  "use strict";

  var skrip = document.currentScript;
  var root = skrip ? skrip.getAttribute("data-root") || "" : "";
  var aktif = skrip ? skrip.getAttribute("data-aktif") || "" : "";

  // siap: true  = halaman sudah ada (jadi link)
  // siap: false = belum ada (tampil "Segera hadir")
  var MENU = [
    { id: "beranda",  nama: "Beranda",    ikon: "🏠", url: "index.html",            siap: true  },
    { id: "hiragana", nama: "Hiragana",   ikon: "あ", url: "pages/hiragana.html",   siap: true  },
    { id: "katakana", nama: "Katakana",   ikon: "ア", url: "pages/katakana.html",   siap: true  },
    { id: "kosakata", nama: "Kosakata",   ikon: "語", url: "pages/vocabulary.html", siap: true  },
    { id: "kanji",    nama: "Kanji",      ikon: "漢", url: "pages/kanji.html",      siap: true  },
    { id: "grammar",  nama: "Grammar",    ikon: "文", url: "pages/grammar.html",    siap: true  },
    { id: "kuis",     nama: "Kuis JLPT",  ikon: "試", url: "pages/quiz.html",       siap: true  },
    { id: "progres",  nama: "Progres",    ikon: "📈", url: "pages/progress.html",   siap: true  }
  ];

  function buatItem(m) {
    if (!m.siap) {
      return (
        '<li><span class="nav-item nonaktif" aria-disabled="true">' +
        '<span class="nav-ikon">' + m.ikon + "</span>" +
        '<span class="nav-label">' + m.nama + "</span>" +
        '<span class="nav-segera">Segera hadir</span></span></li>'
      );
    }
    var kelas = "nav-item" + (m.id === aktif ? " aktif" : "");
    var arus = m.id === aktif ? ' aria-current="page"' : "";
    return (
      '<li><a class="' + kelas + '" href="' + root + m.url + '"' + arus + ">" +
      '<span class="nav-ikon">' + m.ikon + "</span>" +
      '<span class="nav-label">' + m.nama + "</span></a></li>"
    );
  }

  function pasangWarnaBrowser() {
    if (document.querySelector('meta[name="theme-color"]')) return;
    var m = document.createElement("meta");
    m.name = "theme-color";
    m.content = "#faf6ee";
    document.head.appendChild(m);
  }

  function bangun() {
    pasangWarnaBrowser();
    var daftar = MENU.map(buatItem).join("");

    var bar =
      '<header class="nav-bar">' +
      '<a class="nav-logo" href="' + root + 'index.html">NIHONGO LAB</a>' +
      '<button class="nav-tombol" id="navBuka" type="button" ' +
      'aria-label="Buka menu" aria-expanded="false">☰</button>' +
      "</header>";

    var laci =
      '<div class="nav-overlay" id="navOverlay"></div>' +
      '<nav class="nav-laci" id="navLaci" aria-label="Menu utama">' +
      '<div class="nav-laci-kepala"><span>Menu</span>' +
      '<button class="nav-tutup" id="navTutup" type="button" ' +
      'aria-label="Tutup menu">✕</button></div>' +
      '<ul class="nav-daftar">' + daftar + "</ul></nav>";

    document.body.insertAdjacentHTML("afterbegin", bar);
    document.body.insertAdjacentHTML("beforeend", laci);
  }

  function pasangAksi() {
    var tombolBuka = document.getElementById("navBuka");
    var tombolTutup = document.getElementById("navTutup");
    var overlay = document.getElementById("navOverlay");
    var laci = document.getElementById("navLaci");

    function buka() {
      laci.classList.add("buka");
      overlay.classList.add("buka");
      document.body.classList.add("nav-terkunci");
      tombolBuka.setAttribute("aria-expanded", "true");
      tombolTutup.focus();
    }

    function tutup(kembalikanFokus) {
      var sedangBuka = laci.classList.contains("buka");
      laci.classList.remove("buka");
      overlay.classList.remove("buka");
      document.body.classList.remove("nav-terkunci");
      tombolBuka.setAttribute("aria-expanded", "false");
      if (sedangBuka && kembalikanFokus === true) tombolBuka.focus();
    }

    tombolBuka.addEventListener("click", buka);
    tombolTutup.addEventListener("click", function () { tutup(true); });
    overlay.addEventListener("click", function () { tutup(true); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") tutup(true);
    });
    laci.addEventListener("click", function (e) {
      if (e.target.closest("a")) tutup(false);
    });
    // Tombol "kembali" peramban: pastikan menu tidak tersisa terbuka
    window.addEventListener("pageshow", function () { tutup(false); });
  }

  bangun();
  pasangAksi();
})();