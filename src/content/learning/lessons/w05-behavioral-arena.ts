import {
  buildAnswer,
  chooseBest,
  compareAnswers,
  h,
  independentPractice,
  note,
  p,
  reflection,
  scenarioChallenge,
  spotMistake,
  ul,
  whatWouldYouSay,
  worldLessons
} from "../builders.js";

export const behavioralArenaLessons = worldLessons("behavioral-arena", [
  {
    title: "Konflik dengan rekan kerja",
    summary:
      "Pertanyaan konflik menguji kedewasaan, bukan keberanian berdebat. Pelajari cara bercerita tentang perbedaan pendapat tanpa menyalahkan pihak lain.",
    estimatedMinutes: 13,
    objectives: [
      "Menceritakan konflik dengan fokus pada masalah, bukan pribadi.",
      "Menunjukkan tindakan yang menjaga hubungan kerja.",
      "Menutup cerita dengan hasil atau kesepakatan yang jelas."
    ],
    materi: [
      p(
        "Pewawancara bertanya tentang konflik karena ingin tahu bagaimana kamu bekerja dengan orang yang berbeda pendapat. Jawaban 'saya tidak pernah konflik' justru membuat pewawancara curiga: apakah kamu menghindari masalah, atau tidak mau mengaku?"
      ),
      p(
        "Konflik di sini tidak harus dramatis. Perbedaan pendapat soal cara kerja, pembagian tugas, atau prioritas sudah cukup untuk menunjukkan caramu menangani perbedaan."
      ),
      note(
        "Fokus pada masalah, bukan orang",
        "Gunakan istilah seperti 'perbedaan pendapat soal prioritas', bukan menyebut rekan sebagai 'yang keras kepala'. Memang terasa lebih aman, tetapi yang lebih penting adalah menjaga netralitas cerita.",
        "tip"
      ),
      h("Struktur cerita konflik"),
      ul(
        "Situasi: apa perbedaan pendapatnya dan mengapa itu penting.",
        "Tindakan: apa yang kamu lakukan untuk memahami sudut pandang lain dan mencari titik temu.",
        "Hasil: kesepakatan, solusi, atau hubungan yang tetap terjaga.",
        "Pembelajaran: apa yang kamu pelajari tentang kerja sama."
      ),
      p(
        "Hindari dua jebakan. Pertama, menjadikan dirimu pahlawan yang selalu benar. Kedua, menjadikan rekan sebagai penjahat. Pewawancara menilai caramu bekerja dengan orang sulit, bukan siapa yang menang."
      ),
      p(
        "Jika konflik belum selesai sampai saat ini, ceritakan kemajuan yang sudah terjadi: kesepakatan sebagian, proses yang sedang berjalan, atau langkah yang kamu tempuh. Kejujuran tentang proses yang belum selesai juga bernilai."
      )
    ],
    concepts: [
      {
        title: "Masalah, bukan pribadi",
        body: "Ceritakan perbedaan pada pekerjaan atau pendekatan, bukan menyerang karakter rekan."
      },
      {
        title: "Memahami sebelum menyelesaikan",
        body: "Tunjukkan usaha memahami sudut pandang lain sebelum mencari solusi."
      },
      {
        title: "Hasil dan hubungan",
        body: "Konflik yang baik diakhiri dengan kesepakatan dan hubungan kerja yang tetap terjaga."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Ceritakan konflik dengan rekan kerja.'",
        answer:
          "Saya pernah bekerja dengan orang yang sangat keras kepala dan tidak mau mendengarkan. Saya sudah menjelaskan berkali-kali tetapi dia tetap bertahan. Akhirnya saya mengalah saja.",
        verdict: "lemah",
        analysis:
          "Menempatkan rekan sebagai pihak yang buruk, tidak menunjukkan usaha mencari titik temu, dan diakhiri dengan menyerah pasif."
      },
      {
        situation: "Pertanyaan: 'Ceritakan konflik dengan rekan kerja.'",
        answer:
          "Saat mengerjakan laporan, saya dan satu rekan berbeda pendapat soal urutan analisis. Ia ingin mulai dari data penjualan, saya ingin dari data pelanggan. Saya meminta kami masing-masing menuliskan alasan dan risiko pilihannya, lalu kami menyepakati analisis pelanggan lebih dulu karena dipakai untuk keputusan minggu itu. Laporan selesai tepat waktu dan kesepakatan metode itu dipakai lagi di laporan berikutnya.",
        verdict: "kuat",
        analysis:
          "Konflik digambarkan sebagai perbedaan pendekatan, tindakan mencari pemahaman bersama jelas, dan hasilnya berupa kesepakatan yang berguna."
      }
    ],
    commonMistakes: [
      {
        mistake: "Mengatakan tidak pernah konflik.",
        impact: "Pewawancara meragukan kejujuran atau kemampuanmu menangani perbedaan.",
        fix: "Gunakan perbedaan pendapat kecil yang nyata dan ceritakan cara menanganinya."
      },
      {
        mistake: "Menyalahkan rekan sepenuhnya.",
        impact: "Pewawancara membayangkan kamu akan menyalahkan rekan di tempat kerja.",
        fix: "Tetap netral dan fokus pada masalah yang dibahas."
      },
      {
        mistake: "Berakhir dengan menyerah atau menghindar.",
        impact: "Menunjukkan kamu tidak bisa menyelesaikan perbedaan.",
        fix: "Tutup dengan kesepakatan, solusi, atau langkah yang kamu tempuh."
      }
    ],
    activities: [
      chooseBest({
        key: "w05-l01-a1",
        instruction: "Pilih jawaban konflik yang paling kuat.",
        question: "Ceritakan bagaimana Anda menangani perbedaan pendapat dengan rekan kerja.",
        options: [
          ["a", "Saya selalu menghindari perdebatan agar suasana tidak rusak.", "Menghindari perbedaan tidak menunjukkan kemampuan menyelesaikan masalah."],
          ["b", "Saya akan melaporkan rekan itu ke atasan agar diputuskan siapa yang benar.", "Langsung melapor tanpa usaha bersama menunjukkan kamu tidak belajar berdiskusi."],
          ["c", "Saat berbeda pendapat soal pembagian tugas, saya mengajak rekan membicarakan beban masing-masing, lalu kami menyepakati pembagian baru yang lebih adil.", "Kuat: fokus masalah, ada dialog, dan hasil berupa kesepakatan."],
          ["d", "Saya mengalah agar tidak dianggap sulit bekerja sama.", "Mengalah tanpa dialog tidak menyelesaikan masalah dan bisa memicu kejengkelan."]
        ],
        correct: "c"
      }),
      compareAnswers({
        key: "w05-l01-a2",
        instruction: "Bandingkan dua cerita konflik, lalu pilih yang lebih meyakinkan.",
        question: "Ceritakan saat Anda menghadapi rekan yang sulit diajak bekerja sama.",
        criteria: [
          "Netral terhadap rekan",
          "Menunjukkan tindakan untuk mencari titik temu",
          "Ada hasil yang jelas"
        ],
        answers: [
          ["a", "Rekan saya sangat malas dan selalu menunda. Saya terpaksa mengerjakan bagiannya. Atasan akhirnya menegurnya.", "Analisis: lemah. Menyerang pribadi rekan dan tidak menunjukkan peran kandidat dalam menyelesaikan masalah."],
          ["b", "Rekan saya sering menunda mengirim data sehingga laporan saya tertunda. Saya menanyakan apa ada kendala, ternyata ia menerima permintaan dari banyak orang sekaligus. Saya lalu membuat satu jadwal permintaan data mingguan agar semua permintaan tercatat dan dikirim sekaligus. Laporan tidak lagi terlambat.", "Analisis: kuat. Netral, menggali penyebab, lalu menemukan solusi yang menguntungkan kedua pihak."],
          ["c", "Saya tidak pernah punya rekan yang sulit diajak bekerja sama.", "Analisis: kurang. Menghindari pertanyaan dan tidak memberi bukti kemampuan."]
        ],
        better: "b",
        explanation:
          "Cerita terkuat bersikap netral tentang rekan, menunjukkan tindakan memahami penyebab, dan menghasilkan perbaikan yang nyata."
      }),
      scenarioChallenge({
        key: "w05-l01-a3",
        instruction: "Pilih respons paling tepat saat rekan marah karena pembagian tugas.",
        scenario:
          "Seorang rekan marah di depan tim karena merasa tugasnya terlalu berat. Suasana menjadi canggung dan beberapa anggota lain diam.",
        options: [
          ["a", "Membela diri di depan tim dan menunjukkan bahwa pembagian sudah disepakati.", "Debat di depan tim memperbesar konflik dan membuat suasana makin tegang.", 20, "Suasana memanas dan rekan makin defensif.", "Pindahkan diskusi ke tempat yang lebih privat."],
          ["b", "Mengajak rekan bicara berdua setelah pertemuan selesai untuk memahami keberatan dan mencari penyesuaian.", "Tepat. Meredakan ketegangan di depan tim dan menangani akar masalah secara pribadi.", 100, "Rekan merasa didengar dan tim tetap fokus.", "Pendekatan pribadi dan tenang menunjukkan kedewasaan."],
          ["c", "Diam dan menunggu masalah selesai sendiri.", "Menghindari masalah saat konflik terbuka membuat suasana tim tidak nyaman lebih lama.", 30, "Ketegangan berlarut dan tim kehilangan kepercayaan.", "Akui ketegangan lalu ajak bicara secara pribadi."],
          ["d", "Menyarankan atasan langsung mengubah pembagian tugas.", "Melibatkan atasan tanpa dialog bisa terasa mengadu dan merusak hubungan kerja.", 30, "Rekan merasa tidak dihargai dan konflik makin membesar.", "Coba selesaikan berdua terlebih dulu."]
        ],
        explanation:
          "Saat konflik terjadi di depan umum, langkah terbaik adalah menenangkan situasi dan memindahkan diskusi ke tempat privat agar akar masalah bisa ditemukan tanpa mempermalukan siapa pun."
      })
    ],
    summaryPoints: [
      "Ceritakan konflik sebagai perbedaan pendapat, bukan penilaian karakter rekan.",
      "Tunjukkan usaha memahami sudut pandang lain sebelum mencari solusi.",
      "Akhiri dengan kesepakatan atau langkah nyata dan hubungan yang terjaga."
    ],
    application: {
      challenge:
        "Tulis ulang satu konflik nyata dengan dua aturan: tidak menyebut karakter rekan dan ada hasil yang jelas di akhir.",
      reflection:
        "Apa yang berubah dari sudut pandangmu setelah kamu memahami alasan rekan?"
    }
  },

  {
    title: "Kegagalan dan pembelajaran",
    summary:
      "Pertanyaan tentang kegagalan menguji kejujuran dan kemampuan belajar. Pelajari memilih kegagalan yang tepat dan menceritakannya tanpa merendahkan diri.",
    estimatedMinutes: 12,
    objectives: [
      "Memilih kegagalan yang nyata namun tidak menggugurkan posisi.",
      "Menceritakan tanggung jawab atas kegagalan tanpa defensif.",
      "Menunjukkan perbaikan yang sudah dilakukan dan hasilnya."
    ],
    materi: [
      p(
        "Pertanyaan 'apa kegagalan terbesar Anda' bukan jebakan untuk menjatuhkanmu. Pewawancara ingin tahu apakah kamu bisa mengakui kesalahan, belajar, dan berubah."
      ),
      p(
        "Kandidat sering memilih dua kesalahan: jawaban pura-pura seperti 'saya terlalu perfeksionis', atau kegagalan yang terlalu berisiko seperti 'saya lupa bayar pajak perusahaan'. Keduanya merugikan."
      ),
      h("Kegagalan yang tepat"),
      ul(
        "Nyata dan pernah terjadi, bukan karangan.",
        "Ada unsur tanggung jawab pribadi, bukan sepenuhnya kesalahan orang lain atau keadaan.",
        "Tidak langsung menggugurkan syarat utama posisi.",
        "Sudah ada perbaikan yang jelas dan hasilnya terlihat."
      ),
      p(
        "Ceritakan dengan struktur STAR, tetapi bagian Result diisi dengan pembelajaran dan perubahan perilaku. Misalnya: 'Sejak itu saya selalu menanyakan ulang kebutuhan sebelum memulai pekerjaan.'"
      ),
      note(
        "Akui dulu, jelaskan kemudian",
        "Kalau kamu langsung memberi alasan sebelum mengakui kegagalan, pewawancara mendengar pembelaan. Akui dulu dalam satu kalimat, baru jelaskan konteks dan tindakan perbaikanmu.",
        "warning"
      ),
      p(
        "Hindari kata-kata yang mengerdilkan diri seperti 'saya orangnya ceroboh' atau 'saya memang tidak becus'. Merendahkan diri bukan bentuk kejujuran yang membantu; yang dinilai adalah tanggung jawab dan perbaikan."
      ),
      p(
        "Jika kegagalannya berdampak pada orang lain, sebutkan dampaknya dengan jujur dan bagaimana kamu peduli untuk memperbaikinya. Ini menunjukkan kesadaran sosial."
      )
    ],
    concepts: [
      {
        title: "Kegagalan yang aman diceritakan",
        body: "Nyata, ada tanggung jawab pribadi, tidak menggugurkan syarat utama posisi, dan sudah diperbaiki."
      },
      {
        title: "Akui lalu jelaskan",
        body: "Mulai dengan pengakuan langsung, baru berikan konteks dan tindakan perbaikan."
      },
      {
        title: "Perubahan yang terbukti",
        body: "Pembelajaran harus terlihat dari perilaku baru dan hasil setelahnya."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Ceritakan kegagalan terbesar Anda.'",
        answer:
          "Saya pernah gagal dalam sebuah proyek karena tim tidak kompak dan waktu kurang. Saya belajar bahwa tim harus lebih solid.",
        verdict: "lemah",
        analysis:
          "Menyalahkan keadaan dan tim tanpa tanggung jawab pribadi. Pembelajarannya juga kosong dan tidak mengubah perilaku."
      },
      {
        situation: "Pertanyaan: 'Ceritakan kegagalan terbesar Anda.'",
        answer:
          "Saya diminta merancang panduan organisasi dan saya mengerjakannya sendiri tanpa bertanya kepada pengguna, sehingga panduannya tidak sesuai kebiasaan mereka dan harus direvisi. Saya mengakui hal itu ke ketua, lalu mewawancarai tiga anggota pengguna, dan revisi selesai dalam seminggu. Sekarang saya selalu mengecek kebutuhan pengguna sebelum mulai bekerja.",
        verdict: "kuat",
        analysis:
          "Kegagalan nyata, tanggung jawab pribadi jelas, dampak diakui, perbaikan konkret, dan pembelajaran berupa perubahan perilaku permanen."
      }
    ],
    commonMistakes: [
      {
        mistake: "Menyalahkan keadaan atau rekan.",
        impact: "Menunjukkan kurang tanggung jawab dan kemampuan belajar.",
        fix: "Ambil bagian tanggung jawabmu, sekecil apa pun peranmu dalam kegagalan."
      },
      {
        mistake: "Memilih kegagalan yang melanggar syarat utama posisi.",
        impact: "Pewawancara langsung menyimpulkan ketidakcocokan.",
        fix: "Pilih kegagalan yang tidak bertentangan dengan tugas inti posisi."
      },
      {
        mistake: "Merendahkan diri berlebihan.",
        impact: "Pewawancara kehilangan kepercayaan pada kemampuanmu.",
        fix: "Sampaikan kegagalan dengan tenang dan fokus pada perbaikan."
      }
    ],
    activities: [
      spotMistake({
        key: "w05-l02-a1",
        instruction: "Tandai semua masalah pada jawaban kegagalan berikut.",
        scenario:
          "Kandidat menjawab: 'Saya memang orang yang agak ceroboh, pernah saya salah mengirim laporan. Sebenarnya itu karena rekan saya yang memberi data terlambat, dan atasan kurang jelas memberi instruksi. Tapi ya sudah, saya mengakui saja.'",
        options: [
          ["a", "Merendahkan diri berlebihan.", "Benar. 'Saya memang orang yang agak ceroboh' bukan pengakuan yang membangun."],
          ["b", "Menyalahkan rekan dan atasan.", "Benar. Komentar tentang rekan dan atasan mengalihkan tanggung jawab."],
          ["c", "Mengakui dengan setengah hati.", "Benar. 'Ya sudah, saya mengakui saja' terdengar tidak tulus."],
          ["d", "Tidak menyebutkan perbaikan yang dilakukan.", "Benar. Tidak ada tindakan perbaikan atau pembelajaran yang disebutkan."],
          ["e", "Menyebut jenis kesalahannya secara konkret.", "Salah. Menyebut kesalahan konkret (salah mengirim laporan) justru baik."]
        ],
        correct: ["a", "b", "c", "d"]
      }),
      buildAnswer({
        key: "w05-l02-a2",
        instruction: "Susun cerita kegagalan berikut menjadi urutan yang benar.",
        scenario: "Kandidat adalah admin di sebuah toko daring. Suatu ketika ia salah memasang harga promo.",
        parts: [
          ["a", "Saya mengakui kesalahan ke atasan, menghubungi pelanggan yang terdampak untuk menjelaskan, dan menyusun daftar periksa sebelum jadwal promo dipublikasikan."],
          ["b", "Saya ditugaskan menjadwalkan harga promo di halaman toko."],
          ["c", "Sejak itu, pengecekan dua orang selalu dilakukan sebelum promo terbit dan tidak ada lagi kesalahan harga."],
          ["d", "Saat mengunggah jadwal promo, saya salah memasang harga satu produk sehingga beberapa pesanan masuk dengan harga jauh di bawah semestinya."]
        ],
        order: ["b", "d", "a", "c"],
        explanation:
          "Urutan: tugas (Task), kegagalan (Situation), tindakan perbaikan (Action), dan hasil setelah perbaikan (Result). Kegagalan sendiri harus diakui sebelum menjelaskan perbaikannya."
      }),
      reflection({
        key: "w05-l02-a3",
        instruction: "Jawab pertanyaan refleksi berikut.",
        questions: [
          ["q1", "Pilih satu kegagalan nyata yang aman diceritakan untuk posisi incaranmu. Mengapa kegagalan itu tidak menggugurkan syarat utama posisi?"],
          ["q2", "Apa perilaku baru yang kamu lakukan setelah kegagalan tersebut, dan apa buktinya bahwa perilaku itu bertahan?"]
        ]
      })
    ],
    summaryPoints: [
      "Pilih kegagalan nyata yang tidak bertentangan dengan syarat utama posisi.",
      "Akui tanggung jawab pribadi lebih dulu, baru jelaskan konteks dan perbaikan.",
      "Tutup dengan pembelajaran yang terbukti lewat perubahan perilaku."
    ],
    application: {
      challenge:
        "Tulis cerita kegagalan singkat empat kalimat: tugas, kegagalan, perbaikan, bukti perubahan.",
      reflection:
        "Apakah kamu masih merasa tidak nyaman menceritakan kegagalan itu? Apa yang bisa membuatmu lebih tenang?"
    }
  },

  {
    title: "Kerja sama tim dan peran yang jelas",
    summary:
      "Pertanyaan kerja sama tim menguji kesadaran tentang peranmu. Pelajari cara menunjukkan kontribusi tanpa mengambil kredit tim dan tanpa tenggelam di antara orang lain.",
    estimatedMinutes: 13,
    objectives: [
      "Menjelaskan peran pribadimu dalam kerja sama tim secara jujur.",
      "Menunjukkan kemampuan berkolaborasi dan berbagi tanggung jawab.",
      "Menghindari klaim berlebihan dan cerita tanpa peran."
    ],
    materi: [
      p(
        "Pewawancara bertanya tentang kerja sama tim untuk melihat apakah kamu bisa bekerja dengan orang lain tanpa menimbulkan gesekan, dan apakah kamu sadar akan peranmu."
      ),
      p(
        "Ada dua kesalahan besar dalam cerita tim. Pertama, cerita tanpa peran: semuanya 'kami', sehingga kontribusimu tidak terlihat. Kedua, cerita dengan peran berlebihan: semua keberhasilan menjadi milikmu, sehingga terkesan tidak jujur."
      ),
      h("Menceritakan peranmu dengan jelas"),
      ul(
        "Sebut komposisi tim dan tujuan bersama dalam satu kalimat.",
        "Nyatakan peran spesifikmu dengan jujur.",
        "Ceritakan satu atau dua tindakan yang menunjukkan kolaborasi, misalnya membantu, mengoordinasi, atau berkompromi.",
        "Tutup dengan hasil bersama dan bagian yang kamu banggakan dari prosesnya."
      ),
      note(
        "Kolaborasi bisa berupa hal sederhana",
        "Membantu rekan yang kewalahan, mengulang penjelasan, atau menyesuaikan cara kerjamu demi tenggat bersama adalah contoh kolaborasi yang sah. Tidak harus berupa memimpin rapat.",
        "tip"
      ),
      p(
        "Jika kamu memiliki peran koordinasi, sebutkan caramu mengoordinasi, misalnya menyusun jadwal atau memfasilitasi diskusi. Jangan menyebut dirimu pemimpin tim jika kenyataannya kamu anggota yang rajin."
      ),
      p(
        "Cerita kerja sama yang baik juga memperlihatkan sikap saat pendapatmu tidak dipakai. Misalnya, 'usulan saya tidak dipilih, tetapi saya tetap membantu menjalankan keputusan bersama sebaik mungkin.' Ini menunjukkan kedewasaan tim."
      )
    ],
    concepts: [
      {
        title: "Peran jelas",
        body: "Nyatakan komposisi tim, tujuan bersama, dan peran pribadimu secara jujur."
      },
      {
        title: "Kolaborasi nyata",
        body: "Tunjukkan tindakan yang membantu tim mencapai hasil bersama."
      },
      {
        title: "Sikap saat berbeda pendapat",
        body: "Tetap mendukung keputusan bersama menunjukkan kedewasaan tim."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Ceritakan pengalaman kerja sama tim Anda.'",
        answer:
          "Kami mengerjakan proyek bersama dan semuanya berjalan lancar. Kami semua kompak dan saling membantu sehingga proyek selesai tepat waktu.",
        verdict: "lemah",
        analysis:
          "Tidak ada peran pribadi, tindakan spesifik, atau tantangan yang dihadapi. Cerita ini tidak memberi bukti apa pun tentang cara kerjamu."
      },
      {
        situation: "Pertanyaan: 'Ceritakan pengalaman kerja sama tim Anda.'",
        answer:
          "Dalam tim lima orang untuk proyek media sosial kampus, saya ditugaskan menulis konten. Saat dua anggota kesulitan mencari ide, saya mengajak mereka brainstorming dan mengatur pembagian konten mingguan agar tidak ada yang kewalahan. Konten kami terbit konsisten selama enam minggu dan dua anggota mulai terbiasa bekerja dengan tenggat.",
        verdict: "kuat",
        analysis:
          "Peran jelas, tindakan kolaborasi spesifik, dan hasil bermanfaat bagi tim. Tidak mengambil kredit untuk keseluruhan proyek."
      }
    ],
    commonMistakes: [
      {
        mistake: "Semua 'kami' tanpa peran pribadi.",
        impact: "Pewawancara tidak bisa menilai kontribusimu.",
        fix: "Sebut peranmu dengan jelas dan satu atau dua tindakan pribadi."
      },
      {
        mistake: "Mengklaim keberhasilan tim sebagai milik sendiri.",
        impact: "Terkesan tidak jujur dan pertanyaan lanjutan akan membongkarnya.",
        fix: "Hormati kontribusi tim, lalu tonjolkan bagianmu secara proporsional."
      },
      {
        mistake: "Menyebut diri pemimpin padahal hanya anggota.",
        impact: "Kredibilitasmu turun saat pewawancara menggali detail.",
        fix: "Gunakan istilah peran yang sesuai kenyataan."
      }
    ],
    activities: [
      chooseBest({
        key: "w05-l03-a1",
        instruction: "Pilih cerita kerja sama tim yang paling kuat.",
        question: "Ceritakan pengalaman kerja sama tim yang paling berkesan.",
        options: [
          ["a", "Kami semua kompak dan saling pengertian sehingga pekerjaan selesai cepat.", "Tidak ada peran pribadi dan tidak ada tindakan spesifik."],
          ["b", "Saya memimpin lima orang dan membuat proyek berhasil karena ide-ide saya.", "Mengambil kredit berlebihan dan tidak menunjukkan kolaborasi."],
          ["c", "Saat salah satu anggota tim kami kesulitan menyelesaikan bagiannya, saya menawarkan bantuan setelah selesai tugas saya, lalu kami menyesuaikan tenggat bersama sehingga proyek selesai tepat waktu.", "Kuat: peran jelas, tindakan kolaboratif spesifik, dan hasil bersama."],
          ["d", "Saya selalu mengerjakan bagian saya sendiri dan tidak pernah mengganggu anggota lain.", "Menunjukkan kerja individu, bukan kolaborasi."]
        ],
        correct: "c"
      }),
      spotMistake({
        key: "w05-l03-a2",
        instruction: "Tandai semua masalah pada cerita tim berikut.",
        scenario:
          "Kandidat berkata: 'Waktu proyek kelompok, saya yang paling berperan. Anggota lain tidak banyak membantu, jadi saya kerjakan semuanya sendiri. Untungnya nilai kami bagus karena saya.'",
        options: [
          ["a", "Mengambil kredit berlebihan.", "Benar. Menyatakan dirinya paling berperan dan mengesampingkan tim."],
          ["b", "Merendahkan anggota tim lain.", "Benar. Menganggap anggota lain tidak membantu tanpa menjelaskan tindakan kolaborasi."],
          ["c", "Tidak menunjukkan kemampuan bekerja sama.", "Benar. Mengerjakan semuanya sendiri bukan contoh kolaborasi."],
          ["d", "Menyebut hasil akhir berupa nilai.", "Salah. Menyebut hasil akhir adalah hal yang baik."],
          ["e", "Tidak menyebut peran spesifik yang menunjukkan kolaborasi.", "Benar. Perannya hanya 'mengerjakan semuanya', tanpa tindakan kolaboratif."]
        ],
        correct: ["a", "b", "c", "e"]
      }),
      independentPractice({
        key: "w05-l03-a3",
        instruction: "Tulis cerita kerja sama tim dengan peran pribadimu yang jujur dan satu tindakan kolaborasi spesifik.",
        scenario: "Gunakan pengalaman nyata, bisa dari organisasi, proyek kuliah, magang, atau pekerjaan lepas.",
        guide: [
          "Sebut komposisi tim dan tujuan bersama dalam satu kalimat.",
          "Nyatakan peranmu secara jujur.",
          "Ceritakan satu tindakan kolaborasi: membantu, mengoordinasi, atau berkompromi.",
          "Sebut hasil bersama dan pembelajaranmu."
        ],
        rubric: [
          ["Peran jujur", "Peran yang disebut sesuai kenyataan."],
          ["Tindakan kolaboratif", "Ada tindakan spesifik yang membantu tim."],
          ["Tidak mengambil kredit berlebihan", "Kontribusi tim diakui."],
          ["Hasil bersama jelas", "Ada hasil yang bisa diamati."]
        ],
        modelAnswer:
          "Dalam proyek akhir semester, tim kami berjumlah empat orang dan harus menyelesaikan laporan penelitian dalam empat minggu. Saya bertanggung jawab mengolah data survei. Saat satu anggota kesulitan menganalisis data kualitatif, saya membagi waktu satu sore untuk membantunya menyusun tema, lalu kami mendiskusikan hasilnya bersama. Laporan selesai dua hari lebih awal dan pembagian tugas kami menjadi lebih seimbang di proyek berikutnya.",
        minChars: 160
      })
    ],
    summaryPoints: [
      "Nyatakan peran pribadimu dengan jujur dalam cerita tim.",
      "Tunjukkan satu atau dua tindakan kolaborasi yang spesifik.",
      "Hormati kontribusi tim dan tutup dengan hasil bersama."
    ],
    application: {
      challenge:
        "Tulis cerita tim dalam empat kalimat: komposisi dan tujuan, peranmu, tindakan kolaborasi, hasil.",
      reflection:
        "Apakah ceritamu seimbang antara kontribusi pribadi dan pengakuan terhadap tim?"
    }
  },

  {
    title: "Menerima kritik dan umpan balik",
    summary:
      "Pertanyaan tentang kritik menguji apakah kamu bisa tumbuh dari masukan. Pelajari cara menceritakan kritik yang pernah kamu terima dan bagaimana kamu menanggapinya.",
    estimatedMinutes: 12,
    objectives: [
      "Menceritakan kritik yang spesifik dan bagaimana kamu menanggapinya.",
      "Menunjukkan sikap terbuka tanpa menjadi pasif.",
      "Membedakan menerima kritik dan menuruti semua permintaan."
    ],
    materi: [
      p(
        "Pewawancara bertanya tentang kritik untuk melihat apakah kamu bisa menerima masukan tanpa defensif. Di tempat kerja, kamu akan sering menerima koreksi dari atasan, rekan, atau pelanggan."
      ),
      p(
        "Ceritakan kritik yang nyata dan spesifik. Kritik yang terlalu umum seperti 'saya pernah dikritik karena kurang teliti' sulit dinilai karena tidak menunjukkan bagaimana kamu menanggapinya."
      ),
      h("Menanggapi kritik dengan matang"),
      ul(
        "Dengarkan sampai selesai tanpa langsung membela diri.",
        "Tanyakan bagian mana yang perlu diperbaiki agar kamu paham.",
        "Pisahkan kritik atas pekerjaan dari penilaian atas dirimu.",
        "Lakukan perbaikan, lalu minta umpan balik lanjutan."
      ),
      note(
        "Menerima bukan berarti selalu menuruti",
        "Jika ada perbedaan pendapat, kamu boleh menjelaskan alasanmu dengan sopan. Yang penting keputusan akhir dihormati dan kritik tetap dipertimbangkan.",
        "tip"
      ),
      p(
        "Jika kamu pernah menerima kritik yang ternyata salah sasaran, kamu boleh menceritakannya. Namun fokusnya tetap pada cara kamu menanggapinya dengan tenang dan memastikan pemahaman bersama."
      ),
      p(
        "Hindari cerita yang menjadikan pemberi kritik sebagai pihak yang tidak masuk akal. Pewawancara yang juga bisa memberi kritik perlu merasa aman bahwa kamu tidak akan membencinya."
      )
    ],
    concepts: [
      {
        title: "Kritik spesifik",
        body: "Pilih kritik yang jelas isinya agar bisa menunjukkan cara kamu menanggapinya."
      },
      {
        title: "Dengar, tanya, perbaiki",
        body: "Dengarkan tanpa defensif, tanyakan detail, lalu lakukan perbaikan yang nyata."
      },
      {
        title: "Pisahkan pekerjaan dan diri",
        body: "Kritik atas hasil kerja bukan serangan pribadi; ini memudahkanmu menerima masukan."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Kapan terakhir kali Anda menerima kritik?'",
        answer:
          "Saya pernah dikritik atasan karena laporan saya kurang rapi. Awalnya saya kesal karena menurut saya sudah benar. Tapi ya sudah, saya terima saja.",
        verdict: "lemah",
        analysis:
          "Menunjukkan sikap pasif dan sedikit dendam. Tidak ada tindakan perbaikan atau pembelajaran."
      },
      {
        situation: "Pertanyaan: 'Kapan terakhir kali Anda menerima kritik?'",
        answer:
          "Atasan saya menilai laporan saya terlalu panjang dan sulit dibaca direksi. Saya bertanya bagian mana yang paling membingungkan, lalu saya belajar menaruh kesimpulan di awal dan memindahkan detail ke lampiran. Setelah itu laporan saya tidak perlu direvisi dan format itu saya pakai untuk laporan berikutnya.",
        verdict: "kuat",
        analysis:
          "Kritik spesifik, tanggapan terbuka dengan bertanya detail, tindakan perbaikan konkret, dan hasil yang terlihat."
      }
    ],
    commonMistakes: [
      {
        mistake: "Langsung membela diri.",
        impact: "Terlihat defensif dan tidak mau belajar.",
        fix: "Dengarkan sampai selesai dan tanyakan detail sebelum menanggapi."
      },
      {
        mistake: "Menganggap kritik sebagai serangan pribadi.",
        impact: "Sulit menerima masukan dan hubungan kerja terganggu.",
        fix: "Pisahkan penilaian atas pekerjaan dari penilaian atas dirimu."
      },
      {
        mistake: "Menerima tanpa tindakan.",
        impact: "Kritik terasa kosong dan pewawancara meragukan komitmen belajarmu.",
        fix: "Tunjukkan perbaikan yang kamu lakukan dan hasilnya."
      }
    ],
    activities: [
      whatWouldYouSay({
        key: "w05-l04-a1",
        instruction: "Pilih respons paling tepat saat kamu menerima kritik langsung.",
        scenario:
          "Atasanmu memberikan catatan di depan tim: 'Laporanmu bulan ini tidak sesuai format yang diminta. Tolong perbaiki.'",
        options: [
          ["a", "Menjelaskan di depan tim bahwa formatnya sudah sesuai permintaan sebelumnya.", "Membela diri di depan tim mempermalukan atasan dan membuatmu terlihat defensif.", 20, "Suasana rapat memburuk dan atasan makin tegas.", "Terima catatan di depan tim, klarifikasi secara pribadi bila perlu."],
          ["b", "Mengiyakan lalu segera menghubungi atasan setelah rapat untuk menanyakan bagian mana yang tidak sesuai dan kapan batas perbaikannya.", "Paling tepat. Profesional di depan tim, lalu aktif mencari detail dan batas waktu perbaikan.", 100, "Atasan menghargai sikapmu dan memberi arahan yang jelas.", "Menerima lalu bertanya detail adalah bentuk tanggung jawab."],
          ["c", "Diam dan mengerjakan ulang tanpa bertanya agar cepat selesai.", "Bisa jadi jawaban salah karena tidak tahu format mana yang diminta; berisiko mengulang kesalahan.", 40, "Perbaikan mungkin salah sasaran dan waktu terbuang.", "Tanyakan detail terlebih dulu agar perbaikan tepat."],
          ["d", "Mengatakan bahwa semua anggota tim juga salah format.", "Mengalihkan kesalahan ke orang lain terlihat tidak bertanggung jawab.", 0, "Pewawancara/atasan menilai kamu tidak mau disalahkan.", "Fokus pada perbaikan bagianmu sendiri."]
        ],
        explanation:
          "Saat dikritik di depan orang lain, terima dengan tenang, lalu paling tepat menanyakan detail dan batas waktu di tempat yang lebih pribadi. Ini menunjukkan sikap profesional dan tanggung jawab."
      }),
      chooseBest({
        key: "w05-l04-a2",
        instruction: "Pilih jawaban yang paling tepat tentang menghadapi umpan balik yang tampak tidak adil.",
        question: "Bagaimana Anda menanggapi kritik yang menurut Anda tidak tepat?",
        options: [
          ["a", "Menerimanya tanpa membantah agar tidak dianggap sulit.", "Pasif; tidak menunjukkan kemampuan berdiskusi atau memastikan pemahaman bersama."],
          ["b", "Menjelaskan alasanmu dengan tenang secara pribadi dan meminta masukan tentang bagian mana yang perlu diperbaiki.", "Tepat: menghormati pemberi kritik sambil mempertahankan pemahaman yang benar."],
          ["c", "Mengabaikan kritik karena kamu lebih tahu pekerjaanmu.", "Arogan dan menutup kesempatan belajar."],
          ["d", "Membicarakan ketidakadilan itu dengan rekan lain.", "Menyebarkan keluhan tidak menyelesaikan masalah dan merusak kepercayaan."]
        ],
        correct: "b"
      }),
      reflection({
        key: "w05-l04-a3",
        instruction: "Jawab pertanyaan refleksi berikut.",
        questions: [
          ["q1", "Ingat kritik terakhir yang kamu terima. Apa reaksi pertamamu, dan apa yang akan kamu lakukan berbeda sekarang?"],
          ["q2", "Kritik apa yang paling sulit kamu terima? Mengapa kritik itu terasa menyakitkan?"]
        ]
      })
    ],
    summaryPoints: [
      "Pilih kritik yang spesifik agar bisa menunjukkan cara menanggapinya.",
      "Dengarkan tanpa defensif, tanyakan detail, lalu perbaiki.",
      "Pisahkan kritik atas pekerjaan dari penilaian atas dirimu."
    ],
    application: {
      challenge:
        "Minta satu orang yang kamu percaya memberi satu kritik tentang caramu bekerja, lalu tanyakan detailnya.",
      reflection:
        "Bagaimana kamu menanggapinya? Apakah ada perbaikan yang bisa langsung kamu lakukan?"
    }
  },

  {
    title: "Tekanan, tenggat, dan tanggung jawab",
    summary:
      "Pertanyaan tentang tekanan menguji cara kamu tetap bekerja efektif dan menjaga orang lain. Pelajari cara menunjukkan ketenangan di bawah tekanan dengan bukti nyata.",
    estimatedMinutes: 13,
    objectives: [
      "Menceritakan situasi bertekanan dengan tindakan yang terorganisir.",
      "Menunjukkan cara menjaga kualitas saat waktu terbatas.",
      "Menghindari klaim tahan tekanan tanpa bukti."
    ],
    materi: [
      p(
        "Hampir semua pekerjaan memiliki momen bertekanan: tenggat, perubahan permintaan mendadak, atau banyak tugas bertabrakan. Pewawancara ingin tahu bagaimana kamu bekerja saat tekanan itu datang."
      ),
      p(
        "Jawaban 'saya orang yang tahan tekanan' tidak cukup. Pewawancara ingin mendengar bagaimana tekanan itu terlihat, apa yang kamu lakukan, dan bagaimana hasilnya."
      ),
      h("Ciri cerita tekanan yang kuat"),
      ul(
        "Tekanan nyata dan spesifik: tenggat dipotong, dua tugas bertabrakan, atau satu rekan berhalangan.",
        "Tindakan terorganisir: memetakan tugas, menetapkan prioritas, berkomunikasi, dan menjaga kualitas.",
        "Hasil: pekerjaan selesai, risiko berkurang, atau kualitas terjaga.",
        "Pembelajaran: cara kamu menjaga diri agar tidak kewalahan."
      ),
      note(
        "Tekanan bukan berarti bekerja tanpa henti",
        "Jawaban yang baik menunjukkan cara kerja cerdas, bukan hanya rela lembur. Pewawancara juga mencari orang yang dapat dipercaya tidak kehabisan tenaga.",
        "tip"
      ),
      p(
        "Jika kamu menghadapi tenggat yang tidak realistis, ceritakan bagaimana kamu berkomunikasi untuk menegosiasikan prioritas atau meminta dukungan. Ini menunjukkan tanggung jawab, bukan keluhan."
      ),
      p(
        "Hindari cerita yang menunjukkan kamu mengorbankan semua hal. Contohnya 'saya tidak tidur tiga hari' tanpa menjelaskan cara mengatur pekerjaan, justru menimbulkan kekhawatiran tentang cara kerjamu."
      )
    ],
    concepts: [
      {
        title: "Tekanan perlu bukti",
        body: "Ceritakan tekanan yang nyata, tindakan terorganisir, dan hasilnya."
      },
      {
        title: "Prioritas dan komunikasi",
        body: "Menilai tugas berdasarkan dampak dan mengabari pemangku kepentingan adalah inti kerja di bawah tekanan."
      },
      {
        title: "Kerja cerdas",
        body: "Tunjukkan cara menjaga kualitas tanpa mengorbankan kesehatan secara terus-menerus."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Bagaimana Anda bekerja di bawah tekanan?'",
        answer:
          "Saya orang yang sangat tahan tekanan. Walaupun banyak tugas, saya selalu bisa menyelesaikannya karena saya pekerja keras dan tidak takut lembur.",
        verdict: "lemah",
        analysis:
          "Klaim tanpa bukti dan tanpa menjelaskan cara kerja. Lembur bukan strategi yang meyakinkan bagi pewawancara."
      },
      {
        situation: "Pertanyaan: 'Bagaimana Anda bekerja di bawah tekanan?'",
        answer:
          "Saat dua laporan harus selesai di minggu yang sama dan satu rekan berhalangan, saya menulis daftar tugas, menilai mana yang dipakai rapat lebih dulu, lalu memberi tahu atasan bahwa laporan kedua akan selesai satu hari lebih lambat. Saya juga meminta bantuan satu rekan untuk bagian data. Laporan pertama selesai tepat waktu untuk rapat dan laporan kedua selesai sesuai jadwal baru tanpa kesalahan angka.",
        verdict: "kuat",
        analysis:
          "Tekanan nyata, prioritas berdasarkan dampak, komunikasi dengan atasan, delegasi yang tepat, dan hasil dengan kualitas terjaga."
      }
    ],
    commonMistakes: [
      {
        mistake: "Mengklaim tahan tekanan tanpa contoh.",
        impact: "Pewawancara tidak punya alasan untuk percaya.",
        fix: "Ceritakan satu situasi nyata dengan tindakan dan hasil."
      },
      {
        mistake: "Menyebut lembur tanpa henti sebagai solusi.",
        impact: "Pewawancara khawatir kamu akan kehabisan tenaga atau mengorbankan kualitas.",
        fix: "Tunjukkan prioritas, komunikasi, dan bantuan yang kamu minta."
      },
      {
        mistake: "Menyerahkan tenggat kepada atasan tanpa usaha.",
        impact: "Terlihat tidak mau berusaha atau kurang inisiatif.",
        fix: "Tunjukkan usaha menilai ulang prioritas sebelum meminta penyesuaian."
      }
    ],
    activities: [
      scenarioChallenge({
        key: "w05-l05-a1",
        instruction: "Pilih respons paling tepat saat dua tenggat bertabrakan.",
        scenario:
          "Kamu sedang menyelesaikan laporan A untuk rapat besok, lalu atasan memberi tugas mendesak B yang menurutnya juga penting hari ini. Kamu tidak yakin bisa menyelesaikan keduanya dengan kualitas baik.",
        options: [
          ["a", "Menerima semuanya, lalu begadang untuk menyelesaikan keduanya malam ini.", "Berisiko menurunkan kualitas dan kesehatan; tidak menunjukkan perencanaan.", 30, "Kamu kelelahan dan salah satu hasil bisa menurun.", "Prioritaskan dan komunikasikan risiko."],
          ["b", "Menanyakan atasan mana yang lebih mendesak dan dampaknya, lalu menyepakati urutan atau batas waktu yang realistis.", "Tepat. Mengklarifikasi prioritas berdasarkan dampak dan menyepakati jadwal yang bisa dijalankan.", 100, "Atasan menghargai kejelasan dan kedua pekerjaan selesai sesuai prioritas.", "Komunikasi prioritas mencegah kegagalan di kedua tugas."],
          ["c", "Mengerjakan B dulu karena baru diminta, lalu A kalau sempat.", "Mengabaikan tenggat rapat besok yang sudah diketahui lebih dulu.", 20, "Laporan A terlambat untuk rapat dan atasan terkejut.", "Nilai dampak kedua tenggat, jangan hanya urutan permintaan."],
          ["d", "Menyelesaikan A setengah dan B setengah agar keduanya terlihat berjalan.", "Pekerjaan setengah jadi di dua tugas berisiko tidak berguna untuk keduanya.", 10, "Kedua hasil tidak memadai saat dibutuhkan.", "Selesaikan satu yang paling penting, lalu lanjutkan yang lain."]
        ],
        explanation:
          "Saat dua tenggat bertabrakan, langkah pertama adalah mengklarifikasi prioritas berdasarkan dampak dan menyepakati jadwal. Komunikasi lebih baik daripada memaksakan diri atau menebak urutan."
      }),
      chooseBest({
        key: "w05-l05-a2",
        instruction: "Pilih tindakan yang paling menunjukkan tanggung jawab saat tenggat tidak mungkin dipenuhi.",
        question: "Apa yang Anda lakukan jika tenggat yang diberikan tidak mungkin dipenuhi?",
        options: [
          ["a", "Diam dan berharap bisa selesai tepat waktu.", "Menunda masalah dan berisiko mengecewakan pemangku kepentingan."],
          ["b", "Memberi tahu sedini mungkin, menjelaskan kendala, dan mengusulkan pilihan prioritas atau waktu.", "Tepat: transparan dan memberi solusi, bukan hanya keluhan."],
          ["c", "Menyelesaikan seadanya agar terlihat tepat waktu.", "Mengorbankan kualitas dan menyesatkan orang lain."],
          ["d", "Menunggu ditanya baru memberi tahu bahwa sudah tidak mungkin.", "Terlambat; masalah baru diketahui saat sudah tidak ada waktu untuk menyesuaikan."]
        ],
        correct: "b"
      }),
      independentPractice({
        key: "w05-l05-a3",
        instruction: "Tulis cerita tentang situasi bertekanan yang pernah kamu hadapi dan bagaimana kamu menanganinya.",
        scenario: "Gunakan pengalaman nyata: tenggat yang dipotong, banyak tugas bertabrakan, atau rekan berhalangan.",
        guide: [
          "Tekanan: apa yang membuat situasi itu berat dan tenggatnya seperti apa.",
          "Tindakan: bagaimana kamu memetakan tugas, menetapkan prioritas, dan berkomunikasi.",
          "Hasil: apa yang selesai dan bagaimana kualitasnya terjaga.",
          "Pembelajaran: bagaimana kamu mencegah kewalahan di kemudian hari."
        ],
        rubric: [
          ["Tekanan jelas", "Situasi dan batas waktunya spesifik."],
          ["Tindakan terorganisir", "Ada prioritas, komunikasi, atau pembagian kerja."],
          ["Hasil nyata", "Ada hasil yang bisa diamati."],
          ["Pembelajaran berguna", "Ada cara mencegah kewalahan di masa depan."]
        ],
        modelAnswer:
          "Saat itu dua laporan harus selesai di minggu yang sama sementara satu rekan berhalangan. Saya memetakan tugas, menilai laporan yang lebih dulu dipakai rapat, lalu memberi tahu atasan bahwa laporan kedua akan selesai satu hari lebih lambat. Saya juga meminta satu rekan membantu bagian data. Laporan pertama selesai tepat waktu untuk rapat dan laporan kedua selesai sesuai jadwal baru tanpa kesalahan angka. Sejak itu saya selalu mencadangkan satu hari ekstra di jadwal untuk kebutuhan mendadak.",
        minChars: 180
      })
    ],
    summaryPoints: [
      "Ceritakan tekanan nyata, tindakan terorganisir, dan hasilnya.",
      "Prioritas berdasarkan dampak dan komunikasi adalah inti kerja di bawah tekanan.",
      "Hindari menjadikan lembur tanpa henti sebagai satu-satunya solusi."
    ],
    application: {
      challenge:
        "Tulis daftar tiga langkah yang akan kamu lakukan dalam lima menit pertama saat menghadapi dua tenggat bertabrakan.",
      reflection:
        "Kapan terakhir kali kamu kewalahan? Langkah mana yang akan kamu ubah jika menghadapi situasi serupa?"
    }
  }
]);
