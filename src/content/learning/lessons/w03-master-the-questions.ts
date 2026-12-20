import {
  buildAnswer,
  chooseBest,
  compareAnswers,
  h,
  independentPractice,
  note,
  ol,
  p,
  reflection,
  scenarioChallenge,
  spotMistake,
  ul,
  whatWouldYouSay,
  worldLessons
} from "../builders.js";

export const masterQuestionsLessons = worldLessons("master-the-questions", [
  {
    title: "Kerangka PREP untuk pertanyaan umum HRD",
    summary:
      "Pertanyaan umum HRD sering dijawab berputar-putar. Kerangka PREP membantumu menyampaikan poin, alasan, contoh, dan penegasan dalam waktu singkat.",
    estimatedMinutes: 12,
    objectives: [
      "Menyebutkan empat bagian kerangka PREP secara berurutan.",
      "Menyusun jawaban 30 sampai 60 detik memakai PREP.",
      "Mengenali jawaban yang hanya berisi poin tanpa bukti."
    ],
    materi: [
      p(
        "Pertanyaan umum HRD seperti 'apa kelebihan Anda', 'mengapa kami harus memilih Anda', atau 'apa motivasi Anda' terlihat terbuka, tetapi sebenarnya pewawancara mengharapkan jawaban singkat yang terstruktur."
      ),
      p(
        "Tanpa struktur, jawaban cenderung melebar, mengulang, dan kehilangan inti. PREP memberi urutan sederhana yang bisa dipakai untuk hampir semua pertanyaan umum."
      ),
      ol(
        "Point: sebutkan inti jawabanmu dalam satu kalimat.",
        "Reason: jelaskan alasan singkat mengapa itu benar.",
        "Example: berikan satu contoh nyata yang membuktikan.",
        "Point: tegaskan kembali inti jawaban dengan hubungan ke posisi ini."
      ),
      note(
        "PREP bukan naskah hafalan",
        "Cukup ingat urutannya. Kata-katanya bebas, yang penting keempat bagiannya hadir dan terdengar alami.",
        "tip"
      ),
      p(
        "Contoh penggunaan untuk pertanyaan 'mengapa Anda tertarik bekerja di sini': poinnya tertarik pada posisi yang menuntut koordinasi, alasannya karena pengalaman organisasi yang relevan, contohnya proyek yang kamu koordinasikan, lalu tegaskan kembali keinginan berkontribusi di posisi tersebut."
      ),
      p(
        "Durasi ideal jawaban PREP adalah 30 sampai 60 detik. Jika pewawancara ingin tahu lebih banyak, ia akan bertanya lanjutan. Kamu tidak perlu memasukkan semua cerita dalam satu jawaban."
      ),
      p(
        "Perhatikan keseimbangan: bagian Example biasanya memakan waktu paling lama. Jika alasanmu terlalu panjang, bagian bukti jadi sempit dan jawabanmu kehilangan kekuatan."
      )
    ],
    concepts: [
      {
        title: "Point",
        body: "Satu kalimat berisi inti jawaban, misalnya kualitas utama atau alasan utama."
      },
      {
        title: "Reason dan Example",
        body: "Reason menjelaskan mengapa, Example membuktikan dengan pengalaman nyata."
      },
      {
        title: "Point penutup",
        body: "Menghubungkan kembali jawaban ke kebutuhan posisi agar pewawancara tahu relevansinya."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Mengapa Anda tertarik bekerja di sini?'",
        answer:
          "Saya tertarik karena posisi ini banyak berhubungan dengan koordinasi lintas tim. Saya menikmati pekerjaan seperti itu dan sudah pernah menjalankannya saat menjadi koordinator acara. Saat itu saya menyatukan lima divisi dengan jadwal berbeda, dan acara berjalan sesuai rencana. Saya ingin membawa pengalaman koordinasi itu ke tim Anda.",
        verdict: "kuat",
        analysis:
          "Keempat bagian PREP hadir: poin, alasan, contoh nyata, dan penegasan. Durasi singkat dan langsung mengaitkan diri dengan posisi."
      },
      {
        situation: "Pertanyaan: 'Mengapa Anda tertarik bekerja di sini?'",
        answer:
          "Karena perusahaan ini besar dan terkenal, jadi saya ingin menambah pengalaman. Saya juga melihat banyak lowongan lain yang mirip, tetapi saya pilih perusahaan ini karena lokasinya dekat rumah dan ada tunjangan makan.",
        verdict: "lemah",
        analysis:
          "Alasan berpusat pada kenyamanan pribadi dan tidak menyebut kontribusi apa pun. Pewawancara sulit melihat motivasi yang relevan dengan pekerjaan."
      }
    ],
    commonMistakes: [
      {
        mistake: "Memberi poin tanpa contoh.",
        impact: "Jawaban terasa sebagai klaim kosong dan tidak meyakinkan.",
        fix: "Selalu sertakan satu contoh pengalaman setelah alasan."
      },
      {
        mistake: "Menceritakan semua hal dalam satu jawaban.",
        impact: "Jawaban terlalu panjang dan inti hilang di tengah jalan.",
        fix: "Batasi satu poin utama per jawaban dan biarkan pewawancara bertanya lanjutan."
      },
      {
        mistake: "Menutup jawaban tanpa menghubungkan ke posisi.",
        impact: "Pewawancara harus menyimpulkan sendiri relevansinya dan sering tidak melakukannya.",
        fix: "Tegaskan kembali inti jawaban dalam kaitannya dengan pekerjaan yang dilamar."
      }
    ],
    activities: [
      chooseBest({
        key: "w03-l01-a1",
        instruction: "Pilih jawaban yang paling kuat untuk pertanyaan HRD berikut.",
        question: "Mengapa Anda ingin bekerja di perusahaan ini?",
        options: [
          ["a", "Karena saya butuh pekerjaan dan perusahaan ini sedang membuka lowongan.", "Jujur tetapi tidak menunjukkan ketertarikan. Fokus pada kebutuhanmu sendiri, bukan kontribusi."],
          ["b", "Karena perusahaan ini dikenal luas dan bergengsi, jadi bagus untuk karier saya.", "Motivasi berbasis gengsi, tanpa kaitan dengan pekerjaan atau kontribusi yang bisa kamu berikan."],
          ["c", "Saya melihat posisi ini banyak melibatkan pengelolaan pemasok, dan saat magang saya sudah mengerjakan koordinasi pemasok selama dua bulan. Saya ingin memperdalam tersebut.", "Kuat. Ada ketertarikan spesifik, bukti pengalaman yang relevan, dan sasaran pengembangan yang jelas."],
          ["d", "Karena lowongan ini sesuai dengan jurusan saya dan dekat dengan rumah.", "Alasan yang wajar tetapi dangkal. Tidak menunjukkan pemahaman tentang pekerjaan atau motivasi yang khas."]
        ],
        correct: "c"
      }),
      buildAnswer({
        key: "w03-l01-a2",
        instruction: "Susun kalimat jawaban berikut ke dalam urutan PREP yang benar.",
        scenario: "Kandidat menjawab pertanyaan tentang kelebihan utamanya di hadapan HRD.",
        parts: [
          ["a", "Karena setiap kali ada perubahan jadwal atau aturan baru, saya terbiasa membuat ringkasan singkat agar rekan mudah mengikuti."],
          ["b", "Saya ingin membawa kebiasaan itu agar perubahan di tim bisa diterima dengan lebih lancar."],
          ["c", "Saya cukup kuat dalam menyampaikan perubahan kepada orang lain dengan cara yang mudah dipahami."],
          ["d", "Saat organisasi mengubah alur pendaftaran peserta, saya membuat panduan satu halaman dan menjelaskannya ke tim; jumlah pertanyaan berulang turun setelahnya."]
        ],
        order: ["c", "a", "d", "b"],
        explanation:
          "Urutan PREP: Point (kekuatan), Reason (alasan), Example (contoh nyata), Point penutup (relevansi ke posisi). Jika contoh diletakkan sebelum poin, pendengar tidak tahu sedang membuktikan apa."
      }),
      reflection({
        key: "w03-l01-a3",
        instruction: "Jawab pertanyaan refleksi berikut.",
        questions: [
          ["q1", "Ingat jawaban terakhirmu untuk pertanyaan 'mengapa melamar di sini'. Bagian PREP mana yang paling lemah?"],
          ["q2", "Tulis satu contoh nyata dari pengalamanmu yang bisa kamu pakai berulang untuk pertanyaan umum HRD."]
        ]
      })
    ],
    summaryPoints: [
      "PREP: Point, Reason, Example, Point penutup.",
      "Satu poin utama per jawaban dengan durasi 30 sampai 60 detik.",
      "Contoh nyata adalah bagian yang paling menentukan kekuatan jawaban."
    ],
    application: {
      challenge:
        "Gunakan PREP untuk menyiapkan jawaban singkat bagi tiga pertanyaan HRD umum: kekuatan, alasan melamar, dan alasan diterima.",
      reflection:
        "Apakah jawabanmu sudah memiliki contoh yang bisa diverifikasi? Jika belum, pengalaman mana yang bisa kamu pakai?"
    }
  },

  {
    title: "Kekuatan dan kelemahan yang kredibel",
    summary:
      "Pertanyaan kekuatan dan kelemahan bukan jebakan untuk merendahkan diri. Pelajari cara memilih kekuatan relevan dan menyampaikan kelemahan secara jujur disertai perbaikan.",
    estimatedMinutes: 13,
    objectives: [
      "Memilih kekuatan yang relevan dengan posisi dan punya bukti.",
      "Menyampaikan kelemahan nyata dengan rencana perbaikan yang konkret.",
      "Menghindari jawaban kelemahan yang berpura-pura atau berbahaya."
    ],
    materi: [
      p(
        "Pewawancara bertanya tentang kekuatan dan kelemahan untuk dua alasan: melihat apakah kamu mengenal diri sendiri dan menilai apakah caramu bekerja cocok dengan tim."
      ),
      h("Kekuatan"),
      p(
        "Pilih kekuatan yang relevan dengan posisi. Kekuatan yang sama bisa terdengar relevan atau tidak, tergantung pekerjaan yang dilamar. Sebutkan satu atau dua kekuatan, lalu beri bukti."
      ),
      p(
        "Hindari menumpuk banyak kata sifat. Dua kekuatan dengan bukti lebih meyakinkan daripada tujuh sifat tanpa contoh."
      ),
      h("Kelemahan"),
      p(
        "Tidak ada pewawancara yang memercayai jawaban 'kelemahan saya perfeksionis' atau 'saya terlalu pekerja keras'. Jawaban semacam itu terdengar tidak jujur dan menghindari pertanyaan."
      ),
      p(
        "Pilih kelemahan nyata yang tidak menjadi syarat utama posisi tersebut, lalu ceritakan dampaknya dan apa yang sudah kamu lakukan untuk memperbaikinya. Kejujuran tentang kelemahan, disertai tindakan perbaikan, justru menunjukkan kesadaran diri."
      ),
      note(
        "Rumus kelemahan",
        "Kelemahan nyata, dampaknya, lalu tindakan perbaikan yang sudah berjalan beserta hasil kecil. Hindari kelemahan yang menjadi inti pekerjaan, misalnya 'tidak suka berhitung' untuk posisi akuntansi.",
        "warning"
      ),
      p(
        "Contoh: 'Saya cenderung menghabiskan terlalu banyak waktu merapikan presentasi. Dulu itu membuat saya beberapa kali lembur. Sekarang saya menetapkan batas waktu dan meminta satu rekan memberi masukan lebih awal.'"
      ),
      p(
        "Perhatikan bahwa pewawancara bisa meminta contoh. Siapkan satu kejadian nyata untuk kelemahan yang kamu sebut agar jawabanmu konsisten."
      )
    ],
    concepts: [
      {
        title: "Kekuatan relevan",
        body: "Pilih kekuatan yang dibutuhkan posisi, lalu buktikan dengan satu contoh."
      },
      {
        title: "Kelemahan jujur",
        body: "Kelemahan harus nyata, aman untuk posisi, dan disertai tindakan perbaikan."
      },
      {
        title: "Kesadaran diri",
        body: "Menjelaskan kelemahan menunjukkan kamu mampu menilai diri dan mau berkembang."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Apa kelemahan terbesar Anda?'",
        answer:
          "Saya orang yang perfeksionis. Saya selalu ingin semuanya sempurna, jadi kadang saya terlalu bekerja keras sampai lupa waktu.",
        verdict: "lemah",
        analysis:
          "Jawaban ini terdengar seperti memuji diri sendiri dengan cara terselubung. Pewawancara mengenali pola ini dan menilainya tidak jujur."
      },
      {
        situation: "Pertanyaan: 'Apa kelemahan terbesar Anda?'",
        answer:
          "Saya masih kurang percaya diri saat harus berbicara di depan banyak orang. Saat presentasi besar dua bulan lalu, saya berlatih dengan dua rekan lebih dulu, dan sekarang saya minta umpan balik setelah presentasi agar bisa memperbaiki cara penyampaian.",
        verdict: "kuat",
        analysis:
          "Kelemahan nyata, tidak menjadi syarat utama posisi umum (bila posisi tidak menuntut presentasi terus-menerus), dan menunjukkan tindakan perbaikan yang telah dilakukan."
      }
    ],
    commonMistakes: [
      {
        mistake: "Menyebut kelemahan palsu seperti perfeksionis.",
        impact: "Pewawancara menganggap jawabanmu tidak jujur.",
        fix: "Pilih kelemahan nyata yang tidak merusak kesesuaian posisi, lalu sampaikan perbaikannya."
      },
      {
        mistake: "Menyebut kelemahan yang justru syarat utama pekerjaan.",
        impact: "Pewawancara langsung menyimpulkan kamu tidak cocok.",
        fix: "Pastikan kelemahan tidak bertentangan dengan tugas inti posisi."
      },
      {
        mistake: "Menyebut kelemahan tanpa membicarakan perbaikan.",
        impact: "Jawaban terdengar seperti pengakuan gagal tanpa usaha.",
        fix: "Tutup dengan rencana perbaikan yang sedang berjalan."
      }
    ],
    activities: [
      spotMistake({
        key: "w03-l02-a1",
        instruction: "Tandai semua masalah pada jawaban kelemahan berikut untuk posisi analis keuangan.",
        scenario:
          "Kandidat menjawab: 'Kelemahan saya perfeksionis dan kadang terlalu pekerja keras. Saya juga tidak begitu suka dengan pekerjaan yang detail-detail, jadi mungkin saya butuh waktu untuk menyesuaikan diri.'",
        options: [
          ["a", "Menyebut kelemahan palsu yang tidak jujur.", "Benar. Perfeksionis dan terlalu pekerja keras adalah jawaban yang tidak meyakinkan."],
          ["b", "Menyebut kelemahan yang bertentangan dengan inti posisi.", "Benar. Posisi analis keuangan menuntut ketelitian; mengaku tidak suka detail langsung merugikan."],
          ["c", "Tidak menyertakan tindakan perbaikan.", "Benar. Tidak ada upaya apa pun yang disebutkan untuk mengatasi kelemahan tersebut."],
          ["d", "Jawaban terlalu singkat.", "Salah. Panjangnya cukup; masalahnya ada pada isi, bukan panjang."]
        ],
        correct: ["a", "b", "c"]
      }),
      compareAnswers({
        key: "w03-l02-a2",
        instruction: "Bandingkan dua jawaban tentang kekuatan untuk posisi customer service, lalu pilih yang lebih kuat.",
        question: "Apa kekuatan utama Anda?",
        criteria: [
          "Kekuatan relevan dengan posisi",
          "Ada bukti perilaku atau hasil",
          "Selaras dengan cara kerja yang dibutuhkan"
        ],
        answers: [
          [
            "a",
            "Saya orang yang sabar dan ramah. Saya suka membantu orang lain dan bisa dibilang cukup enak diajak bicara.",
            "Analisis: relevan tetapi lemah. Tidak ada bukti nyata. Banyak kandidat bisa mengklaim sifat yang sama."
          ],
          [
            "b",
            "Saya cukup sabar menangani keluhan berulang. Saat magang di koperasi, saya menangani sekitar 20 keluhan anggota per minggu, dan saya mencatat pertanyaan yang sering muncul lalu membuat jawaban singkat agar konsisten.",
            "Analisis: kuat. Kekuatan relevan dengan posisi, ada bukti kuantitas dan inisiatif yang menunjukkan cara kerjanya."
          ],
          [
            "c",
            "Saya tipe orang yang sangat ambisius dan berorientasi target tinggi.",
            "Analisis: kurang sesuai. Ambisi tinggi tidak secara langsung menunjukkan kekuatan yang dibutuhkan untuk melayani pelanggan."
          ]
        ],
        better: "b",
        explanation:
          "Kekuatan yang meyakinkan adalah yang relevan dengan posisi dan dibuktikan lewat perilaku atau hasil. Klaim sifat tanpa bukti dan kekuatan yang tidak relevan sama-sama lemah."
      }),
      independentPractice({
        key: "w03-l02-a3",
        instruction: "Tulis jawaban kekuatan dan kelemahanmu untuk posisi yang sedang kamu incar.",
        scenario:
          "Gunakan rumus kekuatan (kekuatan, bukti) dan rumus kelemahan (kelemahan nyata, dampak, tindakan perbaikan yang sudah berjalan).",
        guide: [
          "Kekuatan: pilih satu yang paling relevan dengan posisi.",
          "Kekuatan: sertakan satu contoh perilaku atau hasil nyata.",
          "Kelemahan: pilih yang nyata tetapi bukan syarat utama posisi.",
          "Kelemahan: sebutkan tindakan perbaikan yang sedang kamu lakukan dan hasil kecilnya."
        ],
        rubric: [
          ["Kekuatan relevan", "Kekuatan berkaitan langsung dengan kebutuhan posisi."],
          ["Bukti kuat", "Ada contoh perilaku atau hasil yang bisa diceritakan ulang."],
          ["Kelemahan jujur", "Bukan kelemahan palsu dan tidak bertentangan dengan inti posisi."],
          ["Ada tindakan perbaikan", "Menunjukkan usaha konkret, bukan sekadar niat."]
        ],
        modelAnswer:
          "Kekuatan saya adalah ketelitian saat memeriksa data. Saat magang administrasi, saya memeriksa ulang daftar hadir dan menemukan enam nama yang tercatat ganda sebelum rekap dikirim. Untuk kelemahan, saya masih kurang percaya diri ketika harus menelepon pihak luar. Dulu saya menundanya sampai pekerjaan tertahan; sekarang saya menyiapkan poin pembicaraan sebelum menelepon dan mencatat hasilnya agar lebih siap.",
        minChars: 160
      })
    ],
    summaryPoints: [
      "Kekuatan harus relevan dengan posisi dan dibuktikan dengan contoh.",
      "Kelemahan harus nyata, tidak bertentangan dengan inti pekerjaan, dan disertai perbaikan.",
      "Jawaban kelemahan yang berpura-pura justru menurunkan kepercayaan."
    ],
    application: {
      challenge:
        "Uji kelemahan yang kamu pilih: apakah kelemahan itu bertentangan dengan tugas inti posisi? Jika ya, pilih yang lain.",
      reflection:
        "Apa kemajuan kecil yang sudah kamu capai dalam memperbaiki kelemahan tersebut, dan bagaimana kamu akan menceritakannya?"
    }
  },

  {
    title: "Why should we hire you: menghubungkan bukti dengan kebutuhan",
    summary:
      "Pertanyaan 'mengapa kami harus memilih Anda' meminta kesimpulan dari seluruh wawancara. Pelajari cara menyusun jawaban yang menghubungkan kebutuhan posisi dengan bukti nyata.",
    estimatedMinutes: 12,
    objectives: [
      "Membaca kebutuhan posisi dari lowongan menjadi tiga poin.",
      "Memetakan bukti pengalaman ke tiap kebutuhan posisi.",
      "Menyusun jawaban ringkas yang tidak terdengar arogan."
    ],
    materi: [
      p(
        "Pertanyaan 'mengapa kami harus memilih Anda' sering membuat kandidat tidak nyaman karena terdengar seperti diminta menyombongkan diri. Sebenarnya, pertanyaan ini meminta satu hal: kesimpulan yang menghubungkan kebutuhan posisi dengan bukti yang sudah kamu tunjukkan."
      ),
      p(
        "Langkah pertama adalah membaca lowongan. Ambil tiga kebutuhan utama posisi, misalnya ketelitian, kemampuan berkomunikasi dengan pelanggan, dan kemauan belajar alat baru."
      ),
      p(
        "Langkah kedua, petakan bukti ke tiap kebutuhan. Jika kamu punya bukti untuk dua dari tiga kebutuhan, sebutkan keduanya dan jujur untuk yang ketiga, lalu tunjukkan bagaimana kamu belajar cepat."
      ),
      note(
        "Bukan membandingkan diri dengan kandidat lain",
        "Kamu tidak tahu siapa kandidat lain. Fokuskan jawaban pada kecocokan dirimu dengan pekerjaan, bukan pada mengalahkan orang lain.",
        "tip"
      ),
      p(
        "Struktur jawabannya: 'Saya melihat posisi ini membutuhkan X dan Y. Untuk X, saya sudah ...; untuk Y, saya ... . Itu sebabnya saya yakin bisa berkontribusi sejak awal.'"
      ),
      p(
        "Hindari kata-kata berlebihan seperti 'saya orang terbaik' atau 'saya tidak punya kekurangan'. Jawaban yang tenang dan berbasis bukti lebih meyakinkan daripada kesombongan."
      ),
      p(
        "Jika kamu merasa buktimu masih terbatas, fokuskan pada potensi yang bisa dibuktikan: kecepatan belajar, kemauan mencoba, dan contoh nyata saat kamu mempelajari hal baru dengan cepat."
      )
    ],
    concepts: [
      {
        title: "Tiga kebutuhan posisi",
        body: "Baca lowongan dan ambil tiga kebutuhan utama yang bisa kamu hubungkan dengan pengalaman."
      },
      {
        title: "Pemetaan bukti",
        body: "Setiap kebutuhan dipasangkan dengan satu bukti perilaku atau hasil."
      },
      {
        title: "Fokus pada kecocokan",
        body: "Jawab tentang dirimu dan pekerjaan, bukan tentang mengalahkan kandidat lain."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Mengapa kami harus memilih Anda?'",
        answer:
          "Saya yakin saya kandidat terbaik karena saya orang yang cerdas, cepat belajar, dan sangat ingin bekerja. Kalau diberi kesempatan, saya akan membuktikan diri saya.",
        verdict: "lemah",
        analysis:
          "Semua klaim tanpa bukti dan pernyataan 'akan membuktikan diri' mengalihkan penilaian ke masa depan yang belum pasti."
      },
      {
        situation: "Pertanyaan: 'Mengapa kami harus memilih Anda?'",
        answer:
          "Dari lowongan, saya melihat posisi ini membutuhkan ketelitian dan kemampuan menjelaskan data kepada tim non-teknis. Pengalaman saya memeriksa laporan bulanan melatih ketelitian, dan saat magang saya terbiasa menjelaskan temuan ke tim pemasaran yang tidak berlatar data. Dua hal itu yang saya bawa ke posisi ini.",
        verdict: "kuat",
        analysis:
          "Menyebut kebutuhan posisi, memasangkan bukti, dan menutup dengan kontribusi yang jelas. Tidak arogan dan mudah diikuti."
      }
    ],
    commonMistakes: [
      {
        mistake: "Menyombongkan diri tanpa bukti.",
        impact: "Terdengar arogan dan tidak meyakinkan.",
        fix: "Ganti pernyataan diri dengan bukti dan kaitkan dengan kebutuhan posisi."
      },
      {
        mistake: "Membandingkan diri dengan kandidat lain.",
        impact: "Pewawancara tahu kamu tidak mengenal kandidat lain, sehingga penilaianmu tidak kredibel.",
        fix: "Fokus pada kecocokanmu dengan pekerjaan."
      },
      {
        mistake: "Menjawab dengan niat, bukan bukti.",
        impact: "Pewawancara tidak mendapat alasan untuk percaya.",
        fix: "Sebutkan apa yang sudah kamu lakukan, bukan hanya apa yang akan dilakukan."
      }
    ],
    activities: [
      chooseBest({
        key: "w03-l03-a1",
        instruction: "Pilih jawaban yang paling kuat untuk pertanyaan 'mengapa kami harus memilih Anda' pada posisi staf administrasi.",
        question: "Mengapa kami harus memilih Anda?",
        options: [
          ["a", "Karena saya lulusan terbaik di angkatan saya dan punya banyak prestasi.", "Prestasi akademik tidak langsung membuktikan kemampuan administratif yang dibutuhkan."],
          ["b", "Karena saya sangat membutuhkan pekerjaan ini dan akan bekerja sangat keras.", "Fokus pada kebutuhan pribadi, bukan kontribusi yang bisa diberikan."],
          ["c", "Posisi ini membutuhkan ketelitian dan koordinasi jadwal. Saya terbiasa memeriksa data peserta dan mengatur jadwal 15 orang per minggu tanpa bentrok saat magang.", "Kuat. Menyebut kebutuhan posisi lalu memasangkan bukti yang relevan secara spesifik."],
          ["d", "Karena saya lebih baik daripada kandidat lain yang mungkin melamar.", "Membandingkan diri dengan kandidat lain tanpa dasar dan terdengar arogan."]
        ],
        correct: "c"
      }),
      whatWouldYouSay({
        key: "w03-l03-a2",
        instruction: "Pilih respons yang paling tepat saat kamu belum memiliki pengalaman di satu kebutuhan posisi.",
        scenario:
          "Posisi yang dilamar membutuhkan tiga hal: komunikasi dengan pelanggan, pengelolaan data, dan pengalaman memakai alat pelaporan. Kamu punya bukti untuk dua hal pertama, tetapi belum pernah memakai alat pelaporan tersebut.",
        question: "Mengapa kami harus memilih Anda?",
        options: [
          [
            "a",
            "Mengklaim sudah pernah memakai alat tersebut walau sebenarnya belum.",
            "Berbohong adalah risiko terbesar. Pewawancara dapat mengujinya dan kepercayaan langsung hilang.",
            0,
            "Saat ditanya rincian, kamu ketahuan mengarang dan peluangmu gugur.",
            "Jangan pernah mengklaim pengalaman yang tidak ada."
          ],
          [
            "b",
            "Menyebut dua kebutuhan yang bisa kamu buktikan, lalu jujur menyebut alat pelaporan belum pernah dipakai dan menceritakan pengalaman belajar alat baru dengan cepat.",
            "Paling tepat. Jujur pada celah, kuat pada bukti, dan menunjukkan kemampuan belajar yang relevan.",
            100,
            "Pewawancara menghargai kejujuran dan melihat potensi belajarmu.",
            "Kejujuran disertai bukti kecepatan belajar adalah jawaban yang dewasa."
          ],
          [
            "c",
            "Mengabaikan kebutuhan ketiga dan hanya membicarakan dua kekuatanmu.",
            "Menghindari topik membuat pewawancara curiga atau harus bertanya ulang.",
            50,
            "Pewawancara menanyakan langsung dan kamu tetap harus menjawabnya.",
            "Lebih baik akui celahnya secara singkat daripada diabaikan."
          ],
          [
            "d",
            "Mengatakan bahwa alat pelaporan pasti mudah dipelajari siapa saja.",
            "Meremehkan tantangan bisa terdengar tidak realistis dan kurang menghargai pekerjaan.",
            30,
            "Pewawancara meragukan kesadaranmu tentang kesulitan pekerjaan.",
            "Tunjukkan kepercayaan diri dengan bukti belajar, bukan dengan meremehkan."
          ]
        ],
        explanation:
          "Jawaban terbaik mengakui celah dengan jujur, memperkuat dua kebutuhan yang bisa dibuktikan, dan menunjukkan bukti kemampuan belajar. Mengarang pengalaman jauh lebih berisiko."
      }),
      scenarioChallenge({
        key: "w03-l03-a3",
        instruction: "Pilih respons yang paling tepat saat pewawancara menantang jawabanmu.",
        scenario:
          "Setelah kamu menjelaskan kecocokanmu, pewawancara berkata: 'Semua kandidat juga bilang begitu. Apa yang membuat Anda berbeda?'",
        options: [
          [
            "a",
            "Mengulang jawaban sebelumnya dengan kata-kata yang lebih tegas.",
            "Mengulang tidak menambah informasi dan bisa terdengar defensif.",
            20,
            "Pewawancara tetap belum mendapat pembeda yang jelas.",
            "Tambahkan bukti spesifik, bukan pengulangan."
          ],
          [
            "b",
            "Memberikan satu bukti spesifik yang belum disebut: angka, hasil, atau situasi yang khas.",
            "Tepat. Memberi bukti konkret baru adalah cara paling meyakinkan untuk menunjukkan perbedaan.",
            100,
            "Pewawancara mendapat alasan nyata untuk mengingatmu.",
            "Bukti spesifik membedakanmu dari kandidat lain yang juga berbicara umum."
          ],
          [
            "c",
            "Mengatakan bahwa kamu tidak tahu kandidat lain seperti apa.",
            "Jujur tetapi tidak konstruktif; pewawancara tidak mendapat informasi tentang dirimu.",
            30,
            "Percakapan berhenti di situ tanpa nilai tambah.",
            "Alihkan ke bukti nyata tentang dirimu sendiri."
          ],
          [
            "d",
            "Menyebut bahwa kamu lebih murah dan bisa mulai secepatnya.",
            "Harga dan kecepatan bisa jadi pertimbangan, tetapi bukan jawaban atas pertanyaan tentang kualitas.",
            20,
            "Pewawancara menilaimu tidak peka terhadap inti pertanyaan.",
            "Jawab nilai kerjamu, bukan sekadar ketersediaan."
          ]
        ],
        explanation:
          "Saat ditanya pembeda, hindari pengulangan. Satu bukti spesifik yang belum disebut biasanya paling meyakinkan karena memberi pewawancara alasan yang bisa diingat."
      })
    ],
    summaryPoints: [
      "Ambil tiga kebutuhan posisi dari lowongan dan pasangkan dengan bukti pengalamanmu.",
      "Fokus pada kecocokan dengan pekerjaan, bukan membandingkan diri dengan kandidat lain.",
      "Tunjukkan bukti, bukan niat atau klaim berlebihan."
    ],
    application: {
      challenge:
        "Baca ulang lowongan incaranmu, tulis tiga kebutuhan utama, lalu pasangkan satu bukti nyata untuk masing-masing.",
      reflection:
        "Kebutuhan mana yang belum punya bukti? Bagaimana kamu akan menjawabnya dengan jujur dan tetap menunjukkan potensi?"
    }
  },

  {
    title: "Why do you want this position & what do you know about our company",
    summary:
      "Dua pertanyaan ini menguji apakah kamu serius. Pelajari cara menghubungkan informasi tentang perusahaan dengan minat dan posisi yang konkret.",
    estimatedMinutes: 13,
    objectives: [
      "Meneliti informasi penting tentang perusahaan sebelum wawancara.",
      "Menghubungkan minat pribadi dengan peran dan kebutuhan perusahaan.",
      "Menyusun jawaban yang spesifik tanpa terdengar menjilat."
    ],
    materi: [
      p(
        "Pertanyaan 'mengapa Anda ingin posisi ini' dan 'apa yang Anda ketahui tentang perusahaan kami' sering dianggap serupa, padahal berbeda. Yang pertama tentang kecocokanmu dengan pekerjaan; yang kedua tentang riset dan ketertarikanmu terhadap perusahaan."
      ),
      h("Untuk pertanyaan tentang posisi"),
      ul(
        "Sebutkan tanggung jawab spesifik yang membuatmu tertarik.",
        "Hubungkan dengan pengalaman atau minatmu yang relevan.",
        "Sampaikan apa yang ingin kamu pelajari atau kembangkan di posisi tersebut."
      ),
      h("Untuk pertanyaan tentang perusahaan"),
      p(
        "Kamu tidak perlu menghafal semua fakta. Cukup pahami tiga hal: apa yang perusahaan lakukan, apa yang sedang mereka kejar saat ini, dan mengapa hal itu menarik bagimu."
      ),
      p(
        "Sumber informasi bisa berasal dari situs resmi, laporan tahunan, wawancara pimpinan, atau berita terkini. Hindari hanya menyebut 'perusahaan ini ternyata sudah berdiri sejak tahun 1990' tanpa mengaitkannya dengan dirimu."
      ),
      note(
        "Bukan menjilat",
        "Jangan memuji berlebihan tanpa dasar. Kalimat seperti 'perusahaan Anda luar biasa dan saya bangga bisa melamar' tidak menunjukkan riset. Sebutkan hal spesifik yang kamu ketahui lalu jelaskan kaitannya dengan minatmu.",
        "tip"
      ),
      p(
        "Jika menemukan hal yang belum kamu pahami, katakan dengan jujur. Misalnya, 'saya sempat membaca bahwa perusahaan sedang memperluas layanan ke wilayah timur; saya belum menemukan detailnya, tetapi tertarik memahami bagaimana tim bekerja menyiapkan perluasan seperti itu.'"
      ),
      p(
        "Hindari menyebut masalah perusahaan secara menggurui. Tujuannya menunjukkan ketertarikan, bukan mengkritik dari luar."
      )
    ],
    concepts: [
      {
        title: "Posisi dan perusahaan berbeda",
        body: "Pertanyaan posisi tentang kecocokan tugas; pertanyaan perusahaan tentang riset dan ketertarikan."
      },
      {
        title: "Tiga fakta cukup",
        body: "Apa yang dilakukan perusahaan, apa yang sedang mereka kejar, dan mengapa itu menarik bagimu."
      },
      {
        title: "Spesifik, bukan menjilat",
        body: "Sebutkan hal spesifik yang menimbulkan minat dan kaitkan dengan peranmu."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Apa yang Anda ketahui tentang perusahaan kami?'",
        answer:
          "Perusahaan ini luar biasa dan terkenal. Saya sudah lama mengagumi perusahaan ini dan sangat ingin bergabung.",
        verdict: "lemah",
        analysis:
          "Tidak ada informasi spesifik. Jawaban ini bisa dipakai untuk perusahaan mana pun dan menunjukkan tidak ada riset."
      },
      {
        situation: "Pertanyaan: 'Apa yang Anda ketahui tentang perusahaan kami?'",
        answer:
          "Saya membaca bahwa perusahaan sedang memperluas layanan ke kota-kota kecil dan membuka beberapa cabang baru. Saya tertarik karena posisi ini berhubungan langsung dengan pelanggan di cabang. Pengalaman saya melayani anggota koperasi membuat saya penasaran bagaimana standar layanan dijaga saat jangkauan bertambah.",
        verdict: "kuat",
        analysis:
          "Menyebut fakta spesifik, menghubungkannya dengan posisi dan pengalaman, serta menunjukkan rasa penasaran yang tulus."
      }
    ],
    commonMistakes: [
      {
        mistake: "Memberi pujian umum tentang perusahaan.",
        impact: "Terdengar tidak melakukan riset dan bisa dipakai untuk perusahaan mana pun.",
        fix: "Sebutkan satu atau dua fakta spesifik dan kaitkan dengan minatmu."
      },
      {
        mistake: "Menyebut gaji dan fasilitas sebagai alasan utama.",
        impact: "Motivasi terlihat transaksional dan kurang menunjukkan ketertarikan pada pekerjaan.",
        fix: "Fokus pada pekerjaan, tantangan, dan pengembangan diri; gaji dibahas di tahap penawaran."
      },
      {
        mistake: "Mengkritik perusahaan di awal.",
        impact: "Membuat pewawancara defensif dan hubungan memburuk.",
        fix: "Sampaikan ketertarikan atau pertanyaan secara netral dan sopan."
      }
    ],
    activities: [
      compareAnswers({
        key: "w03-l04-a1",
        instruction: "Bandingkan dua jawaban tentang perusahaan, lalu pilih yang lebih kuat.",
        question: "Apa yang Anda ketahui tentang perusahaan kami?",
        criteria: [
          "Memuat fakta spesifik yang menunjukkan riset",
          "Dihubungkan dengan posisi atau pengalaman kandidat",
          "Menunjukkan ketertarikan yang tulus, bukan pujian kosong"
        ],
        answers: [
          [
            "a",
            "Perusahaan ini sangat terkenal di bidang distribusi dan punya banyak cabang. Saya sangat ingin bekerja di perusahaan sebesar ini karena bisa membanggakan.",
            "Analisis: lemah. Fakta terlalu umum dan terkesan menjilat tanpa kaitan dengan posisi."
          ],
          [
            "b",
            "Saya membaca bahwa perusahaan memperluas jaringan distribusi ke wilayah timur tahun lalu. Karena posisi ini mengelola pengiriman, saya tertarik memahami bagaimana koordinasi pemasok dijalankan ketika jangkauannya lebih luas.",
            "Analisis: kuat. Fakta spesifik, dikaitkan dengan posisi, dan menunjukkan rasa penasaran yang relevan."
          ],
          [
            "c",
            "Perusahaan ini didirikan tahun 1990 dan sekarang punya 500 karyawan. Saya tahu itu dari profil perusahaan.",
            "Analisis: kurang. Fakta memang spesifik tetapi tidak dihubungkan dengan posisi atau minat."
          ]
        ],
        better: "b",
        explanation:
          "Jawaban terkuat memuat fakta spesifik yang menunjukkan riset dan menghubungkannya dengan posisi yang dilamar. Fakta tanpa kaitan tidak memberi nilai tambah."
      }),
      chooseBest({
        key: "w03-l04-a2",
        instruction: "Pilih jawaban yang paling tepat untuk pertanyaan 'mengapa Anda ingin posisi ini' pada posisi staf gudang.",
        question: "Mengapa Anda ingin posisi ini?",
        options: [
          ["a", "Karena posisi ini tidak membutuhkan banyak bicara dan saya orangnya pendiam.", "Alasan pribadi yang tidak menunjukkan minat pada pekerjaan atau kontribusi."],
          ["b", "Karena posisi ini mengelola penerimaan dan pencatatan barang. Saya pernah membantu pencatatan stok di usaha keluarga dan menikmati pekerjaan yang rapi dan terukur.", "Kuat. Menyebut tanggung jawab spesifik dan menghubungkannya dengan pengalaman."],
          ["c", "Karena saya butuh pekerjaan segera dan akan menerima pekerjaan apa pun.", "Menunjukkan motivasi rendah dan tidak ada ketertarikan pada posisi."],
          ["d", "Karena saya melihat gajinya cukup tinggi dan jam kerjanya tetap.", "Alasan berbasis fasilitas, bukan minat pada pekerjaan."]
        ],
        correct: "b"
      }),
      reflection({
        key: "w03-l04-a3",
        instruction: "Jawab pertanyaan refleksi berikut.",
        questions: [
          ["q1", "Sebutkan satu fakta spesifik yang kamu ketahui tentang perusahaan incaranmu dan bagaimana fakta itu berkaitan dengan posisi tersebut."],
          ["q2", "Jika pewawancara bertanya mengapa kamu ingin posisi ini, tanggung jawab spesifik mana yang akan kamu sebut lebih dulu?"]
        ]
      })
    ],
    summaryPoints: [
      "Pertanyaan tentang posisi menguji kecocokan; pertanyaan tentang perusahaan menguji riset dan ketertarikan.",
      "Cukup pahami tiga hal: apa yang dilakukan perusahaan, apa yang sedang dikejar, dan mengapa itu menarik.",
      "Sebutkan fakta spesifik dan kaitkan dengan peran, bukan memuji tanpa dasar."
    ],
    application: {
      challenge:
        "Luangkan 15 menit untuk membaca situs resmi dan satu berita terbaru tentang perusahaan incaran, lalu tulis tiga fakta yang menarik bagimu.",
      reflection:
        "Bagaimana fakta-fakta tersebut terhubung dengan pekerjaan di posisi yang kamu lamar?"
    }
  },

  {
    title: "What motivates you dan motivasi kerja yang sehat",
    summary:
      "Pertanyaan motivasi menguji apakah alasanmu bertahan saat kerja menjadi rutin dan sulit. Pelajari cara menjelaskan motivasi yang realistis dan relevan.",
    estimatedMinutes: 12,
    objectives: [
      "Membedakan motivasi internal yang sehat dan alasan dangkal.",
      "Menjelaskan motivasi dengan contoh perilaku.",
      "Menghindari jawaban yang terdengar hanya mencari fasilitas."
    ],
    materi: [
      p(
        "Setiap orang termotivasi oleh hal berbeda: rasa pencapaian, kesempatan belajar, keamanan, kerja sama tim, atau pengaruh positif. Pewawancara tidak mencari motivasi yang mulia; ia ingin tahu apakah motivasi itu akan bertahan di pekerjaan ini."
      ),
      p(
        "Motivasi yang sehat biasanya berasal dari dalam, seperti rasa puas menyelesaikan pekerjaan dengan baik, senang mengembangkan diri, atau bangga membantu orang lain. Motivasi eksternal seperti gaji dan fasilitas tidak salah, tetapi kurang menunjukkan mengapa kamu akan bertahan saat pekerjaan terasa melelahkan."
      ),
      h("Cara menjawab tanpa terdengar klise"),
      ul(
        "Sebutkan satu motivasi utama yang paling benar untukmu.",
        "Ceritakan contoh kecil kapan motivasi itu terasa nyata.",
        "Hubungkan dengan jenis pekerjaan yang dilamar."
      ),
      p(
        "Contoh: 'Saya termotivasi saat melihat pekerjaan yang berantakan menjadi rapi. Waktu membantu mengelola arsip organisasi, saya merasa puas ketika semua dokumen akhirnya mudah dicari. Karena itu saya tertarik dengan posisi yang banyak menata data dan prosedur.'"
      ),
      note(
        "Jangan mengarang motivasi yang tidak kamu rasakan",
        "Pewawancara dapat menanyakannya lagi dengan cara berbeda. Pilih motivasi yang benar-benar kamu rasakan, lalu sampaikan dengan contoh.",
        "warning"
      ),
      p(
        "Jawaban yang baik juga memperhitungkan konteks pekerjaan. Kandidat yang menyebut suka tantangan cepat selesai perlu memastikan pekerjaan yang dilamar memang memberi ruang variasi. Jika pekerjaan lebih rutin, tekankan motivasi seperti ketelitian dan konsistensi."
      ),
      p(
        "Hindari menjawab 'motivasi saya adalah uang'. Bisa jadi itu benar sebagian, tetapi sampaikan hal lain yang juga penting: kepastian, pengembangan, atau kontribusi, lalu kaitkan dengan komitmenmu."
      )
    ],
    concepts: [
      {
        title: "Motivasi internal dan eksternal",
        body: "Motivasi internal lebih tahan lama saat pekerjaan berat; motivasi eksternal wajar tetapi tidak cukup untuk menjelaskan komitmen."
      },
      {
        title: "Contoh perilaku",
        body: "Motivasi lebih meyakinkan bila dibuktikan dengan cerita singkat saat motivasi itu terasa nyata."
      },
      {
        title: "Sesuai konteks pekerjaan",
        body: "Sesuaikan motivasi yang ditonjolkan dengan sifat pekerjaan yang dilamar."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Apa yang memotivasi Anda?'",
        answer:
          "Uang. Saya ingin cepat kaya dan bisa membeli apa saja yang saya mau.",
        verdict: "lemah",
        analysis:
          "Jujur, tetapi tidak menjelaskan komitmen pada pekerjaan. Pewawancara tidak mendapat gambaran apakah kamu akan bertahan saat pekerjaan sulit atau rutin."
      },
      {
        situation: "Pertanyaan: 'Apa yang memotivasi Anda?'",
        answer:
          "Saya termotivasi ketika pekerjaan saya memudahkan orang lain. Saat menjadi bendahara organisasi, saya menata ulang pencatatan iuran agar bendahara berikutnya tidak kesulitan. Saya merasa puas melihat sistem itu tetap dipakai setelah saya selesai. Karena itu saya tertarik dengan pekerjaan administrasi yang berdampak pada kelancaran kerja tim.",
        verdict: "kuat",
        analysis:
          "Motivasi internal yang jelas, ada contoh nyata, dan dihubungkan dengan pekerjaan yang dilamar. Tidak terasa dibuat-buat."
      }
    ],
    commonMistakes: [
      {
        mistake: "Menjawab hanya dengan uang atau fasilitas.",
        impact: "Pewawancara meragukan komitmen dan ketertarikan pada pekerjaan.",
        fix: "Sebutkan motivasi lain yang juga benar, lalu kaitkan dengan pekerjaan."
      },
      {
        mistake: "Memakai motivasi yang terdengar mulia tetapi tanpa contoh.",
        impact: "Jawaban terasa kosong dan tidak meyakinkan.",
        fix: "Sertakan satu contoh kecil saat motivasi itu terasa nyata."
      },
      {
        mistake: "Menyesuaikan motivasi dengan lowongan tanpa memeriksa kejujuran diri.",
        impact: "Jawaban terdengar palsu dan tidak konsisten di pertanyaan lain.",
        fix: "Pilih motivasi yang benar-benar kamu rasakan dan relevan dengan posisi."
      }
    ],
    activities: [
      compareAnswers({
        key: "w03-l05-a1",
        instruction: "Bandingkan dua jawaban tentang motivasi, lalu pilih yang lebih meyakinkan.",
        question: "Apa yang memotivasi Anda dalam bekerja?",
        criteria: [
          "Motivasi terdengar tulus dan bukan sekadar fasilitas",
          "Ada contoh perilaku atau pengalaman",
          "Relevan dengan pekerjaan yang dilamar"
        ],
        answers: [
          [
            "a",
            "Saya ingin cepat kaya dan punya banyak aset. Itu yang membuat saya semangat bekerja.",
            "Analisis: lemah. Fokus pada hasil pribadi tanpa menjelaskan motivasi kerja atau kontribusi."
          ],
          [
            "b",
            "Saya termotivasi saat pekerjaan saya membuat tim lebih lancar. Saat magang, saya membuat template surat yang akhirnya dipakai seluruh divisi untuk mempercepat balasan ke pelanggan. Saya ingin terus bekerja di peran yang berdampak langsung pada kelancaran kerja orang lain.",
            "Analisis: kuat. Motivasi internal, contoh nyata dengan hasil, dan relevansi yang jelas."
          ],
          [
            "c",
            "Saya termotivasi untuk membanggakan orang tua saya.",
            "Analisis: tulus tetapi kurang relevan dengan pekerjaan. Perlu dihubungkan dengan perilaku kerja."
          ]
        ],
        better: "b",
        explanation:
          "Motivasi yang meyakinkan menggabungkan ketulusan, contoh perilaku nyata, dan relevansi dengan pekerjaan. Motivasi berbasis fasilitas atau yang tidak berkaitan dengan pekerjaan kurang memberi gambaran komitmen."
      }),
      chooseBest({
        key: "w03-l05-a2",
        instruction: "Pilih jawaban yang paling tepat untuk pertanyaan motivasi pada posisi yang pekerjaannya cukup rutin.",
        question: "Apa yang membuat Anda tetap termotivasi saat pekerjaan terasa berulang?",
        options: [
          ["a", "Saya cepat bosan, jadi saya akan mencari tantangan baru di luar tugas.", "Menunjukkan risiko ketidakbetahan pada pekerjaan rutin."],
          ["b", "Saya menemukan kepuasan saat pekerjaan berulang dikerjakan dengan konsisten dan rapi, misalnya menjaga catatan tetap akurat setiap hari.", "Kuat. Motivasi yang realistis untuk pekerjaan rutin, yaitu ketelitian dan konsistensi."],
          ["c", "Saya hanya semangat kalau ada bonus.", "Motivasi bersifat transaksional dan tidak menunjukkan komitmen pada kualitas kerja."],
          ["d", "Saya tidak tahu, yang penting saya bekerja.", "Menghindari pertanyaan dan tidak menunjukkan kesadaran diri."]
        ],
        correct: "b"
      }),
      scenarioChallenge({
        key: "w03-l05-a3",
        instruction: "Pilih respons yang paling tepat saat pewawancara menantang motivasimu.",
        scenario:
          "Setelah kamu menjelaskan motivasi untuk membantu tim bekerja lebih lancar, pewawancara berkata: 'Terdengar bagus, tapi tim kami banyak bekerja sendiri-sendiri. Apakah Anda tetap cocok?'",
        options: [
          [
            "a",
            "Mengatakan bahwa pewawancara salah memahami jawabanmu dan mengulang motivasi tadi.",
            "Defensif dan tidak menanggapi konteks baru yang diberikan pewawancara.",
            20,
            "Pewawancara menilai kamu tidak mau mendengar kondisi tim yang sebenarnya.",
            "Tanggapi konteks baru dengan menyesuaikan jawaban."
          ],
          [
            "b",
            "Mengakui perbedaan kondisi tim, lalu menjelaskan bagaimana motivasi yang sama tetap berlaku: merapikan pekerjaan sendiri agar mudah dilanjutkan orang lain dan berbagi catatan saat serah terima.",
            "Tepat. Menunjukkan motivasi tetap relevan di kondisi berbeda dan fleksibilitas bekerja.",
            100,
            "Pewawancara melihat kamu bisa menyesuaikan diri dengan kondisi nyata tim.",
            "Jawaban yang baik mengakui konteks baru dan menunjukkan adaptasi."
          ],
          [
            "c",
            "Mengatakan tidak masalah dan kamu bisa bekerja sendiri atau tim.",
            "Terlalu umum dan tidak menunjukkan cara motivasi tetap bekerja.",
            40,
            "Pewawancara tidak yakin kamu benar-benar memahami kondisi tim.",
            "Beri contoh konkret bagaimana motivasi itu terwujud dalam kerja mandiri."
          ],
          [
            "d",
            "Menanyakan apakah pewawancara yakin posisi ini cocok untukmu.",
            "Terkesan menantang balik dan mengalihkan tanggung jawab jawaban.",
            10,
            "Suasana menjadi tidak nyaman dan kamu terlihat kurang percaya diri.",
            "Jawab dengan tenang, bukan menantang balik."
          ]
        ],
        explanation:
          "Pertanyaan lanjutan menguji apakah motivasimu benar-benar kamu pahami. Tunjukkan bahwa motivasi yang sama bisa diwujudkan dalam kondisi kerja yang berbeda dengan contoh perilaku."
      })
    ],
    summaryPoints: [
      "Motivasi yang bertahan saat pekerjaan berat biasanya berasal dari dalam.",
      "Motivasi meyakinkan bila disertai contoh perilaku dan relevan dengan pekerjaan.",
      "Sesuaikan penekanan motivasi dengan sifat pekerjaan yang dilamar."
    ],
    application: {
      challenge:
        "Tulis satu motivasi utama yang paling jujur untukmu, lalu cari satu contoh dari pengalamanmu yang membuktikannya.",
      reflection:
        "Apakah motivasi itu tetap berlaku jika pekerjaanmu nanti banyak berulang? Jelaskan bagaimana."
    }
  }
]);
