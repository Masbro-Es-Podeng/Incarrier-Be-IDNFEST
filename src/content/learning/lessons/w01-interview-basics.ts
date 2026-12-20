import {
  buildAnswer,
  chooseBest,
  compareAnswers,
  h,
  independentPractice,
  note,
  ol,
  p,
  q,
  reflection,
  scenarioChallenge,
  spotMistake,
  tbl,
  ul,
  whatWouldYouSay,
  worldLessons
} from "../builders.js";

export const interviewBasicsLessons = worldLessons("interview-basics", [
  /* ---------------------------------------------------------------- */
  {
    title: "Apa yang sebenarnya dinilai dalam wawancara",
    summary:
      "Wawancara bukan ujian hafalan. Pewawancara menilai bukti kemampuan, cara berpikir, dan risiko kerja sama dengan tim.",
    estimatedMinutes: 12,
    objectives: [
      "Menjelaskan tiga hal utama yang dinilai pewawancara.",
      "Membedakan klaim tanpa bukti dan bukti yang relevan.",
      "Mengubah kualitas diri menjadi contoh perilaku yang dapat diverifikasi."
    ],
    materi: [
      p(
        "Banyak kandidat mengira wawancara mengukur seberapa pintar mereka menjawab. Kenyataannya, pewawancara mencoba menjawab satu pertanyaan besar: apakah orang ini mampu, mau, dan aman untuk mengerjakan pekerjaan ini bersama tim kami?"
      ),
      h("Tiga lapis penilaian"),
      ol(
        "Kompetensi: apakah kamu punya kemampuan yang dibutuhkan untuk tugas inti posisi tersebut.",
        "Cara berpikir: bagaimana kamu memecah masalah, memilih prioritas, dan menjelaskan alasan.",
        "Risiko kerja sama: apakah kamu bisa dipercaya, mau belajar, dan tidak menimbulkan masalah bagi tim."
      ),
      p(
        "Setiap jawabanmu akan dibaca lewat tiga lapis ini. Karena itu jawaban yang paling meyakinkan biasanya bukan yang paling panjang, melainkan yang menghubungkan kemampuan dengan contoh nyata."
      ),
      note(
        "Bukti mengalahkan klaim",
        "Kalimat 'saya orang yang teliti' adalah klaim. Kalimat 'saya memeriksa ulang 40 laporan bulanan dan menemukan 3 kesalahan sebelum dikirim' adalah bukti. Pewawancara mempercayai bukti.",
        "tip"
      ),
      h("Dari kualitas ke bukti"),
      tbl(
        ["Yang ingin kamu tunjukkan", "Klaim umum", "Bukti yang bisa diceritakan"],
        [
          ["Bertanggung jawab", "Saya orangnya bertanggung jawab", "Saya mengambil alih laporan yang tertunda saat rekan berhalangan dan mengirimkannya tepat waktu"],
          ["Mampu bekerja di bawah tekanan", "Saya tahan tekanan", "Saat tenggat dipotong dua hari, saya memecah pekerjaan dan mengatur ulang prioritas tim"],
          ["Mau belajar", "Saya cepat belajar", "Saya mempelajari alat baru dalam satu minggu untuk menyelesaikan tugas yang membutuhkannya"]
        ]
      ),
      p(
        "Perhatikan pola di tabel: setiap bukti menjawab situasi apa, apa yang kamu lakukan, dan apa hasilnya. Itu sebabnya metode STAR akan menjadi tulang punggung banyak jawabanmu nanti."
      ),
      q(
        "Wawancara yang baik bukan tentang menemukan kandidat sempurna, melainkan memahami bagaimana kandidat berpikir dan bekerja."
      ),
      p(
        "Terakhir, wawancara bersifat dua arah. Kamu juga menilai apakah posisi dan lingkungan kerja tersebut cocok untukmu. Sikap ini membuatmu lebih tenang dan tidak terdengar seperti sedang memohon."
      )
    ],
    concepts: [
      {
        title: "Tiga lapis penilaian",
        body: "Kompetensi (mampu), cara berpikir (cara kamu memutuskan), dan risiko kerja sama (aman untuk tim). Jawaban yang baik menyentuh minimal dua lapis."
      },
      {
        title: "Bukti spesifik",
        body: "Gunakan situasi, tindakan, dan hasil yang nyata. Angka tidak wajib, tetapi detail tertentu membuat cerita lebih dipercaya."
      },
      {
        title: "Wawancara dua arah",
        body: "Kamu juga menilai kecocokan. Posisi ini membuatmu bertanya dengan tenang, bukan sekadar mencari penerimaan."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: Apa kelebihan Anda?",
        answer:
          "Saya orang yang teliti dan bertanggung jawab. Saya selalu berusaha menyelesaikan pekerjaan tepat waktu dan tidak suka menunda.",
        verdict: "lemah",
        analysis:
          "Jawaban ini berisi dua klaim umum tanpa bukti. Hampir semua kandidat bisa mengucapkannya, sehingga pewawancara tidak mendapat informasi untuk membedakanmu dari kandidat lain."
      },
      {
        situation: "Pertanyaan: Apa kelebihan Anda?",
        answer:
          "Ketelitian saya paling terlihat saat memeriksa laporan bulanan. Saya membuat daftar cek sendiri, dan dalam enam bulan terakhir tiga kesalahan angka tertangkap sebelum laporan dikirim ke klien.",
        verdict: "kuat",
        analysis:
          "Klaim 'teliti' langsung dibuktikan dengan perilaku spesifik (daftar cek) dan hasil yang terukur. Jawaban juga tetap singkat sehingga mudah diikuti."
      }
    ],
    commonMistakes: [
      {
        mistake: "Menceritakan sifat tanpa contoh.",
        impact: "Pewawancara menganggap jawabanmu kosong dan tidak bisa dibedakan dari kandidat lain.",
        fix: "Setelah menyebut satu kualitas, langsung tambahkan satu contoh perilaku yang nyata."
      },
      {
        mistake: "Menganggap jawaban panjang berarti meyakinkan.",
        impact: "Jawaban berputar membuat pendengar kehilangan inti yang ingin kamu sampaikan.",
        fix: "Ketahui satu pesan utama per jawaban, lalu dukung dengan satu contoh."
      },
      {
        mistake: "Berbicara seolah hanya dinilai, bukan menilai.",
        impact: "Kamu tidak bertanya dan tidak menilai kecocokan, sehingga terlihat kurang dewasa dalam memilih pekerjaan.",
        fix: "Siapkan pertanyaan yang jujur tentang peran, tim, dan ekspektasi."
      }
    ],
    activities: [
      chooseBest({
        key: "w01-l01-a1",
        instruction: "Pilih jawaban yang paling kuat untuk pertanyaan wawancara ini.",
        question: "Apa yang membuat Anda cocok untuk posisi ini?",
        options: [
          [
            "a",
            "Saya orang yang rajin, disiplin, dan mudah beradaptasi dengan lingkungan baru.",
            "Itu klaim umum tanpa bukti. Tiga sifat disebut sekaligus tetapi tidak ada satu pun yang ditunjukkan melalui contoh."
          ],
          [
            "b",
            "Saat magang, saya mengelola jadwal konten untuk tiga kanal. Saya membuat kalender sederhana sehingga tidak ada konten yang terlewat selama dua bulan.",
            "Ini kuat: ada situasi, tindakan spesifik, dan hasil yang bisa diverifikasi. Kualitas yang relevan (terorganisir) muncul dari bukti."
          ],
          [
            "c",
            "Saya yakin bisa melakukan apa pun selama diberi kesempatan dan dilatih.",
            "Terkesan antusias, tetapi tidak menunjukkan kemampuan apa pun dan mengalihkan beban pembuktian ke perusahaan."
          ]
        ],
        correct: "b"
      }),
      spotMistake({
        key: "w01-l01-a2",
        instruction: "Tandai semua kesalahan yang ada pada jawaban kandidat berikut.",
        question: "Ceritakan tentang diri Anda.",
        scenario:
          "Kandidat menjawab: 'Nama saya Rani, lulusan baru yang supel dan pekerja keras. Saya percaya setiap orang bisa sukses asal mau berusaha. Saya juga suka belajar hal baru.'",
        options: [
          ["a", "Tidak ada contoh atau bukti spesifik.", "Benar, ini kesalahan. Semua kalimat berupa klaim umum yang tidak menunjukkan perilaku nyata."],
          ["b", "Tidak menjelaskan relevansi dengan posisi yang dilamar.", "Benar, ini kesalahan. Jawaban tidak menghubungkan diri dengan pekerjaan yang sedang dibicarakan."],
          ["c", "Terlalu memakai istilah teknis.", "Salah, bukan ini masalahnya. Jawaban justru tidak memuat detail teknis atau bukti sama sekali."],
          ["d", "Menyebut nama diri secara wajar.", "Salah, menyebut nama di awal perkenalan adalah hal yang wajar dan tidak menjadi masalah."]
        ],
        correct: ["a", "b"]
      }),
      reflection({
        key: "w01-l01-a3",
        instruction: "Jawab pertanyaan refleksi berikut dengan jujur. Tidak ada penilaian benar-salah di sini.",
        questions: [
          ["q1", "Sebutkan satu kualitas diri yang ingin kamu tunjukkan di wawancara, lalu tulis satu contoh nyata yang membuktikannya."],
          ["q2", "Dari tiga lapis penilaian (kompetensi, cara berpikir, risiko kerja sama), mana yang paling lemah kamu tunjukkan selama ini? Mengapa?"]
        ]
      })
    ],
    summaryPoints: [
      "Wawancara menilai kompetensi, cara berpikir, dan risiko kerja sama.",
      "Bukti perilaku spesifik lebih dipercaya daripada klaim sifat.",
      "Wawancara bersifat dua arah, jadi kamu juga menilai kecocokan."
    ],
    application: {
      challenge:
        "Sebelum wawancara, tulis tiga kualitas terbaikmu dan satu bukti nyata untuk masing-masing dalam satu kalimat.",
      reflection:
        "Setelah wawancara, jawab: bukti mana yang paling berhasil membuat pewawancara menanggapi dengan pertanyaan lanjutan?"
    }
  },

  /* ---------------------------------------------------------------- */
  {
    title: "Alur wawancara kerja: dari screening hingga penawaran",
    summary:
      "Setiap tahap wawancara punya tujuan berbeda. Memahami urutannya membantumu menyiapkan jawaban yang tepat dan tidak panik saat ada tahap yang tidak terduga.",
    estimatedMinutes: 11,
    objectives: [
      "Menguraikan tahapan umum proses rekrutmen dan tujuan tiap tahap.",
      "Menyesuaikan penekanan jawaban sesuai jenis wawancaranya.",
      "Menyiapkan pertanyaan yang tepat untuk tiap tahap."
    ],
    materi: [
      p(
        "Saat melamar kerja, kamu akan berhadapan dengan rangkaian tahap, bukan satu wawancara tunggal. Perusahaan kecil mungkin menggabungkannya, sementara perusahaan besar memisahkannya dengan tegas."
      ),
      h("Urutan yang paling umum"),
      ol(
        "Screening awal: pemeriksaan cepat kecocokan dasar, biasanya lewat telepon atau video singkat.",
        "Wawancara HR: motivasi, sikap, ketersediaan, dan ekspektasi gaji.",
        "Wawancara teknis atau user: kemampuan yang relevan dengan pekerjaan sehari-hari.",
        "Wawancara manajer atau panel: cara berpikir, kepemimpinan, dan risiko kerja sama.",
        "Diskusi penawaran: gaji, tunjangan, tanggal mulai, dan negosiasi."
      ),
      tbl(
        ["Tahap", "Yang dinilai", "Persiapan minimalmu"],
        [
          ["Screening awal", "Kesesuaian dasar dan antusiasme", "Ringkasan 60 detik, konfirmasi ketersediaan, rentang gaji yang sudah dipikirkan"],
          ["HR interview", "Motivasi, sikap, stabilitas", "Alasan melamar, rencana karier dekat, jawaban jujur soal jeda atau pindah kerja"],
          ["User / teknis", "Kemampuan bekerja", "Dua atau tiga contoh proyek nyata dan cara kamu menyelesaikannya"],
          ["Manajer / panel", "Cara berpikir dan kerja sama", "Cerita konflik, kegagalan, dan cara mengambil keputusan"],
          ["Penawaran", "Kesepakatan bersama", "Batas bawah gaji, prioritas tunjangan, kesiapan mulai"]
        ]
      ),
      note(
        "Screening bukan formalitas",
        "Pewawancara screening sering memutuskan lanjut atau tidak hanya dari percakapan lima sampai sepuluh menit. Perlakukan seperti wawancara penuh.",
        "warning"
      ),
      p(
        "Setiap tahap juga memberimu informasi. Pertanyaan yang diajukan menunjukkan apa yang paling dihargai perusahaan. Catat setelah tiap tahap, karena itu bahan berharga untuk tahap berikutnya."
      ),
      p(
        "Jika ada tahap yang tampak tidak biasa, misalnya wawancara panel atau studi kasus mendadak, tidak perlu panik. Tanyakan formatnya sejak awal atau siapkan contoh yang bisa bicara di berbagai format."
      )
    ],
    concepts: [
      {
        title: "Tahap punya tujuan berbeda",
        body: "Screening menguji kecocokan dasar, HR menguji sikap dan motivasi, user menguji kemampuan, manajer menguji cara berpikir, penawaran menguji kesepakatan."
      },
      {
        title: "Penekanan jawaban menyesuaikan tahap",
        body: "Di HR tonjolkan motivasi dan sikap; di user tonjolkan bukti kemampuan; di panel tonjolkan cara berpikir."
      },
      {
        title: "Persiapan bertahap",
        body: "Setelah setiap tahap, catat pertanyaan yang muncul dan hal yang ingin ditanyakan di tahap berikutnya."
      }
    ],
    examples: [
      {
        situation: "Telepon screening: 'Bisa ceritakan singkat mengapa Anda tertarik pada posisi ini?'",
        answer:
          "Saya tertarik pada peran ini karena kombinasi pekerjaan analisis yang intens selama dua tahun terakhir sesuai dengan minat saya, dan posisi ini membutuhkan kemampuan menyusun laporan yang sudah sering saya kerjakan. Saya melihat tanggung jawabnya lebih luas, dan itu yang sedang saya cari.",
        verdict: "kuat",
        analysis:
          "Jawaban tidak menjabarkan riwayat hidup, tetapi langsung menghubungkan pengalaman sebelumnya dengan tanggung jawab posisi. Cocok untuk screening yang waktunya singkat."
      },
      {
        situation: "Wawancara panel: 'Ceritakan konflik dengan rekan kerja dan bagaimana Anda menanganinya.'",
        answer:
          "Saya jarang sekali konflik dengan rekan kerja. Saya selalu berusaha menghindari konflik.",
        verdict: "lemah",
        analysis:
          "Menghindari pertanyaan justru menimbulkan kecurigaan. Panel ingin melihat cara kamu mengelola perbedaan, bukan apakah kamu pernah terlibat konflik."
      }
    ],
    commonMistakes: [
      {
        mistake: "Menganggap semua tahap sama.",
        impact: "Jawaban yang terlalu teknis di wawancara HR atau terlalu normatif di wawancara teknis membuatmu tampak tidak sesuai.",
        fix: "Sesuaikan bukti yang ditonjolkan dengan tujuan tahap yang sedang dihadapi."
      },
      {
        mistake: "Menjawab screening seperti wawancara penuh.",
        impact: "Cerita yang berpanjang-panjang membuat pewawancara sulit menggali informasi dalam waktu terbatas.",
        fix: "Di tahap awal, gunakan jawaban 30 sampai 60 detik dan biarkan pewawancara bertanya lebih lanjut."
      },
      {
        mistake: "Lupa mencatat informasi di setiap tahap.",
        impact: "Kamu kehilangan bahan untuk menyesuaikan jawaban di tahap berikutnya.",
        fix: "Setelah wawancara, catat pertanyaan yang muncul dan gaya pewawancaranya."
      }
    ],
    activities: [
      chooseBest({
        key: "w01-l02-a1",
        instruction: "Pilih tujuan utama wawancara HR.",
        question: "Mengapa perusahaan melakukan wawancara HR selain wawancara user?",
        options: [
          ["a", "Untuk menguji kemampuan teknis secara detail.", "Salah. Pengujian kemampuan teknis biasanya dilakukan oleh user atau tim teknis."],
          ["b", "Untuk menilai motivasi, sikap, stabilitas, dan kecocokan dengan budaya kerja.", "Benar. HR berfokus pada motivasi, sikap, ketersediaan, dan ekspektasi."],
          ["c", "Untuk menolak kandidat sebanyak mungkin.", "Salah. Tujuan screening dan HR adalah menyaring kecocokan, bukan menolak sebanyak mungkin."],
          ["d", "Untuk langsung menetapkan gaji akhir.", "Salah. Gaji biasanya dibahas di tahap penawaran, walau ekspektasinya bisa ditanyakan lebih awal."]
        ],
        correct: "b"
      }),
      buildAnswer({
        key: "w01-l02-a2",
        instruction: "Susun urutan tahap wawancara yang paling umum dari awal sampai akhir.",
        scenario:
          "Kamu melamar ke perusahaan menengah untuk posisi yang mengutamakan analisis laporan. Perusahaan memberi tahu bahwa prosesnya terdiri dari lima tahap.",
        parts: [
          ["a", "Wawancara user atau tim teknis"],
          ["b", "Diskusi penawaran"],
          ["c", "Screening awal"],
          ["d", "Wawancara manajer atau panel"],
          ["e", "Wawancara HR"]
        ],
        order: ["c", "e", "a", "d", "b"],
        explanation:
          "Proses paling umum dimulai dari screening, lalu HR untuk motivasi dan sikap, kemudian user atau teknis untuk kemampuan, manajer atau panel untuk cara berpikir, dan diakhiri penawaran."
      }),
      whatWouldYouSay({
        key: "w01-l02-a3",
        instruction: "Pilih respons yang paling tepat untuk telepon screening singkat.",
        scenario:
          "Seorang perekrut menelepon saat jam istirahatmu. Ia meminta ringkasan singkat tentang dirimu dan mengapa melamar posisi ini.",
        question: "Bisa ceritakan singkat tentang diri Anda?",
        options: [
          [
            "a",
            "Saya mulai sejak SMA, lalu kuliah di jurusan manajemen. Setelah itu saya magang di dua tempat, dan sekarang saya mencari pekerjaan yang lebih menantang.",
            "Terlalu bertele-tele dan tidak relevan. Screening tidak punya waktu untuk riwayat hidup.",
            40,
            "Perekrut mencatat 'tidak fokus' dan cepat memindahkanmu ke kandidat berikutnya.",
            "Jawaban membahas riwayat, bukan hubungan antara pengalaman dengan kebutuhan posisi."
          ],
          [
            "b",
            "Saya dua tahun mengerjakan laporan bulanan untuk tim penjualan dan terbiasa memeriksa 30 sampai 40 angka per laporan. Saya melihat posisi ini membutuhkan ketelitian yang sama, jadi saya tertarik.",
            "Tepat: singkat, menyebut bukti yang relevan, lalu menghubungkannya dengan posisi.",
            100,
            "Perekrut mengajakmu lanjut ke tahap HR dan mencatatmu sebagai kandidat yang fokus.",
            "Jawaban menyatukan pengalaman, bukti, dan alasan melamar dalam waktu di bawah satu menit."
          ],
          [
            "c",
            "Maaf, saya sedang istirahat. Bisakah Anda menghubungi saya nanti malam?",
            "Kurang tepat. Meminta waktu boleh, tetapi menolak menjawab tanpa memberi konteks singkat tidak menunjukkan antusiasme.",
            40,
            "Perekrut menunda panggilan dan mungkin menemukan kandidat lain yang lebih responsif.",
            "Kesadaran waktu penting, tetapi cara menolaknya terlalu dingin. Sebaiknya minta maaf, beri ringkasan singkat, lalu ajukan jadwal ulang."
          ],
          [
            "d",
            "Saya orang yang mudah beradaptasi, pekerja keras, dan bisa bekerja dalam tim. Berapapun gajinya saya siap.",
            "Menunjukkan antusiasme tetapi tanpa bukti. Menyebut 'berapapun gajinya' justru mengurangi nilai tawarmu.",
            20,
            "Perekrut ragu akan keseriusanmu dan potensi negosiasi gaji nanti akan merugikanmu.",
            "Hindari klaim umum dan jangan menyerahkan gaji begitu saja di awal proses."
          ]
        ],
        explanation:
          "Screening yang efektif membutuhkan jawaban singkat yang langsung menghubungkan pengalaman dengan posisi, serta kesiapan mengelola waktu saat ditelepon."
      })
    ],
    summaryPoints: [
      "Proses rekrutmen umumnya berlapis: screening, HR, user, manajer atau panel, lalu penawaran.",
      "Tiap tahap punya tujuan berbeda sehingga penekanan jawabanmu harus berbeda.",
      "Catat pertanyaan dan gaya pewawancara setelah tiap tahap untuk persiapan berikutnya."
    ],
    application: {
      challenge:
        "Tulis ringkasan 60 detik yang bisa kamu pakai untuk telepon screening, lalu hafalkan intinya (bukan kata-per-kata).",
      reflection:
        "Tahap mana yang paling membuatmu gugup saat ini? Apa satu hal yang bisa kamu siapkan untuk mengurangi kegugupan itu?"
    }
  },

  /* ---------------------------------------------------------------- */
  {
    title: "Siapa yang duduk di seberangmu: HRD, user, dan manajer",
    summary:
      "Pewawancara berbeda punya kepentingan berbeda. Menyesuaikan cara menjawab dengan peran pewawancara membuat jawabanmu terasa tepat sasaran.",
    estimatedMinutes: 12,
    objectives: [
      "Membedakan fokus HRD, user, dan manajer saat wawancara.",
      "Menyesuaikan jenis bukti yang ditonjolkan untuk tiap pewawancara.",
      "Mengenali pertanyaan yang lebih cocok ditanyakan kepada tiap pihak."
    ],
    materi: [
      p(
        "Setiap pewawancara punya pertanyaan yang ingin dijawab untuk dirinya sendiri. HRD bertanya apakah kamu orang yang tepat dan akan bertahan; user bertanya apakah kamu bisa menyelesaikan pekerjaan; manajer bertanya apakah kamu bisa menjadi bagian tim yang aman."
      ),
      h("Tiga pewawancara, tiga kepentingan"),
      tbl(
        ["Pewawancara", "Pertanyaan dalam kepalanya", "Yang paling ia dengar darimu"],
        [
          ["HRD", "Apakah orang ini akan cocok bekerja di sini dan bertahan?", "Motivasi, sikap, stabilitas, ekspektasi, dan cara berkomunikasi"],
          ["User atau rekan kerja", "Apakah orang ini bisa mengerjakan tugasnya sejak awal?", "Contoh pekerjaan nyata, cara memecahkan masalah, kualitas hasil"],
          ["Manajer atau pimpinan", "Apakah saya bisa mempercayai orang ini di tim saya?", "Cara berpikir, kepemimpinan, tanggung jawab, kerja sama, inisiatif"]
        ]
      ),
      p(
        "Karena itu, jawaban yang sama bisa ditekankan berbeda. Saat bercerita tentang proyek, di hadapan user kamu menonjolkan apa yang kamu kerjakan dan hasilnya; di hadapan manajer kamu menambahkan bagaimana kamu mengambil keputusan, mengelola orang, dan mengatasi hambatan."
      ),
      note(
        "Panel campuran",
        "Jika HRD dan user duduk bersama, pilih penekanan yang bisa dinikmati keduanya: bukti hasil yang jelas disertai alasan keputusan dan sikap kerja.",
        "tip"
      ),
      h("Pertanyaan yang cocok untuk tiap pihak"),
      ul(
        "HRD: prospek karier, proses onboarding, tunjangan, budaya kerja, dan alur kerja tim.",
        "User: tugas harian, tantangan terbesar di posisi ini, alat yang dipakai, dan ukuran keberhasilan.",
        "Manajer: prioritas tiga bulan pertama, harapan terhadap tim, dan cara umpan balik diberikan."
      ),
      p(
        "Jangan bertanya hal yang sudah jelas di lowongan. Pertanyaan yang baik menunjukkan bahwa kamu sudah membaca deskripsi pekerjaan dan sedang menilai kecocokan secara serius."
      )
    ],
    concepts: [
      {
        title: "Kepentingan berbeda",
        body: "HRD menjaga kecocokan dan stabilitas, user menjaga kemampuan kerja, manajer menjaga keamanan tim. Sesuaikan bukti dengan kepentingan itu."
      },
      {
        title: "Cerita yang sama, penekanan berbeda",
        body: "Gunakan cerita pengalaman yang sama, lalu geser penekanannya: hasil untuk user, proses dan alasan untuk manajer, motivasi untuk HRD."
      },
      {
        title: "Pertanyaan yang relevan",
        body: "Tanyakan hal yang tidak ada di lowongan dan menunjukkan kamu menilai peran tersebut secara nyata."
      }
    ],
    examples: [
      {
        situation: "Manajer bertanya: 'Bagaimana Anda mengelola tugas yang bertabrakan?'",
        answer:
          "Saya selalu mengerjakan yang paling mudah dulu supaya cepat selesai, lalu yang sulit nanti.",
        verdict: "bisa-diperbaiki",
        analysis:
          "Jawaban ini tidak mempertimbangkan dampak. Manajer ingin mendengar cara menilai prioritas berdasarkan urgensi dan kepentingan orang lain, bukan berdasarkan mudah-sulit."
      },
      {
        situation: "Manajer bertanya: 'Bagaimana Anda mengelola tugas yang bertabrakan?'",
        answer:
          "Saat memegang tiga laporan sekaligus, saya memperjelas tenggat dan dampak setiap laporan ke pemiliknya, lalu berdiskusi dengan atasan untuk menetapkan urutan. Yang ciri kritisnya saya kejar lebih dulu dan saya kabari pembuat keputusan sejak awal.",
        verdict: "kuat",
        analysis:
          "Jawaban menunjukkan penilaian prioritas berdasarkan dampak, komunikasi dengan pemangku kepentingan, dan transparansi. Tepat untuk pertanyaan manajer."
      }
    ],
    commonMistakes: [
      {
        mistake: "Menganggap HRD hanya administrasi.",
        impact: "Jawaban di hadapan HRD terkesan asal dan peluangmu gugur sebelum bertemu user.",
        fix: "Siapkan jawaban motivasi, sikap, dan stabilitas yang matang untuk HRD."
      },
      {
        mistake: "Menceritakan hal teknis berlebihan kepada HRD.",
        impact: "HRD tidak dapat menilai dan bisa menganggapmu tidak memahami audiens.",
        fix: "Sampaikan hasil dan dampak dahulu; rincian teknis cukup bila diminta."
      },
      {
        mistake: "Menanyakan hal yang sudah tertulis di lowongan.",
        impact: "Kamu terlihat kurang membaca dan kurang serius.",
        fix: "Baca ulang lowongan lalu siapkan pertanyaan tentang hal yang belum terjawab."
      }
    ],
    activities: [
      compareAnswers({
        key: "w01-l03-a1",
        instruction: "Bandingkan dua jawaban atas pertanyaan manajer, lalu pilih yang lebih kuat.",
        question: "Bagaimana Anda menangani kesalahan yang Anda buat?",
        criteria: [
          "Mengakui kesalahan tanpa berlebihan membela diri",
          "Menunjukkan tindakan perbaikan yang konkret",
          "Menjelaskan pembelajaran atau pencegahan"
        ],
        answers: [
          [
            "a",
            "Saya pernah salah mengirim laporan ke klien yang keliru. Saya langsung memberi tahu atasan dan klien, mengirim versi yang benar hari itu juga, lalu membuat daftar periksa sebelum pengiriman agar tidak terulang.",
            "Analisis: kuat. Mengakui kesalahan, memperbaiki segera, dan mencegah terulang. Manajer dapat mempercayai orang seperti ini."
          ],
          [
            "b",
            "Saya berusaha tidak pernah membuat kesalahan. Kalaupun terjadi, biasanya karena rekan yang memberi data terlambat.",
            "Analisis: lemah. Menolak mengakui kesalahan dan menyalahkan orang lain justru menurunkan kepercayaan."
          ],
          [
            "c",
            "Saya pernah membuat kesalahan, tetapi saya sudah memperbaikinya sendiri tanpa memberi tahu siapa pun.",
            "Analisis: kurang tepat. Menyembunyikan kesalahan menimbulkan risiko lebih besar daripada kesalahannya sendiri."
          ]
        ],
        better: "a",
        explanation:
          "Manajer menilai keandalan. Jawaban yang mengakui, memperbaiki, dan mencegah menunjukkan keandalan, sedangkan menyalahkan orang lain atau menyembunyikan kesalahan menunjukkan risiko."
      }),
      spotMistake({
        key: "w01-l03-a2",
        instruction: "Tandai semua pertanyaan yang tidak cocok diajukan kepada HRD.",
        scenario: "Kamu sedang berada di akhir wawancara dengan HRD.",
        options: [
          ["a", "Apa tantangan terbesar tim dalam menggunakan alat analisis data yang baru?", "Benar, ini lebih cocok untuk user atau tim teknis yang memakai alat tersebut setiap hari."],
          ["b", "Bagaimana proses onboarding untuk posisi ini?", "Salah, pertanyaan ini wajar untuk HRD."],
          ["c", "Apakah tunjangan kesehatan berlaku untuk keluarga?", "Salah, pertanyaan tunjangan memang tepat ditanyakan kepada HRD."],
          ["d", "Apakah Anda setuju dengan arsitektur layanan yang saya lihat di blog perusahaan?", "Benar, ini pertanyaan teknis yang tidak sesuai untuk HRD."],
          ["e", "Bagaimana budaya kerja tim saat tenggat ketat?", "Salah, budaya kerja adalah topik yang wajar untuk HRD."]
        ],
        correct: ["a", "d"]
      }),
      scenarioChallenge({
        key: "w01-l03-a3",
        instruction: "Pilih respons yang paling tepat dalam situasi wawancara ini.",
        scenario:
          "Dalam wawancara panel, seorang manajer bertanya tentang prioritas. Seorang anggota tim teknis lalu menyela dengan pertanyaan rinci tentang alat yang kamu sebutkan. Waktu tinggal sedikit.",
        options: [
          [
            "a",
            "Menjawab pertanyaan teknis panjang dan rinci agar anggota tim terkesan.",
            "Mengabaikan konteks panel. Manajer yang bertanya lebih dulu merasa pertanyaannya dilewati.",
            30,
            "Manajer menganggapmu hanya peduli pada satu audiens; kesan kerja sama melemah.",
            "Jawab pertanyaan yang sedang aktif, lalu tawarkan rincian teknis setelahnya."
          ],
          [
            "b",
            "Menjawab pertanyaan manajer dengan ringkas, lalu menjawab pertanyaan teknis secukupnya dan menawarkan untuk menjelaskan lebih rinci di akhir.",
            "Respons paling seimbang: menghormati pertanyaan pertama dan memberi ruang pada pertanyaan teknis.",
            100,
            "Kedua pewawancara merasa didengar dan waktu tetap terkendali.",
            "Jawaban menunjukkan pengelolaan percakapan dan kesadaran waktu."
          ],
          [
            "c",
            "Meminta anggota tim teknis menunggu sampai selesai karena manajer sedang bertanya.",
            "Menjaga urutan memang baik, tetapi nada menolak bisa terdengar tidak kooperatif.",
            50,
            "Pertanyaan teknis bisa dianggap tidak dihargai sehingga penilaian kerja sama menurun.",
            "Kelola dengan sopan: jawab singkat, lalu beri kesempatan."
          ],
          [
            "d",
            "Menjawab kedua pertanyaan sekaligus dalam satu kalimat panjang.",
            "Mencampur dua pertanyaan membuat jawaban sulit diikuti dan terkesan tidak terencana.",
            20,
            "Panel tidak menangkap inti jawaban dan menganggapmu kurang terorganisir.",
            "Pisahkan jawaban dan beri tanda peralihan yang jelas."
          ]
        ],
        explanation:
          "Wawancara panel menguji cara mengelola percakapan. Jawaban yang menghormati urutan, ringkas, dan menawarkan ruang untuk pendalaman paling dihargai."
      })
    ],
    summaryPoints: [
      "HRD menilai kecocokan dan stabilitas, user menilai kemampuan, manajer menilai keandalan dalam tim.",
      "Cerita yang sama bisa ditekankan berbeda sesuai pewawancara.",
      "Pertanyaan yang tidak ada di lowongan menunjukkan kamu membaca dan menilai peran dengan serius."
    ],
    application: {
      challenge:
        "Pilih satu cerita proyek. Tulis dua versi penekanan: satu untuk user (hasil teknis) dan satu untuk manajer (keputusan dan kerja sama).",
      reflection:
        "Pertanyaan apa yang paling ingin kamu ajukan ke tiap pewawancara di wawancara berikutnya?"
    }
  },

  /* ---------------------------------------------------------------- */
  {
    title: "Jenis pertanyaan wawancara dan tujuannya",
    summary:
      "Mengenali jenis pertanyaan membantu memilih kerangka jawaban yang tepat, seperti mengenali jenis soal sebelum memilih rumus.",
    estimatedMinutes: 12,
    objectives: [
      "Mengenali enam jenis pertanyaan wawancara dan tujuannya.",
      "Memilih pendekatan jawaban yang sesuai untuk tiap jenis pertanyaan.",
      "Mengenali pertanyaan yang menyamar sebagai jenis lain."
    ],
    materi: [
      p(
        "Pertanyaan wawancara biasanya termasuk dalam satu dari beberapa jenis. Jika kamu tahu jenisnya, kamu juga tahu bentuk jawaban yang diharapkan."
      ),
      tbl(
        ["Jenis pertanyaan", "Tujuan", "Bentuk jawaban yang diharapkan"],
        [
          ["Pembuka atau perkenalan", "Melihat cara kamu merangkum diri", "Ringkasan 60 sampai 90 detik yang relevan dengan posisi"],
          ["Pertanyaan umum HRD", "Menilai motivasi, sikap, dan kecocokan", "Pernyataan singkat yang didukung satu contoh"],
          ["Perilaku (behavioral)", "Melihat cara kamu bertindak di masa lalu", "Cerita STAR: situasi, tugas, tindakan, hasil"],
          ["Situasional", "Melihat cara kamu berpikir menghadapi kemungkinan", "Kerangka: pahami, pilih prioritas, jelaskan tindakan dan alasannya"],
          ["Pengetahuan atau teknis", "Mengukur pemahaman dan keterampilan", "Jawaban langsung dengan contoh penerapan"],
          ["Tentang kamu sebagai pelamar", "Menilai ekspektasi dan konsistensi", "Jawaban jujur, terukur, dan sesuai dengan posisi"]
        ]
      ),
      h("Sinyal untuk mengenali jenisnya"),
      ul(
        "Kata kerja lampau seperti 'pernah' atau 'ceritakan pengalaman' biasanya menandakan pertanyaan perilaku.",
        "'Apa yang akan kamu lakukan jika' menandakan pertanyaan situasional.",
        "'Bagaimana kamu menjelaskan' atau 'apa itu' biasanya menandakan pertanyaan pengetahuan.",
        "'Mengapa' atau 'apa motivasi' menandakan pertanyaan motivasi."
      ),
      note(
        "Pertanyaan menyamar",
        "Pertanyaan 'Ceritakan tentang diri Anda' adalah perkenalan. Pertanyaan 'Ceritakan pengalaman kerja Anda' bisa jadi perilaku bila pewawancara mengharapkan contoh spesifik. Dengarkan kata kuncinya.",
        "info"
      ),
      p(
        "Kesalahan umum terjadi saat kandidat menjawab pertanyaan perilaku dengan jawaban situasional, atau sebaliknya. Akibatnya jawaban terasa tidak menjawab dan pewawancara harus bertanya ulang."
      ),
      p(
        "Latih kemampuan mengenali jenis pertanyaan dengan mendengarkan pertanyaan yang bentuknya berbeda-beda. Semakin cepat kamu mengenali jenisnya, semakin cepat kamu memilih kerangka jawaban."
      )
    ],
    concepts: [
      {
        title: "Kenali jenis sebelum menjawab",
        body: "Pertanyaan perilaku meminta cerita masa lalu; situasional meminta rencana; pengetahuan meminta penjelasan; motivasi meminta alasan."
      },
      {
        title: "Kata kunci jenis pertanyaan",
        body: "Lampau dan pengalaman menandakan perilaku, 'akan' menandakan situasional, 'apa itu' menandakan pengetahuan, 'mengapa' menandakan motivasi."
      },
      {
        title: "Pertanyaan bisa menyamar",
        body: "Dengarkan kata kerja dan konteks, bukan hanya pembuka kalimat."
      }
    ],
    examples: [
      {
        situation: "'Bagaimana Anda menangani rekan yang tidak menyelesaikan bagiannya tepat waktu?'",
        answer:
          "Saya akan mengajaknya bicara secara langsung dan sopan untuk memahami kendalanya. Jika belum selesai juga, saya akan memberi tahu atasan agar pekerjaan tim tidak tertunda.",
        verdict: "bisa-diperbaiki",
        analysis:
          "Jawaban langsung masuk ke tindakan tanpa menjelaskan penilaian situasi. Untuk pertanyaan situasional, sebutkan dulu apa yang kamu perhatikan dan prioritasmu, baru tindakan."
      },
      {
        situation: "'Ceritakan pengalaman saat Anda menangani rekan yang tidak menyelesaikan bagiannya.'",
        answer:
          "Saat mengerjakan proyek kelompok, satu anggota tidak mengirim bagiannya dua hari sebelum tenggat. Saya mengajaknya bicara, ternyata ia kesulitan teknis. Saya membantu membagi ulang tugasnya, dan proyek terkirim tepat waktu.",
        verdict: "kuat",
        analysis:
          "Karena pertanyaannya lampau, jawaban berbentuk cerita nyata dengan situasi, tindakan, dan hasil yang jelas. Perhatikan perbedaan antara kedua contoh: kata 'akan' versus pengalaman."
      }
    ],
    commonMistakes: [
      {
        mistake: "Menjawab pertanyaan perilaku dengan rencana.",
        impact: "Pewawancara tidak mendapat bukti perilaku nyata dan mengulang pertanyaan.",
        fix: "Dengarkan kata 'pernah' dan 'pengalaman', lalu jawab dengan cerita yang sudah terjadi."
      },
      {
        mistake: "Menganggap semua pertanyaan 'ceritakan' sama.",
        impact: "Jawaban yang tepat bentuknya bisa salah sasaran.",
        fix: "Periksa apakah yang diminta ringkasan diri, cerita pengalaman, atau penjelasan konsep."
      },
      {
        mistake: "Menjawab pertanyaan pengetahuan dengan cerita panjang.",
        impact: "Jawaban langsung tidak pernah muncul sehingga pewawancara ragu akan pemahamanmu.",
        fix: "Jawab intinya dalam satu atau dua kalimat, lalu tambahkan contoh bila perlu."
      }
    ],
    activities: [
      chooseBest({
        key: "w01-l04-a1",
        instruction: "Tentukan jenis pertanyaan berikut.",
        question: "Jika atasan Anda memberi tugas baru saat Anda sedang sibuk, apa yang akan Anda lakukan?",
        options: [
          ["a", "Pertanyaan perilaku, karena meminta cerita masa lalu.", "Salah. Tidak ada permintaan cerita pengalaman; kata 'akan' menunjukkan situasi hipotetis."],
          ["b", "Pertanyaan situasional, karena menanyakan rencana tindakan pada situasi yang mungkin terjadi.", "Benar. Kata 'akan' dan skenario hipotetis menandakan pertanyaan situasional."],
          ["c", "Pertanyaan pengetahuan, karena menguji pemahaman teori.", "Salah. Tidak ada konsep atau definisi yang ditanyakan."],
          ["d", "Pertanyaan pembuka, karena berkaitan dengan pekerjaan sehari-hari.", "Salah. Ini bukan pertanyaan pembuka tentang diri kandidat."]
        ],
        correct: "b"
      }),
      compareAnswers({
        key: "w01-l04-a2",
        instruction: "Bandingkan dua jawaban untuk pertanyaan yang sama, lalu pilih jawaban yang lebih sesuai dengan jenis pertanyaannya.",
        question: "Pernahkah Anda menghadapi tenggat yang tidak realistis? Bagaimana Anda menghadapinya?",
        criteria: [
          "Menjawab dengan pengalaman nyata, bukan rencana",
          "Menunjukkan tindakan spesifik",
          "Menunjukkan hasil atau pembelajaran"
        ],
        answers: [
          [
            "a",
            "Saya akan menghubungi atasan untuk menegosiasikan tenggat dan meminta prioritas. Jika tidak bisa, saya akan bekerja lembur.",
            "Analisis: kurang sesuai. Pertanyaannya meminta pengalaman nyata, bukan rencana. Jawaban ini tidak membuktikan pernah mengalaminya."
          ],
          [
            "b",
            "Saat mengerjakan laporan triwulan, tenggat maju tiga hari. Saya mendaftar tugas yang tersisa, berdiskusi dengan atasan tentang dua bagian yang bisa ditunda, dan fokus menyelesaikan bagian yang dipakai rapat direksi. Laporan utama selesai tepat waktu.",
            "Analisis: kuat. Ada situasi nyata, tindakan spesifik, komunikasi dengan atasan, dan hasil yang jelas."
          ]
        ],
        better: "b",
        explanation:
          "Pertanyaan 'pernahkah' menuntut cerita pengalaman. Jawaban yang memakai rencana masa depan tidak membuktikan apa pun tentang perilaku kandidat."
      }),
      independentPractice({
        key: "w01-l04-a3",
        instruction: "Tulis ulang satu pertanyaan wawancara yang pernah kamu alami menjadi dua versi: perilaku dan situasional, lalu tulis jawaban singkat untuk versi perilaku.",
        scenario:
          "Pikirkan pertanyaan wawancara yang pernah membuatmu bingung. Sering kali kebingungan muncul karena jenis pertanyaannya tidak dikenali.",
        guide: [
          "Tulis pertanyaan aslinya.",
          "Ubah menjadi versi perilaku dengan kata 'pernah' atau 'ceritakan pengalaman'.",
          "Ubah menjadi versi situasional dengan kata 'akan' atau 'jika'.",
          "Tulis jawaban 3 sampai 5 kalimat untuk versi perilaku dengan pola situasi, tindakan, hasil."
        ],
        rubric: [
          ["Jenis pertanyaan dikenali dengan benar", "Kedua versi menunjukkan perbedaan yang jelas antara pengalaman lampau dan skenario."],
          ["Jawaban berisi cerita nyata", "Ada situasi spesifik, bukan pernyataan umum."],
          ["Tindakan dan hasil jelas", "Pembaca dapat menyebutkan apa yang kamu lakukan dan apa yang berubah."]
        ],
        modelAnswer:
          "Pertanyaan asli: 'Bagaimana Anda bekerja di bawah tekanan?' Versi perilaku: 'Ceritakan pengalaman saat Anda bekerja di bawah tekanan.' Versi situasional: 'Jika Anda diberi dua tugas penting dengan tenggat sama, apa yang akan Anda lakukan?' Jawaban versi perilaku: Saat masa ujian dan organisasi, saya harus menyelesaikan laporan pertanggungjawaban sementara ujian tinggal seminggu. Saya membuat jadwal harian, meminta satu anggota mengambil alih bagian dokumentasi, dan menyelesaikan laporan utama lebih dulu. Laporan terkirim tepat waktu dan nilai ujian tetap terjaga.",
        minChars: 120
      })
    ],
    summaryPoints: [
      "Jenis pertanyaan menentukan bentuk jawaban: cerita untuk perilaku, rencana untuk situasional, penjelasan untuk pengetahuan.",
      "Kata kunci seperti 'pernah', 'akan', 'apa itu', dan 'mengapa' membantu mengenali jenisnya.",
      "Pertanyaan bisa menyamar, jadi dengarkan kata kerja dan konteks."
    ],
    application: {
      challenge:
        "Siapkan dua daftar: tiga pertanyaan perilaku dan tiga pertanyaan situasional yang mungkin muncul untuk posisi incaranmu.",
      reflection:
        "Pernahkah kamu menjawab pertanyaan perilaku dengan rencana? Apa yang bisa kamu lakukan agar tidak terulang?"
    }
  },

  /* ---------------------------------------------------------------- */
  {
    title: "Etika dan persiapan dasar sebelum wawancara",
    summary:
      "Persiapan yang baik mengurangi kegugupan dan menjaga kejujuran. Etika bukan sekadar sopan santun, tetapi cara membangun kepercayaan.",
    estimatedMinutes: 12,
    objectives: [
      "Menyusun daftar persiapan teknis dan materi sebelum wawancara.",
      "Menjelaskan batas etis dalam menjawab pertanyaan pribadi.",
      "Mengelola keterlambatan, gangguan, dan kesalahan kecil secara profesional."
    ],
    materi: [
      p(
        "Persiapan yang matang adalah bentuk hormat kepada waktu pewawancara dan kepada dirimu sendiri. Semakin banyak hal teknis yang kamu siapkan, semakin banyak ruang untuk fokus pada isi jawaban."
      ),
      h("Daftar periksa persiapan"),
      ul(
        "Baca ulang lowongan dan catat lima tanggung jawab utama serta kualifikasi yang disebut.",
        "Siapkan tiga cerita pengalaman yang bisa dipakai untuk berbagai pertanyaan.",
        "Ketahui nama pewawancara, posisi, format wawancara, dan durasinya.",
        "Siapkan lokasi atau perangkat yang tenang, koneksi cadangan, dan pakaian yang rapi.",
        "Tiba atau bergabung lima sampai sepuluh menit lebih awal."
      ),
      note(
        "Etika menjawab pertanyaan pribadi",
        "Kamu boleh menjaga privasi. Untuk pertanyaan yang tidak relevan dengan pekerjaan, jawab dengan sopan dan arahkan ke kesiapan kerja, misalnya: 'Saat ini saya belum berencana menikah dalam satu dua tahun ke depan, dan saya siap dengan komitmen kerja posisi ini.' Jangan berbohong, tetapi juga tidak wajib membuka hal privat.",
        "warning"
      ),
      h("Menjaga kejujuran"),
      p(
        "Jangan pernah mengklaim kemampuan, sertifikat, atau pengalaman yang tidak kamu miliki. Pewawancara dapat meminta contoh nyata atau mengujinya. Kejujuran tentang batasan diri justru menunjukkan kedewasaan, selama kamu menyertai rencana belajar."
      ),
      p(
        "Termasuk etika adalah tidak merekam wawancara tanpa izin, tidak memakai bantuan orang lain saat wawancara daring tanpa persetujuan, dan tidak memalsukan data diri."
      ),
      h("Saat ada gangguan"),
      ol(
        "Akui gangguan dengan tenang dalam satu kalimat.",
        "Ajukan perbaikan atau waktu tambahan secara sopan.",
        "Kembali ke jawabanmu tanpa berpanjang-panjang meminta maaf."
      ),
      p(
        "Kesalahan kecil seperti salah menyebut nama perusahaan atau koneksi terputus tidak otomatis menggugurkanmu. Yang dinilai adalah cara kamu pulih dan tetap profesional."
      )
    ],
    concepts: [
      {
        title: "Persiapan mengurangi gugup",
        body: "Semakin siap hal teknis dan isi, semakin banyak energi untuk mendengarkan dan menjawab."
      },
      {
        title: "Etika adalah kepercayaan",
        body: "Kejujuran, ketepatan waktu, dan izin saat merekam atau memakai bantuan menjaga kepercayaan pewawancara."
      },
      {
        title: "Pulih dengan tenang",
        body: "Saat ada gangguan, akui, perbaiki, lalu lanjutkan. Tidak perlu meminta maaf berulang kali."
      }
    ],
    examples: [
      {
        situation: "Pewawancara bertanya: 'Apakah Anda berencana menikah dan punya anak dalam dua tahun ke depan?'",
        answer:
          "Saya lebih memilih tidak menjawab karena itu urusan pribadi saya.",
        verdict: "lemah",
        analysis:
          "Penolakan bisa dibenarkan, tetapi disampaikan dengan dingin. Sebaiknya tetap sopan, tidak berbohong, dan mengalihkan fokus ke kesiapan kerja."
      },
      {
        situation: "Pewawancara bertanya: 'Apakah Anda berencana menikah dan punya anak dalam dua tahun ke depan?'",
        answer:
          "Saat ini saya belum memiliki rencana yang akan mengganggu komitmen kerja saya. Yang sedang saya fokuskan adalah belajar dan bertumbuh di posisi ini.",
        verdict: "kuat",
        analysis:
          "Jawaban menjaga privasi, tidak berbohong, dan mengembalikan percakapan ke komitmen kerja. Tetap tenang dan sopan."
      }
    ],
    commonMistakes: [
      {
        mistake: "Datang terlambat tanpa kabar.",
        impact: "Pewawancara langsung meragukan kedisiplinan dan tanggung jawabmu.",
        fix: "Jika ada kendala, kabari secepatnya dengan perkiraan waktu tiba dan tawaran jadwal ulang."
      },
      {
        mistake: "Mengklaim kemampuan yang tidak dimiliki.",
        impact: "Pertanyaan lanjutan atau uji praktik akan membongkar klaim dan merusak kepercayaan.",
        fix: "Jujur tentang batasan lalu tunjukkan rencana belajar dan kemauan mencoba."
      },
      {
        mistake: "Meminta maaf berulang kali saat salah bicara.",
        impact: "Fokus percakapan terganggu dan kamu terlihat tidak percaya diri.",
        fix: "Minta maaf sekali, perbaiki, lalu lanjutkan."
      }
    ],
    activities: [
      spotMistake({
        key: "w01-l05-a1",
        instruction: "Tandai semua tindakan yang melanggar etika wawancara.",
        options: [
          ["a", "Merekam wawancara secara diam-diam untuk dipelajari.", "Benar, ini pelanggaran etika karena merekam tanpa izin."],
          ["b", "Mengabari pewawancara saat koneksi internet terputus.", "Salah, ini tindakan yang bertanggung jawab."],
          ["c", "Meminta rekan di samping membisikkan jawaban saat wawancara daring.", "Benar, ini menyesatkan pewawancara tentang kemampuanmu."],
          ["d", "Membawa catatan berisi pertanyaan yang ingin diajukan.", "Salah, ini boleh dan menunjukkan persiapan."],
          ["e", "Menyebut sertifikat yang belum kamu miliki karena berencana mengambilnya bulan depan.", "Benar, ini mengklaim sesuatu yang belum benar saat wawancara."]
        ],
        correct: ["a", "c", "e"]
      }),
      scenarioChallenge({
        key: "w01-l05-a2",
        instruction: "Pilih tindakan yang paling tepat saat gangguan terjadi.",
        scenario:
          "Lima menit sebelum wawancara daring dimulai, koneksi internetmu tiba-tiba terputus. Kamu hanya bisa memakai ponsel dengan koneksi seluler yang kurang stabil.",
        options: [
          [
            "a",
            "Menunggu tenang dan berharap koneksi kembali sebelum wawancara dimulai.",
            "Terlalu pasif. Saat wawancara dimulai, kamu belum tentu hadir.",
            20,
            "Pewawancara menganggapmu tidak hadir atau tidak siap.",
            "Kabari lebih awal lebih baik daripada berharap masalah hilang sendiri."
          ],
          [
            "b",
            "Segera mengabari pewawancara lewat pesan atau telepon, menjelaskan kendala, menawarkan wawancara lewat telepon atau meminta waktu 10 menit untuk pindah jaringan.",
            "Tindakan paling profesional: komunikatif, punya solusi, dan menghormati waktu pewawancara.",
            100,
            "Pewawancara menghargai kejujuran dan inisiatifmu; wawancara bisa tetap berjalan.",
            "Komunikasi cepat dan tawaran solusi mengurangi kerugian bagi kedua pihak."
          ],
          [
            "c",
            "Tetap bergabung walaupun suara terputus-putus tanpa menjelaskan apa pun.",
            "Tidak menghormati waktu pewawancara; kualitas wawancara turun dan kamu terlihat tidak peka.",
            20,
            "Wawancara berjalan buruk dan pewawancara menyimpulkan kamu tidak siap.",
            "Selalu kabari jika ada kendala teknis."
          ],
          [
            "d",
            "Membatalkan wawancara tanpa kabar dan berharap bisa dijadwalkan ulang.",
            "Membatalkan tanpa kabar hampir selalu merusak peluangmu.",
            0,
            "Namamu dicatat sebagai kandidat yang tidak dapat diandalkan.",
            "Jangan pernah menghilang tanpa informasi."
          ]
        ],
        explanation:
          "Situasi teknis yang tidak terduga bukan masalah utama; yang dinilai adalah komunikasi dan solusimu. Kabari cepat, jelaskan, dan tawarkan alternatif."
      }),
      reflection({
        key: "w01-l05-a3",
        instruction: "Jawab pertanyaan refleksi berikut.",
        questions: [
          ["q1", "Sebutkan tiga hal yang paling sering membuatmu gugup sebelum wawancara dan satu langkah persiapan untuk masing-masing."],
          ["q2", "Tuliskan batas etis yang akan kamu pegang: hal apa yang tidak akan pernah kamu lakukan demi diterima kerja?"]
        ]
      })
    ],
    summaryPoints: [
      "Persiapan teknis dan materi mengurangi gugup serta menunjukkan hormat kepada pewawancara.",
      "Kamu boleh menjaga privasi dan boleh menolak pertanyaan pribadi dengan sopan, tetapi tidak boleh berbohong.",
      "Saat ada gangguan, akui, perbaiki, dan lanjutkan dengan tenang."
    ],
    application: {
      challenge:
        "Buat daftar periksa persiapanmu sendiri dan gunakan sebelum wawancara berikutnya. Minimal berisi dokumen, cerita, pertanyaan, perangkat, dan lokasi.",
      reflection:
        "Setelah wawancara berikutnya, catat gangguan yang terjadi dan bagaimana kamu menanganinya. Apa yang akan kamu perbaiki?"
    }
  }
]);
