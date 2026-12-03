# Nihongo Lab

Website belajar bahasa Jepang dengan antarmuka Bahasa Indonesia. Dibuat dari nol dengan HTML, CSS, dan JavaScript biasa (tanpa framework), ringan, dan dirancang untuk dibuka di HP.

## Fitur

| Fitur | Isi |
|---|---|
| Dashboard | Target belajar harian, hari beruntun (streak), jumlah materi dikuasai, akurasi |
| Hiragana | 104 huruf (dasar, dakuten, kombinasi), detail huruf, suara |
| Katakana | 119 huruf (dasar, dakuten, kombinasi, serapan), detail huruf, suara |
| Kuis Kana | 10 soal pilihan ganda untuk Hiragana atau Katakana |
| Vocabulary | 68 kata JLPT N5, pencarian, filter level dan kategori, suara |
| Kanji | 47 kanji N5 dengan bacaan on/kun, arti, jumlah goresan, dan contoh kata |
| Grammar | 19 pola tata bahasa N5 dengan penjelasan dan contoh kalimat |
| Kuis JLPT | Mode Latihan dan Simulasi ujian, soal dibuat otomatis dari data belajar, ada pembahasan |
| Progres | Grafik 7 hari, materi dikuasai, daftar materi yang perlu diulang |

Level N4 sampai N1 akan ditambahkan bertahap.

## Teknologi

- HTML5, CSS3, JavaScript (tanpa library)
- Data belajar: berkas JSON
- Progres belajar: LocalStorage di peramban masing-masing pengguna
- Suara: Web Speech API bawaan peramban (butuh suara bahasa Jepang di perangkat)
- Website statis: tanpa server, tanpa database, tanpa API berbayar

## Struktur folder

```
nihongo-lab/
├── index.html        Dashboard
├── README.md
├── css/              Tampilan (style, nav, kana, kuis, vocab, kanji, grammar, quiz, progress)
├── js/               Logika (storage, app, nav, kana, kuis, vocab, kanji, grammar, quiz, progress)
├── pages/            Halaman materi dan kuis
└── data/             Data belajar (JSON)
```

## Menjalankan di komputer atau HP

Data dimuat dengan `fetch()`, jadi halaman harus dibuka lewat server lokal, bukan dengan membuka berkas langsung (`file://`).

- Di Acode (Android): buka `index.html` di folder utama, lalu jalankan preview. Pindah halaman lewat menu atau link di dalam situs.
- Di komputer: jalankan `python3 -m http.server` di folder proyek, lalu buka `http://localhost:8000`.

## Menambah materi

- Kosakata: tambahkan berkas `data/vocab-n4.json` (dan seterusnya) dengan format yang sama seperti `vocab-n5.json`, lalu ubah `siap` menjadi `true` di `data/vocab-index.json`.
- Kanji dan Grammar: tambahkan berkas data baru, lalu daftarkan namanya pada daftar `SUMBER` di `js/kanji.js`, `js/grammar.js`, `js/quiz.js`, dan `js/progress.js`.

## Catatan

- Progres belajar tersimpan hanya di peramban yang dipakai. Menghapus data situs atau berganti perangkat akan mengosongkan progres.
- Target 60% pada Kuis JLPT adalah patokan belajar di Nihongo Lab, bukan skor resmi JLPT.