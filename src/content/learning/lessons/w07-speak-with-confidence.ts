import {
  buildAnswer,
  chooseBest,
  h,
  independentPractice,
  note,
  ol,
  p,
  reflection,
  scenarioChallenge,
  spotMistake,
  tbl,
  ul,
  whatWouldYouSay,
  worldLessons
} from "../builders.js";

export const speakWithConfidenceLessons = worldLessons("speak-with-confidence", [
  {
    title: "Struktur jawaban yang mudah diikuti",
    summary:
      "Jawaban yang kuat bisa tetap terasa membingungkan jika tidak terstruktur. Pelajari cara memberi judul, poin, bukti, dan penutup agar pendengar tidak tersesat.",
    estimatedMinutes: 12,
    objectives: [
      "Menyusun jawaban dengan kerangka judul, poin, bukti, dan penutup.",
      "Menggunakan penanda transisi untuk memandu pendengar.",
      "Memangkas kalimat yang berputar tanpa menambah informasi."
    ],
    materi: [
      p(
        "Pewawancara mendengarkan sambil menilai. Jika kalimatmu berputar tanpa arah, tenaga mereka habis untuk menyusun ulang apa yang kamu maksud, bukan menilai isinya. Struktur yang jelas meringankan pekerjaan pendengar dan membuat isi jawabanmu lebih menonjol."
      ),
      p(
        "Struktur tidak harus kaku. Kamu cukup memberi empat hal: satu kalimat pembuka yang menyebut inti, satu atau dua poin pendukung, satu bukti nyata, lalu satu kalimat penutup yang mengaitkan kembali ke posisi."
      ),
      h("Empat bagian yang mudah diingat"),
      ol(
        "Judul: sebut inti jawabanmu dalam satu kalimat pendek, misalnya 'Saya terbiasa merapikan proses yang berantakan'.",
        "Poin: sebutkan satu atau dua alasan utama mengapa itu benar.",
        "Bukti: ceritakan satu pengalaman nyata yang mendukung, bukan daftar panjang.",
        "Penutup: hubungkan kembali ke pekerjaan yang dilamar."
      ),
      note(
        "Satu jawaban, satu pesan utama",
        "Jika pewawancara hanya mengingat satu hal darimu, apa yang ingin mereka ingat? Tentukan itu lebih dulu, lalu semua kalimat lain harus mendukungnya.",
        "tip"
      ),
      h("Penanda transisi"),
      p(
        "Kata-kata peralihan membantu pendengar tahu di mana mereka berada. Gunakan frasa sederhana seperti 'ada dua hal yang saya perhatikan', 'contohnya', 'hasilnya', dan 'jadi'. Tidak perlu terdengar seperti presentasi formal; cukup jelas dan wajar."
      ),
      tbl(
        ["Bagian", "Frasa pembantu", "Fungsi"],
        [
          ["Pembuka", "Intinya begini...", "Memberi tahu arah jawaban"],
          ["Poin", "Ada dua hal yang...", "Menyiapkan pendengar untuk daftar singkat"],
          ["Bukti", "Contohnya saat...", "Menandai cerita nyata"],
          ["Penutup", "Jadi itu sebabnya...", "Menyimpulkan dan menghubungkan ke posisi"]
        ]
      ),
      p(
        "Kalimat panjang sering muncul karena kita berpikir sambil berbicara. Jika kamu merasa kalimat mulai berputar, berhenti, tarik napas, lalu sampaikan bagian berikutnya dalam kalimat pendek. Jeda singkat jauh lebih baik daripada kalimat yang kehilangan akhir."
      ),
      p(
        "Setelah latihan, minta seseorang mendengarkan jawabanmu lalu menyebutkan kembali intinya. Jika mereka tidak bisa, strukturmu belum cukup jelas."
      )
    ],
    concepts: [
      {
        title: "Judul, poin, bukti, penutup",
        body: "Empat bagian ini membuat jawaban mudah diikuti tanpa harus terdengar seperti laporan tertulis."
      },
      {
        title: "Satu pesan utama",
        body: "Tentukan hal yang ingin diingat pewawancara, lalu buang kalimat yang tidak mendukungnya."
      },
      {
        title: "Penanda transisi",
        body: "Frasa peralihan sederhana membantu pendengar mengikuti urutan dan menangkap inti."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Bagaimana Anda bekerja dalam tim?'",
        answer:
          "Saya orang yang cukup bisa bekerja sama. Waktu kuliah saya ikut banyak kegiatan, ada yang menyenangkan ada yang tidak. Saya biasanya berusaha akrab dengan semua orang, kalau ada masalah ya dibicarakan. Saya rasa itu sudah cukup menggambarkan cara saya bekerja sama.",
        verdict: "lemah",
        analysis:
          "Tidak ada inti yang jelas, tidak ada contoh nyata, dan penutupnya kosong. Pewawancara tidak mendapat gambaran perilaku apa pun."
      },
      {
        situation: "Pertanyaan: 'Bagaimana Anda bekerja dalam tim?'",
        answer:
          "Intinya, saya berusaha memastikan semua orang tahu bagiannya masing-masing. Waktu proyek kelompok, saya membuat pembagian tugas singkat lalu bertanya tiap minggu apakah ada bagian yang tersendat. Contohnya saat satu anggota kesulitan mencari data, saya bantu mencari sumbernya dan kami selesai dua hari lebih awal. Jadi saya terbiasa bekerja dengan menjaga koordinasi tetap jelas.",
        verdict: "kuat",
        analysis:
          "Ada judul, poin, bukti, dan penutup. Pendengar bisa langsung menangkap kemampuan koordinasi yang ingin kandidat tunjukkan."
      }
    ],
    commonMistakes: [
      {
        mistake: "Mulai bercerita tanpa memberitahu intinya.",
        impact: "Pendengar menebak-nebak ke mana arah cerita dan mudah kehilangan fokus.",
        fix: "Buka dengan satu kalimat berisi inti jawaban."
      },
      {
        mistake: "Menyebutkan terlalu banyak poin.",
        impact: "Tidak ada yang cukup dalam untuk meyakinkan.",
        fix: "Batasi satu atau dua poin, masing-masing dengan bukti."
      },
      {
        mistake: "Kalimat panjang yang saling menyambung tanpa jeda.",
        impact: "Pewawancara lelah mengikuti dan bisa menarik kesimpulan yang salah.",
        fix: "Gunakan kalimat pendek dan berhenti di akhir tiap bagian."
      }
    ],
    activities: [
      chooseBest({
        key: "w07-l01-a1",
        instruction: "Pilih jawaban yang paling mudah diikuti.",
        question: "Ceritakan kemampuan utama Anda.",
        options: [
          ["a", "Saya banyak kemampuan, mulai dari menulis, desain, sedikit editing, dan saya juga suka belajar hal-hal baru, jadi kalau ada tugas apa pun bisa saya coba.", "Daftar kemampuan tanpa inti atau bukti sehingga pendengar tidak tahu mana yang paling penting."],
          ["b", "Kemampuan utama saya adalah menulis konten yang mudah dipahami. Contohnya saat membuat panduan pendaftaran untuk organisasi, saya mengubah prosedur rumit menjadi langkah singkat dan pertanyaan berulang ke panitia berkurang. Jadi saya terbiasa menyederhanakan informasi untuk pembaca.", "Kuat: ada judul, poin, bukti nyata, dan penutup yang menghubungkan ke kemampuan menulis."],
          ["c", "Saya rasa saya orangnya kreatif dan cukup banyak ide, kadang ide datang tiba-tiba jadi sulit dijelaskan.", "Tidak menunjukkan kemampuan spesifik atau bukti yang bisa dinilai."]
        ],
        correct: "b"
      }),
      buildAnswer({
        key: "w07-l01-a2",
        instruction: "Susun potongan jawaban berikut menjadi struktur yang mudah diikuti: pembuka, poin, bukti, penutup.",
        scenario:
          "Kandidat menjawab pertanyaan tentang ketelitian untuk posisi administrasi.",
        parts: [
          ["a", "Contohnya saat magang, saya memeriksa ulang daftar hadir dan menemukan lima nama yang tercatat ganda sebelum rekap dikirim."],
          ["b", "Karena pekerjaan administrasi sangat bergantung pada data yang akurat."],
          ["c", "Saya cukup teliti dalam memeriksa data."],
          ["d", "Jadi saya terbiasa memastikan data benar sebelum dipakai untuk keputusan."]
        ],
        order: ["c", "b", "a", "d"],
        explanation:
          "Pembuka menyebut inti (teliti), poin menjelaskan alasan, bukti memberi contoh nyata, dan penutup mengaitkan kembali ke pekerjaan."
      }),
      spotMistake({
        key: "w07-l01-a3",
        instruction: "Tandai semua masalah struktur pada jawaban berikut.",
        scenario:
          "Kandidat berkata: 'Saya suka bekerja dengan orang lain. Waktu SMA saya ikut pramuka, banyak pengalaman seru. Ada juga saat kuliah saya ikut kepanitiaan. Walaupun kadang sibuk, saya tetap semangat. Pokoknya saya timnya orang yang aktif dan mudah bergaul.'",
        options: [
          ["a", "Tidak ada inti atau pesan utama yang jelas.", "Benar. Jawaban hanya berputar di sekitar kesan aktif tanpa kemampuan spesifik yang ditonjolkan."],
          ["b", "Tidak ada bukti yang menunjukkan kemampuan kerja sama.", "Benar. Cerita pramuka dan kepanitiaan hanya disebut sekilas tanpa peran, tindakan, atau hasil."],
          ["c", "Tidak ada penutup yang menghubungkan jawaban ke posisi.", "Benar. Penutupnya membahas sifat umum, bukan relevansi dengan pekerjaan."],
          ["d", "Menyebut kegiatan pramuka.", "Salah. Menyebut kegiatan yang relevan bukan masalah, asalkan dijelaskan kontribusinya."],
          ["e", "Kalimatnya terlalu formal.", "Salah. Justru sebaliknya, jawaban ini terlalu santai dan umum."]
        ],
        correct: ["a", "b", "c"]
      })
    ],
    summaryPoints: [
      "Gunakan struktur judul, poin, bukti, dan penutup.",
      "Tetapkan satu pesan utama per jawaban.",
      "Penanda transisi sederhana membantu pendengar mengikuti urutan."
    ],
    application: {
      challenge:
        "Rekam satu jawaban lamamu, lalu tulis ulang dalam empat baris: judul, poin, bukti, penutup.",
      reflection:
        "Setelah terstruktur, apakah jawabanmu terdengar lebih singkat dan lebih jelas? Bagian mana yang paling membantumu?"
    }
  },

  {
    title: "Tempo, jeda, dan intonasi",
    summary:
      "Cara menyampaikan bisa menentukan apakah isi yang bagus terdengar meyakinkan atau kacau. Pelajari cara mengatur kecepatan, jeda, dan tekanan suara.",
    estimatedMinutes: 12,
    objectives: [
      "Mengenali tempo bicara yang terlalu cepat atau terlalu lambat.",
      "Menggunakan jeda untuk mengendalikan tempo dan menekankan poin penting.",
      "Mengurangi kata pengisi dan variasi intonasi yang datar."
    ],
    materi: [
      p(
        "Isi jawaban baru sampai kepada pewawancara melalui suara. Jika kamu berbicara sangat cepat, kata-katamu saling menumpuk; jika terlalu lambat dan datar, perhatian pendengar menurun. Tempo yang efektif adalah tempo yang membuat kata-katamu mudah dicerna."
      ),
      h("Tiga alat utama"),
      ul(
        "Tempo: bicaralah sedikit lebih lambat dari saat kamu berbicara dengan teman dekat.",
        "Jeda: berhenti singkat setelah pertanyaan selesai dan di antara bagian jawaban. Jeda memberi pendengar waktu mencerna dan membuatmu terdengar tenang.",
        "Tekanan: beri penekanan pada kata kunci, misalnya 'tiga kesalahan' atau 'tepat waktu', bukan pada semua kata."
      ),
      note(
        "Diam bukan hampa",
        "Banyak kandidat mengisi setiap jeda dengan 'ehm', 'gitu ya', atau 'apa ya'. Jeda hening dua detik jauh lebih profesional daripada suara pengisi yang membuat jawaban terdengar ragu.",
        "tip"
      ),
      h("Kata pengisi"),
      p(
        "Kata pengisi muncul karena pikiran bekerja lebih cepat daripada mulut: 'ee', 'ehm', 'kayak', 'deh', 'pokoknya', 'kayak gitu deh'. Semakin gugup, semakin sering muncul. Solusinya bukan menghentikan pikiran, tetapi memperlambat tempo dan berani diam saat sedang menyusun kalimat."
      ),
      h("Variasi intonasi"),
      p(
        "Suara yang datar membuat poin penting terdengar sama dengan basa-basi. Variasikan nada: turunkan nada di akhir kalimat pernyataan, naikkan sedikit saat memberi contoh atau pertanyaan terbuka, dan perlambat tempo tepat sebelum poin penting."
      ),
      p(
        "Cara tercepat memperbaiki semuanya adalah merekam dirimu menjawab satu pertanyaan, lalu mendengarkan ulang tanpa menilai isi. Tandai momen ketika kamu terlalu cepat, ketika 'ehm' muncul, dan ketika suaramu jelas. Perbaiki satu hal setiap latihan agar tidak kewalahan."
      ),
      tbl(
        ["Gejala", "Yang terkesan", "Perbaikan"],
        [
          ["Bicara cepat hingga kehabisan napas", "Gugup, tidak siap", "Jeda setelah pertanyaan, tarik napas, mulai lebih lambat"],
          ["Banyak 'ehm' dan 'apa ya'", "Ragu dan tidak menguasai isi", "Diam dua detik, lanjutkan dengan kalimat pendek"],
          ["Nada datar sepanjang jawaban", "Tidak antusias, bosan", "Tekankan kata kunci dan variasikan tempo"],
          ["Volume terlalu kecil", "Tidak percaya diri", "Bicara ke arah lawan bicara, lebihkan sedikit volume"]
        ]
      )
    ],
    concepts: [
      {
        title: "Tempo yang mudah dicerna",
        body: "Bicara sedikit lebih lambat dari percakapan sehari-hari agar setiap kata tersampaikan."
      },
      {
        title: "Jeda menggantikan kata pengisi",
        body: "Diam dua detik terasa lebih tenang dan profesional daripada mengisi dengan 'ehm'."
      },
      {
        title: "Tekanan pada kata kunci",
        body: "Beri penekanan hanya pada poin penting, bukan semua kata, agar pendengar tahu apa yang harus diingat."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Apa pencapaian yang paling Anda banggakan?'",
        answer:
          "(Sangat cepat) 'Jadi waktu itu saya ikut lomba dan kami harus bikin proposal dalam tiga hari terus saya yang bagi tugas dan akhirnya kami menang juara dua dan itu pengalaman paling berkesan.'",
        verdict: "lemah",
        analysis:
          "Tempo terlalu cepat membuat semua informasi setara. Tidak ada jeda atau penekanan, sehingga pencapaian yang sebenarnya bagus terdengar seperti cerita tergesa-gesa."
      },
      {
        situation: "Pertanyaan: 'Apa pencapaian yang paling Anda banggakan?'",
        answer:
          "(Jeda singkat) 'Pencapaian yang paling saya banggakan adalah saat tim saya menyelesaikan proposal lomba dalam tiga hari. (Jeda) Saya membagi tugas berdasarkan kekuatan masing-masing anggota. (Jeda) Hasilnya, proposal selesai dalam dua hari dan kami meraih juara dua.'",
        verdict: "kuat",
        analysis:
          "Jeda singkat memisahkan konteks, tindakan, dan hasil. Pendengar punya waktu mencerna setiap bagian dan poin penting terdengar jelas."
      }
    ],
    commonMistakes: [
      {
        mistake: "Berbicara lebih cepat karena gugup.",
        impact: "Kata-kata saling menumpuk dan pewawancara sulit menangkap isi.",
        fix: "Berhenti sejenak setelah pertanyaan, tarik napas, lalu mulai dengan tempo lambat."
      },
      {
        mistake: "Mengisi jeda dengan 'ehm' berulang.",
        impact: "Terkesan ragu dan tidak menguasai materi.",
        fix: "Ganti suara pengisi dengan diam singkat."
      },
      {
        mistake: "Menyampaikan semua kalimat dengan nada datar.",
        impact: "Poin penting kehilangan penekanan dan pendengar mudah bosan.",
        fix: "Tekankan kata kunci dan variasikan tempo di bagian tertentu."
      }
    ],
    activities: [
      scenarioChallenge({
        key: "w07-l02-a1",
        instruction: "Pilih respons paling tepat saat kamu menyadari bicaramu terlalu cepat.",
        scenario:
          "Di tengah jawaban, kamu sadar kata-katamu keluar sangat cepat dan pewawancara tampak berusaha mengikuti. Kamu masih punya dua poin lagi.",
        options: [
          [
            "a",
            "Melanjutkan lebih cepat agar semua poin selesai sebelum lupa.",
            "Justru memperburuk masalah; poin tambahan tidak akan tertangkap.",
            10,
            "Pewawancara makin sulit mengikuti dan poin terakhir hilang.",
            "Memperlambat tempo adalah kuncinya, bukan mengejar sebelum lupa."
          ],
          [
            "b",
            "Berhenti sejenak, menarik napas, lalu melanjutkan dengan tempo lebih lambat dan kalimat lebih pendek.",
            "Tepat: jeda singkat mengatur ulang tempo tanpa menghentikan wawancara.",
            100,
            "Pewawancara kembali bisa mengikuti dan poin-poinmu tersampaikan."
          ],
          [
            "c",
            "Menghentikan jawaban dan meminta mengulang dari awal.",
            "Terlalu berlebihan dan membuang waktu; kamu bisa melanjutkan dari poin saat ini.",
            30,
            "Waktu wawancara terbuang dan kamu tampak makin gugup.",
            "Jeda singkat sudah cukup untuk mengatur ulang tempo."
          ],
          [
            "d",
            "Mengucapkan 'maaf saya gugup' lalu diam menunggu pertanyaan berikutnya.",
            "Mengumumkan kegugupan tidak memperbaiki jawaban dan membuat sisa jawaban tidak tersampaikan.",
            20,
            "Poin pentingmu tidak tersampaikan dan pewawancara mengira jawabanmu berakhir."
          ]
        ],
        explanation:
          "Menyadari tempo terlalu cepat adalah modal bagus. Cukup berhenti sejenak, atur napas, dan lanjutkan dengan kalimat pendek. Tidak perlu meminta maaf atau mengulang dari awal."
      }),
      chooseBest({
        key: "w07-l02-a2",
        instruction: "Pilih cara paling tepat untuk mengurangi kata pengisi 'ehm'.",
        question: "Apa cara paling efektif agar tidak lagi mengisi jeda dengan 'ehm'?",
        options: [
          ["a", "Mengingatkan diri untuk tidak berkata 'ehm' berulang kali sebelum wawancara.", "Larangan internal biasanya gagal saat gugup dan justru membuat makin cemas."],
          ["b", "Berani diam dua detik saat menyusun kalimat, lalu melanjutkan dengan kalimat pendek.", "Tepat: mengganti kebiasaan mengisi suara dengan jeda hening."],
          ["c", "Berbicara lebih cepat agar jeda tidak terbentuk.", "Mempercepat bicara menambah kata pengisi dan menyulitkan pendengar."],
          ["d", "Menghafal seluruh jawaban kata per kata.", "Menghafal membuat kaku dan rapuh saat pertanyaan berubah."]
        ],
        correct: "b"
      }),
      reflection({
        key: "w07-l02-a3",
        instruction: "Jawab pertanyaan refleksi berikut dengan jujur.",
        questions: [
          ["q1", "Apa kebiasaan bicaramu saat gugup: terlalu cepat, terlalu lambat, banyak 'ehm', atau suara mengecil?"],
          ["q2", "Tulis satu kalimat pengingat yang akan kamu pakai sebelum menjawab untuk mengatur tempo."]
        ]
      })
    ],
    summaryPoints: [
      "Tempo efektif adalah tempo yang membuat kata-kata mudah dicerna.",
      "Jeda hening lebih baik daripada kata pengisi seperti 'ehm'.",
      "Beri tekanan hanya pada kata kunci agar pendengar tahu apa yang penting."
    ],
    application: {
      challenge:
        "Rekam jawaban 45 detik lalu tandai satu momen ketika tempo atau intonasimu perlu diperbaiki, lalu ulangi rekaman.",
      reflection:
        "Setelah mendengarkan rekaman, apa perbedaan yang paling terasa antara jawaban pertama dan kedua?"
    }
  },

  {
    title: "Bahasa tubuh dan kontak mata",
    summary:
      "Kata-kata baru separuh pesan. Pelajari cara menyelaraskan postur, tangan, ekspresi, dan kontak mata di wawancara tatap muka maupun daring.",
    estimatedMinutes: 12,
    objectives: [
      "Menjaga postur dan gerakan tangan yang mendukung pesan.",
      "Mengelola kontak mata secara wajar di sesi tatap muka dan daring.",
      "Menyesuaikan pengaturan kamera dan ruang untuk wawancara daring."
    ],
    materi: [
      p(
        "Tubuhmu berbicara bahkan ketika kamu diam. Bahu yang terangkat, tangan yang terus bergerak, atau pandangan yang menghindar dapat membuat isi jawaban yang bagus terdengar ragu. Kabar baiknya, sinyal ini bisa diperbaiki dengan persiapan sederhana."
      ),
      h("Postur dan tangan"),
      ul(
        "Duduk tegak tetapi santai, kedua kaki menapak, dan bahu turun ke posisi normal.",
        "Letakkan tangan di meja atau pangkuan dalam posisi terbuka. Hindari bersedekap, memegang pulpen terus-menerus, atau menyentuh wajah.",
        "Gunakan gerakan tangan secukupnya untuk memberi penekanan, lalu kembalikan ke posisi tenang."
      ),
      note(
        "Tidak perlu menjadi aktor",
        "Tujuan bahasa tubuh bukan tampil seperti pembicara profesional, melainkan mengurangi sinyal gugup dan membuat pendengar merasa dihargai. Ketenangan sederhana lebih meyakinkan daripada gerakan yang dibuat-buat.",
        "tip"
      ),
      h("Kontak mata"),
      p(
        "Di wawancara tatap muka, tatap mata pewawancara saat mendengarkan dan seringlah menoleh ke mata saat berbicara. Wajar jika sesekali mengalihkan pandangan saat berpikir; yang tidak wajar adalah menatap meja atau langit-langit sepanjang jawaban."
      ),
      p(
        "Jika wawancara panel, sebarkan pandangan ke semua pewawancara. Mulai dan akhiri jawaban pada pewawancara yang bertanya, lalu libatkan yang lain di tengah."
      ),
      h("Wawancara daring"),
      p(
        "Di wawancara daring, kamera adalah mata lawan bicaramu. Posisikan kamera sejajar mata, wajah menghadap sumber cahaya, dan latar belakang rapi. Saat berbicara, pandang kamera, bukan wajahmu sendiri di layar."
      ),
      p(
        "Hindari bergerak terlalu dekat atau menjauh dari kamera, menunduk untuk melihat catatan terus-menerus, atau memainkan ponsel. Jika perlu melihat catatan, taruh catatan tepat di bawah kamera agar pandanganmu hanya turun sebentar."
      ),
      tbl(
        ["Sinyal", "Kesan yang muncul", "Perbaikan"],
        [
          ["Bersedekap atau menyilangkan kaki", "Defensif, tertutup", "Tangan terbuka di meja atau pangkuan"],
          ["Menatap meja/layar terus", "Tidak fokus, menghindar", "Tatap mata lawan bicara atau kamera"],
          ["Mengangguk berlebihan", "Terlalu ingin menyenangkan", "Angguk sewajarnya saat mendengarkan"],
          ["Tangan menyentuh wajah/rambut", "Gugup", "Letakkan tangan di permukaan meja atau pangkuan"]
        ]
      )
    ],
    concepts: [
      {
        title: "Selaras, bukan dibuat-buat",
        body: "Bahasa tubuh yang baik mendukung kata-kata dan membuat pendengar nyaman, bukan mengalihkan perhatian."
      },
      {
        title: "Kontak mata wajar",
        body: "Tatap lawan bicara saat mendengarkan, sering menoleh ke mata saat berbicara, dan wajar mengalihkan pandangan singkat saat berpikir."
      },
      {
        title: "Kamera adalah mata",
        body: "Di wawancara daring, pandang kamera saat berbicara dan atur posisi serta cahaya agar wajah jelas."
      }
    ],
    examples: [
      {
        situation: "Wawancara daring. Pewawancara bertanya, 'Ceritakan proyek terakhir Anda.'",
        answer:
          "(Menatap layar ke arah wajah sendiri, sesekali menunduk ke ponsel) 'Proyek terakhir saya cukup banyak melibatkan koordinasi tim, jadi saya mengatur jadwal...'",
        verdict: "lemah",
        analysis:
          "Menatap layar membuat pewawancara tidak merasa ditatap, dan melihat ponsel memberi sinyal tidak fokus. Isi jawaban bisa bagus, tetapi kesan yang tersampaikan adalah tidak hadir."
      },
      {
        situation: "Wawancara daring. Pewawancara bertanya, 'Ceritakan proyek terakhir Anda.'",
        answer:
          "(Duduk tegak, pandangan ke kamera, tangan tenang di meja) 'Proyek terakhir saya adalah acara pendaftaran kampus. Saya mengatur jadwal lima divisi agar tidak bentrok...'",
        verdict: "kuat",
        analysis:
          "Posisi tubuh tenang, pandangan ke kamera, dan tangan tidak mengganggu. Pewawancara merasa sedang diajak bicara langsung."
      }
    ],
    commonMistakes: [
      {
        mistake: "Menatap layar atau wajah sendiri saat wawancara daring.",
        impact: "Pewawancara tidak merasa ditatap dan mengira kamu tidak fokus.",
        fix: "Pandang kamera saat berbicara; gunakan layar hanya untuk melihat ekspresi singkat."
      },
      {
        mistake: "Menyembunyikan tangan atau bersedekap.",
        impact: "Terkesan defensif atau gugup, walau tidak disengaja.",
        fix: "Letakkan tangan terbuka di meja atau pangkuan."
      },
      {
        mistake: "Mengangguk terus-menerus saat pewawancara bicara.",
        impact: "Terkesan berlebihan dan tidak tulus.",
        fix: "Angguk sewajarnya dan beri respons verbal singkat."
      }
    ],
    activities: [
      spotMistake({
        key: "w07-l03-a1",
        instruction: "Tandai semua kebiasaan yang dapat mengganggu kesan profesional dalam wawancara daring.",
        options: [
          ["a", "Melihat ke layar untuk memperhatikan ekspresi diri sendiri saat menjawab.", "Benar. Pandanganmu tidak mengarah ke pewawancara dan terkesan tidak fokus."],
          ["b", "Meletakkan catatan tepat di bawah kamera.", "Salah. Ini strategi yang baik agar pandangan hanya turun sebentar."],
          ["c", "Menyesuaikan pencahayaan agar wajah terlihat jelas.", "Salah. Ini justru membantu kesan profesional."],
          ["d", "Menunduk memeriksa ponsel saat pewawancara menjelaskan.", "Benar. Memberi sinyal tidak menghargai dan tidak fokus."],
          ["e", "Duduk terlalu dekat ke kamera hingga hanya wajah yang terlihat penuh.", "Benar. Jarak yang terlalu dekat membuat tidak nyaman dan membatasi gerak; atur jarak wajah dan bahu terlihat."]
        ],
        correct: ["a", "d", "e"]
      }),
      whatWouldYouSay({
        key: "w07-l03-a2",
        instruction: "Pilih respons paling tepat ketika pewawancara meminta kamera dinyalakan di awal sesi daring.",
        scenario:
          "Kamu sudah bergabung ke panggilan video. Kamera awalnya mati dan posisimu agak miring ke samping. Pewawancara berkata, 'Bisa nyalakan kamera sebentar?'",
        options: [
          [
            "a",
            "Menyalakan kamera sambil tetap di posisi miring karena tidak ingin membuang waktu.",
            "Kamera menyala tetapi posisi tidak mendukung; pewawancara melihat sudut yang tidak nyaman.",
            50,
            "Wawancara tetap berjalan, tetapi kesan awalnya kurang profesional.",
            "Lebih baik meminta izin menyesuaikan posisi sebentar agar gambar layak."
          ],
          [
            "b",
            "Menyalakan kamera, menyesuaikan posisi sebentar, lalu meminta izin menyelesaikan penyesuaian agar terlihat jelas.",
            "Paling tepat: kooperatif, cepat, dan memastikan kualitas gambar layak.",
            100,
            "Pewawancara melihatmu hadir dengan jelas dan menghargai kesopanannya."
          ],
          [
            "c",
            "Menolak menyalakan kamera karena merasa tidak nyaman.",
            "Penolakan tanpa alasan kuat bisa dianggap tidak kooperatif dan mengurangi kepercayaan.",
            10,
            "Pewawancara meragukan kesiapan dan keterbukaanmu.",
            "Jika ada kendala privasi, jelaskan dengan sopan dan tawarkan solusi lain."
          ],
          [
            "d",
            "Menyalakan kamera sambil meminta pewawancara memulai cepat.",
            "Terkesan menekan dan mengabaikan kebutuhan penyesuaian.",
            20,
            "Suasana awal menjadi kurang nyaman dan terkesan tergesa-gesa."
          ]
        ],
        explanation:
          "Ketika kamera diminta menyala, segera ikuti dan pastikan posisi serta pencahayaan layak. Penyesuaian singkat dengan permintaan izin menunjukkan profesionalisme."
      }),
      independentPractice({
        key: "w07-l03-a3",
        instruction: "Rekam dirimu menjawab satu pertanyaan wawancara selama 45 detik, lalu nilai bahasa tubuhmu secara jujur.",
        scenario:
          "Rekam dengan ponsel atau webcam. Pastikan wajah dan bahu terlihat. Gunakan pertanyaan yang sama seperti wawancara nyata.",
        guide: [
          "Atur posisi kamera sejajar mata sebelum mulai.",
          "Jawab satu pertanyaan tanpa membaca catatan.",
          "Tonton ulang tanpa suara terlebih dahulu: perhatikan postur, tangan, dan arah pandangan.",
          "Tonton sekali lagi dengan suara: tandai momen ketika bahasa tubuh tidak selaras dengan kata-kata.",
          "Perbaiki satu hal saja, lalu rekam ulang."
        ],
        rubric: [
          ["Postur tenang", "Duduk tegak dan santai, bahu tidak terangkat."],
          ["Tangan mendukung", "Tangan terlihat tenang dan tidak mengganggu."],
          ["Pandangan tepat", "Melihat kamera saat berbicara dan tidak menatap layar terus-menerus."],
          ["Ekspresi wajar", "Ekspresi mendukung pesan dan tidak berlebihan."]
        ],
        modelAnswer:
          "Setelah menonton rekaman, saya melihat postur saya cukup baik tetapi pandangan saya sering turun ke meja karena mencoba mengingat poin. Tangan saya juga terlalu banyak bergerak di bagian awal. Pada rekaman kedua, saya menatap kamera saat menyampaikan inti dan meletakkan tangan di meja, sehingga jawaban terasa lebih tenang.",
        minChars: 120
      })
    ],
    summaryPoints: [
      "Postur tegak, tangan terbuka, dan gerakan wajar mengurangi sinyal gugup.",
      "Tatap lawan bicara dengan wajar; di wawancara daring, kamera adalah mata lawan bicaramu.",
      "Atur posisi, cahaya, dan latar belakang sebelum wawancara daring dimulai."
    ],
    application: {
      challenge:
        "Lakukan wawancara latihan 10 menit dengan teman secara daring. Minta ia menilai postur, pandangan, dan gerakan tanganmu.",
      reflection:
        "Satu kebiasaan bahasa tubuh apa yang paling sering muncul saat kamu gugup, dan bagaimana kamu akan mengingatkan diri untuk mengendalikannya?"
    }
  },

  {
    title: "Mengelola gugup, blank, dan kesalahan saat menjawab",
    summary:
      "Gugup tidak bisa dihilangkan sepenuhnya, tetapi bisa dikelola. Pelajari cara menenangkan diri sebelum wawancara dan memulihkan jawaban saat blank atau salah bicara.",
    estimatedMinutes: 13,
    objectives: [
      "Mengenali tanda gugup dan memilih teknik menenangkan yang sesuai.",
      "Menggunakan langkah pemulihan saat kehilangan kata atau lupa inti jawaban.",
      "Memperbaiki kesalahan kecil tanpa merusak alur wawancara."
    ],
    materi: [
      p(
        "Hampir semua kandidat merasa gugup, termasuk yang tampak tenang. Gugup bukan tanda tidak siap; itu respons tubuh terhadap situasi yang kamu anggap penting. Masalahnya bukan rasa gugup itu sendiri, melainkan cara ia mengubah tempo bicara, napas, dan kemampuan berpikirmu."
      ),
      h("Sebelum wawancara"),
      ul(
        "Kenali tanda gugupmu lebih dulu: jantung berdebar, tangan dingin, bicara cepat, atau pikiran kosong.",
        "Gunakan pernapasan lambat: tarik napas empat hitungan, tahan dua, embuskan enam hitungan, ulangi tiga kali.",
        "Lakukan ritual singkat yang sama sebelum latihan dan wawancara, misalnya membaca tiga poin utama ceritamu.",
        "Kurangi kafein berlebihan dan pastikan kebutuhan dasar seperti tidur serta makan tercukupi."
      ),
      h("Saat blank di tengah jawaban"),
      p(
        "Blank paling sering terjadi karena kamu mencoba mengingat naskah kata per kata. Jika itu terjadi, jangan panik dan jangan mengisi kekosongan dengan kalimat yang berputar. Gunakan salah satu langkah berikut:"
      ),
      ol(
        "Berhenti dan tarik napas satu kali. Jeda dua sampai tiga detik terasa wajar bagi pendengar.",
        "Kembali ke kerangka, bukan ke kata terakhir: apa inti jawabanmu, apa contohnya?",
        "Jika masih buntu, katakan dengan jujur: 'Boleh saya ulangi bagian tadi dengan lebih ringkas?' atau 'Saya kehilangan kata yang tepat sebentar, izinkan saya menjelaskan dengan contoh.'",
        "Jika lupa satu detail kecil, lewati dan lanjutkan. Pewawancara tidak mengecek apakah semua yang kamu rencanakan tersampaikan."
      ),
      note(
        "Boleh meminta pertanyaan diulang",
        "Jika kamu benar-benar tidak menangkap pertanyaan atau lupa intinya, minta pewawancara mengulang atau memperjelas. Itu jauh lebih baik daripada menjawab pertanyaan yang salah.",
        "info"
      ),
      h("Saat salah bicara"),
      p(
        "Kesalahan kecil seperti salah menyebut nama, angka, atau istilah tidak otomatis menggugurkanmu. Akui dengan singkat, perbaiki, lalu lanjutkan. 'Maaf, maksud saya lima bukan tiga' sudah cukup. Hindari meminta maaf berkali-kali atau menjelaskan panjang lebar mengapa kesalahan itu terjadi."
      ),
      p(
        "Jika kamu menyadari jawabanmu salah arah, kamu boleh menghentikannya dengan sopan: 'Izinkan saya menjawab ulang dengan lebih tepat.' Pewawancara menghargai kejelasan dan ketenangan lebih daripada kefasihan yang dipaksakan."
      ),
      p(
        "Latihan menghadapi blank sebaiknya dilakukan dengan sengaja: minta teman menghentikan jawabanmu di tengah, lalu berlatih kembali ke kerangka dalam tiga detik. Kemampuan pulih ini terbentuk karena sering dilatih, bukan karena bakat."
      )
    ],
    concepts: [
      {
        title: "Gugup bisa dikelola",
        body: "Pernapasan lambat, ritual persiapan, dan pengenalan tanda gugup membantumu tetap terkendali."
      },
      {
        title: "Kembali ke kerangka",
        body: "Saat blank, jangan mengingat naskah; ingat inti, poin, dan contoh jawabanmu."
      },
      {
        title: "Pulih dengan singkat",
        body: "Akui kesalahan kecil, perbaiki, lalu lanjutkan tanpa berulang kali meminta maaf."
      }
    ],
    examples: [
      {
        situation: "Di tengah cerita STAR, kamu lupa bagian hasil dan mulai berbicara berputar.",
        answer:
          "Terus berbicara tanpa arah: 'Jadi hasilnya... ya gitu, banyak hal yang terjadi, pokoknya setelah itu semuanya jadi lebih baik dan banyak yang senang dan ya begitulah...'",
        verdict: "lemah",
        analysis:
          "Mengisi kekosongan dengan kalimat berputar membuatmu terdengar panik. Lebih baik berhenti sejenak dan kembali ke inti."
      },
      {
        situation: "Di tengah cerita STAR, kamu lupa bagian hasil.",
        answer:
          "(Jeda singkat) 'Saya lupa menyebutkan hasilnya. Setelah daftar periksa itu dipakai, kesalahan pengiriman laporan turun dan tidak ada lagi revisi mendadak. Jadi yang ingin saya tekankan adalah dampaknya pada keandalan laporan.'",
        verdict: "kuat",
        analysis:
          "Jeda singkat dan pengakuan ringan membuatmu tetap tenang. Kembali ke inti jawaban menunjukkan penguasaan, bukan kelemahan."
      }
    ],
    commonMistakes: [
      {
        mistake: "Berpura-pura tidak gugup dan memaksakan diri tampil sempurna.",
        impact: "Ketegangan makin besar dan mudah memicu blank atau bicara terlalu cepat.",
        fix: "Terima rasa gugup, atur napas, dan fokus pada pesan yang ingin disampaikan."
      },
      {
        mistake: "Berhenti total saat lupa satu kata.",
        impact: "Jawaban yang sebenarnya bisa diselesaikan jadi terputus di tengah.",
        fix: "Kembali ke kerangka: inti, poin, contoh. Lewati detail yang tidak penting."
      },
      {
        mistake: "Meminta maaf berulang kali setelah salah bicara.",
        impact: "Perhatian pewawancara beralih ke kesalahan dan kegugupanmu.",
        fix: "Minta maaf sekali, perbaiki, lalu lanjutkan."
      }
    ],
    activities: [
      scenarioChallenge({
        key: "w07-l04-a1",
        instruction: "Pilih langkah paling tepat saat kamu tiba-tiba blank di tengah jawaban.",
        scenario:
          "Kamu sedang menjelaskan pengalaman kerja sama tim. Setelah menyebut situasi, pikiranmu kosong dan kamu lupa tindakan serta hasil yang ingin diceritakan. Pewawancara menunggu.",
        options: [
          [
            "a",
            "Terus berbicara dengan kalimat umum tentang kerja sama agar tidak terlihat diam.",
            "Kalimat berputar membuatmu terdengar panik dan tidak memberi informasi baru.",
            20,
            "Pewawancara mendengar jawaban kosong dan menilaimu tidak menguasai cerita.",
            "Berhenti sebentar jauh lebih tenang daripada mengisi kekosongan dengan kalimat tanpa arah."
          ],
          [
            "b",
            "Berhenti sejenak, tarik napas, lalu melanjutkan dari kerangka: tindakan dan hasil.",
            "Tepat: jeda singkat dan kembali ke kerangka adalah cara pulih yang paling stabil.",
            100,
            "Pewawancara melihatmu tenang dan tetap mendapat cerita yang utuh."
          ],
          [
            "c",
            "Meminta wawancara dihentikan karena merasa tidak siap.",
            "Terlalu berlebihan; blank sesaat bisa diatasi dalam beberapa detik.",
            0,
            "Peluangmu hilang padahal masalahnya bisa diatasi dengan jeda singkat.",
            "Simpan permintaan menghentikan wawancara untuk keadaan darurat yang sesungguhnya."
          ],
          [
            "d",
            "Mengalihkan ke cerita lain yang tidak berhubungan agar cepat keluar dari situasi.",
            "Mengganti topik tanpa alasan membuat pewawancara bingung dan kehilangan alur.",
            20,
            "Pewawancara menilai jawabanmu tidak fokus dan tidak menjawab pertanyaan."
          ]
        ],
        explanation:
          "Blank biasanya karena mencoba mengingat kata per kata. Berhenti sebentar, tarik napas, lalu kembali ke kerangka jawaban. Jika masih buntu, kamu boleh meminta izin menjelaskan ulang dengan lebih ringkas."
      }),
      chooseBest({
        key: "w07-l04-a2",
        instruction: "Pilih rutinitas sebelum wawancara yang paling sehat dan efektif.",
        question: "Apa yang paling membantu mengurangi kegugupan sebelum wawancara?",
        options: [
          ["a", "Menghafal semua jawaban kata per kata sampai sempurna.", "Menghafal menambah beban dan membuat mudah panik saat ada pertanyaan tak terduga."],
          ["b", "Mengenali tanda gugup, melakukan pernapasan lambat, lalu membaca ulang poin utama cerita.", "Tepat: menenangkan tubuh sekaligus menyiapkan kerangka berpikir."],
          ["c", "Minum banyak kopi agar lebih waspada.", "Kafein berlebihan dapat mempercepat detak jantung dan memperparah gugup."],
          ["d", "Berusaha tidak memikirkan wawancara sama sekali sampai hari-H.", "Membuatmu kurang siap dan justru menambah kecemasan saat wawancara dimulai."]
        ],
        correct: "b"
      }),
      independentPractice({
        key: "w07-l04-a3",
        instruction: "Tulis rencana pribadi menghadapi gugup dan blank, lalu praktikkan sekali.",
        scenario:
          "Gunakan pengalamanmu sendiri untuk mengenali tanda gugup dan memilih langkah pemulihan yang realistis.",
        guide: [
          "Tulis tiga tanda gugup yang biasa kamu rasakan.",
          "Tulis satu teknik menenangkan diri yang akan kamu pakai sebelum wawancara.",
          "Tulis langkah yang akan kamu lakukan saat blank di tengah jawaban.",
          "Tulis satu cara memperbaiki kesalahan kecil tanpa berlarut-larut.",
          "Praktikkan: minta teman memotong jawabanmu di tengah, lalu pulihkan dalam tiga detik."
        ],
        rubric: [
          ["Mengenali tanda gugup", "Menyebut tanda yang spesifik dan nyata."],
          ["Teknik menenangkan realistis", "Bisa dilakukan sebelum wawancara tanpa alat khusus."],
          ["Langkah pemulihan jelas", "Ada urutan konkret saat blank atau salah bicara."],
          ["Sudah dipraktikkan", "Menjelaskan hasil latihan singkat."]
        ],
        modelAnswer:
          "Tanda gugup saya adalah tangan dingin, bicara cepat, dan pikiran kosong saat ditanya tentang angka. Sebelum wawancara saya akan bernapas lambat tiga kali dan membaca tiga poin utama cerita. Saat blank, saya berhenti, menarik napas, lalu menyebut inti jawaban dan satu contoh. Jika salah bicara, saya cukup bilang 'maaf, maksud saya...' lalu lanjut. Setelah berlatih dengan teman yang memotong jawaban saya, saya bisa melanjutkan dalam tiga detik karena fokus ke kerangka, bukan hafalan.",
        minChars: 160
      })
    ],
    summaryPoints: [
      "Gugup dapat dikelola dengan pernapasan lambat, persiapan, dan mengenali tanda-tandanya.",
      "Saat blank, berhenti sejenak dan kembali ke kerangka jawaban.",
      "Perbaiki kesalahan kecil secara singkat, lalu lanjutkan tanpa meminta maaf berulang kali."
    ],
    application: {
      challenge:
        "Latih pemulihan blank dengan teman: minta ia menghentikanmu di tengah jawaban tiga kali, lalu lanjutkan dari kerangka dalam tiga detik.",
      reflection:
        "Setelah berlatih, apakah kamu lebih percaya bahwa blank bisa dipulihkan? Langkah mana yang paling membantu?"
    }
  }
]);
