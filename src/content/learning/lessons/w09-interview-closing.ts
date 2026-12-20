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
  tbl,
  ul,
  whatWouldYouSay,
  worldLessons
} from "../builders.js";

export const interviewClosingLessons = worldLessons("interview-closing", [
  {
    title: "Pertanyaan yang layak diajukan ke pewawancara",
    summary:
      "Pertanyaan di akhir wawancara menunjukkan apakah kamu benar-benar menilai peran dan perusahaan. Pelajari cara memilih pertanyaan yang relevan untuk tiap pewawancara.",
    estimatedMinutes: 11,
    objectives: [
      "Menyusun pertanyaan yang relevan dengan tahap dan peran pewawancara.",
      "Menghindari pertanyaan yang jawabannya sudah jelas di lowongan.",
      "Mengajukan pertanyaan yang menunjukkan penilaian serius terhadap peran."
    ],
    materi: [
      p(
        "Di akhir wawancara, pewawancara hampir selalu bertanya, 'Ada yang ingin Anda tanyakan?' Ini bukan formalitas. Pertanyaan yang kamu ajukan menunjukkan seberapa serius kamu membaca lowongan dan menilai pekerjaan tersebut."
      ),
      p(
        "Jawaban 'tidak ada, sudah jelas semua' membuat kamu terlihat kurang antusias atau kurang berpikir. Sebaliknya, bertanya soal gaji dan cuti di tahap awal bisa terasa terlalu cepat jika pewawancara belum membahasnya."
      ),
      h("Tiga kategori pertanyaan yang aman dan bernilai"),
      ul(
        "Tentang keberhasilan: 'Apa yang membedakan karyawan yang berhasil di posisi ini pada enam bulan pertama?'",
        "Tentang pekerjaan dan tim: 'Bagaimana alur kerja tim untuk tugas utama posisi ini, dan dengan pihak mana saja saya akan berkoordinasi paling sering?'",
        "Tentang proses dan pengembangan: 'Bagaimana umpan balik biasanya diberikan kepada anggota tim baru?' atau 'Apa langkah berikutnya dalam proses rekrutmen ini?'"
      ),
      note(
        "Sesuaikan dengan pewawancara",
        "HRD cocok ditanya tentang proses, budaya, dan pengembangan. User atau calon atasan cocok ditanya tentang tantangan harian, ukuran keberhasilan, dan cara kerja tim. Jangan bertanya hal teknis kepada HRD atau hal administratif kepada user.",
        "tip"
      ),
      h("Pertanyaan yang sebaiknya dihindari"),
      p(
        "Hindari pertanyaan yang jawabannya ada di deskripsi lowongan, pertanyaan yang terdengar menuntut fasilitas, atau pertanyaan yang menjebak pewawancara seperti 'Apakah saya pasti diterima?'. Hindari juga bertanya tentang gaji sebelum topik itu dibuka, kecuali proses rekrutmen memang menempatkannya di tahap tersebut."
      ),
      tbl(
        ["Pertanyaan", "Kesan", "Lebih baik"],
        [
          ["\"Apa saja tugas posisi ini?\"", "Tidak membaca lowongan", "Tanyakan tantangan atau ukuran keberhasilan posisi"],
          ["\"Apakah sering lembur?\"", "Langsung fokus pada beban", "Tanyakan bagaimana tim mengatur tenggat dan prioritas"],
          ["\"Kapan saya bisa cuti?\"", "Terkesan belum fokus bekerja", "Simpan untuk tahap penawaran atau tanyakan paket benefit secara umum"],
          ["\"Apa yang membuat orang bertahan lama di tim ini?\"", "Menunjukkan minat jangka panjang", "Pertahankan pertanyaan ini"]
        ]
      ),
      p(
        "Siapkan empat sampai lima pertanyaan sebelum wawancara, lalu pilih dua atau tiga yang paling relevan dengan siapa yang mewawancarai. Catat pertanyaan yang sudah terjawab selama sesi agar tidak menanyakannya ulang."
      )
    ],
    concepts: [
      {
        title: "Pertanyaan adalah penilaian dua arah",
        body: "Pertanyaanmu menunjukkan apakah kamu memahami peran dan menilai kecocokan dengan serius."
      },
      {
        title: "Tiga kategori aman",
        body: "Keberhasilan di posisi, cara kerja tim, dan proses atau pengembangan adalah topik yang bernilai."
      },
      {
        title: "Sesuaikan dengan pewawancara",
        body: "HRD, user, dan calon atasan punya wilayah yang berbeda; pilih pertanyaan yang paling relevan untuk masing-masing."
      }
    ],
    examples: [
      {
        situation: "Di akhir wawancara dengan calon atasan, ia bertanya, 'Ada yang ingin Anda tanyakan?'",
        answer:
          "Apakah posisi ini banyak lembur? Saya ingin tahu karena saya punya kegiatan di luar pekerjaan.",
        verdict: "lemah",
        analysis:
          "Pertanyaan langsung tentang lembur dapat terdengar sebagai kekhawatiran tentang beban sebelum menunjukkan minat pada pekerjaan. Lebih baik menanyakan cara tim mengatur prioritas."
      },
      {
        situation: "Di akhir wawancara dengan calon atasan, ia bertanya, 'Ada yang ingin Anda tanyakan?'",
        answer:
          "Apa ukuran keberhasilan yang paling penting untuk posisi ini pada tiga bulan pertama? Saya ingin memastikan saya memprioritaskan hal yang benar sejak awal.",
        verdict: "kuat",
        analysis:
          "Pertanyaan ini menunjukkan orientasi pada hasil dan kesiapan bekerja. Jawabannya juga membantumu memahami harapan tim secara nyata."
      }
    ],
    commonMistakes: [
      {
        mistake: "Berkata tidak punya pertanyaan sama sekali.",
        impact: "Terkesan kurang antusias atau tidak menilai peran dengan serius.",
        fix: "Siapkan empat pertanyaan sebelumnya dan pilih dua yang paling relevan."
      },
      {
        mistake: "Menanyakan hal yang sudah tertulis di lowongan.",
        impact: "Menunjukkan kamu kurang membaca dan kurang persiapan.",
        fix: "Baca ulang lowongan sebelum wawancara dan catat hal yang belum terjawab."
      },
      {
        mistake: "Menanyakan gaji atau cuti terlalu dini.",
        impact: "Fokus wawancara bergeser ke fasilitas sebelum kontribusi terlihat.",
        fix: "Ikuti topik yang dibuka pewawancara; simpan pertanyaan benefit untuk tahap yang tepat."
      }
    ],
    activities: [
      spotMistake({
        key: "w09-l01-a1",
        instruction: "Tandai semua pertanyaan yang kurang tepat diajukan di akhir wawancara dengan calon atasan.",
        scenario:
          "Kamu berada di lima menit terakhir wawancara dengan calon atasan langsung posisi staf operasional.",
        options: [
          ["a", "Apa saja tugas staf operasional di perusahaan ini?", "Tepat ditandai. Tugas utama sudah tercantum di lowongan; menanyakannya menunjukkan kurang membaca."],
          ["b", "Apa ukuran keberhasilan posisi ini pada tiga bulan pertama?", "Jangan ditandai. Pertanyaan ini bernilai dan menunjukkan orientasi hasil."],
          ["c", "Apakah saya bisa langsung mendapat cuti dua minggu setelah masuk?", "Tepat ditandai. Terkesan belum fokus bekerja dan lebih cocok dibahas di tahap penawaran."],
          ["d", "Bagaimana tim biasanya menangani tenggat yang bertabrakan?", "Jangan ditandai. Pertanyaan ini relevan untuk memahami cara kerja tim."],
          ["e", "Apakah Bapak/Ibu pribadi akan merekomendasikan saya? Kalau tidak, mengapa?", "Tepat ditandai. Ini menempatkan pewawancara pada posisi tidak nyaman dan terdengar menuntut."]
        ],
        correct: ["a", "c", "e"]
      }),
      chooseBest({
        key: "w09-l01-a2",
        instruction: "Pilih pertanyaan paling tepat untuk wawancara dengan HRD di tahap awal.",
        scenario:
          "Kamu baru saja menyelesaikan wawancara HRD. Ia bertanya apakah ada yang ingin kamu tanyakan tentang posisi dan proses rekrutmen.",
        options: [
          ["a", "Apakah perusahaan ini punya rencana ekspansi ke luar pulau dalam lima tahun ke depan?", "Boleh, tetapi terlalu jauh dari kepentinganmu saat ini dan bisa terdengar seperti interview bisnis."],
          ["b", "Bagaimana proses tahapan rekrutmen selanjutnya dan apa yang bisa saya siapkan untuk tahap berikutnya?", "Tepat: relevan untuk HRD, menunjukkan minat, dan membantumu bersiap."],
          ["c", "Berapa gaji yang akan saya terima jika diterima nanti?", "Bertanya gaji di tahap awal tanpa pertanyaan lain bisa terkesan terlalu cepat dan transaksional."],
          ["d", "Apakah di sini sering terjadi konflik antarkaryawan?", "Terlalu negatif dan menempatkan HRD pada posisi defensif."]
        ],
        correct: "b"
      }),
      independentPractice({
        key: "w09-l01-a3",
        instruction: "Tulis empat pertanyaan yang akan kamu ajukan di wawancara berikutnya, lalu kelompokkan sesuai pewawancaranya.",
        scenario: "Gunakan informasi lowongan dan riset tentang perusahaan incaranmu.",
        guide: [
          "Dua pertanyaan untuk calon atasan atau user: fokus pada keberhasilan, tantangan, atau cara kerja tim.",
          "Satu pertanyaan untuk HRD: proses rekrutmen, onboarding, atau pengembangan.",
          "Satu pertanyaan cadangan tentang budaya atau cara umpan balik diberikan.",
          "Hapus pertanyaan yang jawabannya sudah tertulis di lowongan.",
          "Tulis pertanyaan dengan kalimat singkat dan sopan."
        ],
        rubric: [
          ["Empat pertanyaan tersedia", "Ada pertanyaan untuk pengguna dan HRD."],
          ["Relevan dengan posisi", "Pertanyaan berkaitan dengan pekerjaan atau proses rekrutmen."],
          ["Bukan pertanyaan yang jelas di lowongan", "Tidak menanyakan hal yang sudah tertulis."],
          ["Nada sopan dan profesional", "Tidak terdengar menuntut atau menjebak."]
        ],
        modelAnswer:
          "Untuk calon atasan: (1) Apa ukuran keberhasilan paling penting untuk posisi ini pada tiga bulan pertama? (2) Bagaimana tim biasanya menangani tenggat yang bertabrakan? Untuk HRD: (3) Apa tahapan proses rekrutmen berikutnya dan apa yang bisa saya siapkan? (4) Bagaimana proses onboarding dan umpan balik untuk anggota baru? Semua pertanyaan ini belum dijelaskan di lowongan dan relevan dengan kesiapan saya bekerja.",
        minChars: 120
      })
    ],
    summaryPoints: [
      "Pertanyaan di akhir wawancara menunjukkan keseriusan dan penilaianmu terhadap peran.",
      "Pilih pertanyaan tentang keberhasilan, cara kerja tim, dan proses pengembangan.",
      "Sesuaikan pertanyaan dengan peran pewawancara dan hindari hal yang sudah ada di lowongan."
    ],
    application: {
      challenge:
        "Baca ulang satu lowongan incaran, tulis empat pertanyaan yang belum terjawab di dalamnya.",
      reflection:
        "Pertanyaan mana yang paling menunjukkan minat tulusmu? Bagaimana kamu akan memilih dua pertanyaan jika waktunya hanya lima menit?"
    }
  },

  {
    title: "Menutup wawancara dengan kesan kuat",
    summary:
      "Lima menit terakhir mudah dilupakan kandidat, padahal di situlah kesan terakhir terbentuk. Pelajari cara merangkum nilai, menanyakan langkah berikutnya, dan menutup dengan profesional.",
    estimatedMinutes: 11,
    objectives: [
      "Menyampaikan ringkasan nilai dalam satu kalimat penutup.",
      "Menanyakan langkah berikutnya dengan waktu dan cara yang tepat.",
      "Menutup wawancara dengan rasa hormat dan antusiasme yang wajar."
    ],
    materi: [
      p(
        "Kesan terakhir cenderung mudah diingat pewawancara. Jika kamu mengakhiri wawancara dengan tergesa-gesa atau lupa menegaskan minat, kesan akhirnya bisa datar. Beberapa kalimat yang disiapkan dengan baik dapat menutup wawancara dengan kuat."
      ),
      h("Tiga bagian penutup yang efektif"),
      ol(
        "Ringkas nilai: dalam satu kalimat, sebutkan kekuatan utama atau kontribusi yang ingin kamu tinggalkan di benak pewawancara.",
        "Tunjukkan ketertarikan: sampaikan dengan tulus mengapa posisi ini menarik setelah percakapan tadi.",
        "Tanyakan langkah berikutnya: tanyakan apa tahapan selanjutnya dan kapan kamu bisa mengharapkan kabar."
      ),
      note(
        "Saat pewawancara bertanya 'Ada lagi yang ingin Anda tambahkan?'",
        "Ini kesempatan untuk menegaskan nilai, bukan mengulang seluruh wawancara. Satu atau dua kalimat sudah cukup, misalnya 'Saya ingin menegaskan kembali minat saya pada posisi ini, terutama setelah mendengar tentang tantangan tim di bagian distribusi.'",
        "tip"
      ),
      h("Menanyakan langkah berikutnya"),
      p(
        "Pertanyaan seperti 'Bagaimana proses selanjutnya?' menunjukkan profesionalisme. Hindari menanyakan 'Kapan saya diterima?' atau meminta jaminan hasil. Jika pewawancara sudah menjelaskan tahapan di awal, kamu cukup memastikan pemahamanmu: 'Kalau tidak salah, tahap berikutnya adalah ... pada ... ya?'"
      ),
      p(
        "Saat wawancara berakhir, ucapkan terima kasih atas waktu dan kesempatan bercerita. Berdirilah dengan tenang, jangan beringsut atau mengumpulkan barang sebelum wawancara benar-benar ditutup. Untuk wawancara daring, tunggu pewawancara menutup panggilan atau memastikan percakapan selesai."
      ),
      p(
        "Tetap profesional sampai akhir. Hindari langsung membahas gaji secara rinci di detik terakhir jika belum dibuka, mengeluh tentang panjangnya wawancara, atau meminta keputusan segera dengan nada menekan."
      ),
      tbl(
        ["Situasi", "Respons yang lemah", "Respons yang kuat"],
        [
          ["Ditanya 'Ada lagi yang ingin disampaikan?'", "\"Tidak ada, sudah cukup.\"", "Menegaskan satu nilai utama dan minat pada posisi."],
          ["Ingin tahu hasil", "\"Kapan saya pasti diterima?\"", "\"Apa tahapan berikutnya dan kapan saya bisa menghubungi kembali?\""],
          ["Wawancara selesai lebih cepat", "Mengumpulkan barang dan langsung pergi", "Mengucapkan terima kasih dan memastikan langkah berikutnya"]
        ]
      )
    ],
    concepts: [
      {
        title: "Ringkas nilai, bukan ulangi semua",
        body: "Gunakan satu kalimat untuk menegaskan kontribusi utama yang ingin diingat pewawancara."
      },
      {
        title: "Tanyakan proses, bukan jaminan",
        body: "Menanyakan tahapan dan waktu kabar menunjukkan profesionalisme tanpa menekan pewawancara."
      },
      {
        title: "Tutup dengan hormat",
        body: "Ucapkan terima kasih, tetap tenang sampai benar-benar selesai, dan jangan tergesa-gesa pergi."
      }
    ],
    examples: [
      {
        situation: "Pewawancara bertanya: 'Sebelum kita tutup, ada sesuatu yang ingin Anda tambahkan?'",
        answer:
          "Tidak ada, Pak. Semua pertanyaan sudah dijawab. Terima kasih saja.",
        verdict: "lemah",
        analysis:
          "Sopan tetapi datar. Kesempatan menegaskan nilai dan minat terbuang, sehingga kesan terakhir kurang kuat."
      },
      {
        situation: "Pewawancara bertanya: 'Sebelum kita tutup, ada sesuatu yang ingin Anda tambahkan?'",
        answer:
          "Saya hanya ingin menegaskan kembali minat saya pada posisi ini. Dari percakapan tadi, saya makin yakin pengalaman saya mengelola jadwal dan berkoordinasi dengan berbagai pihak cocok dengan tantangan tim. Terima kasih atas waktu dan kesempatannya.",
        verdict: "kuat",
        analysis:
          "Ringkas satu nilai, menunjukkan ketertarikan yang tulus setelah percakapan, dan menutup dengan hormat. Tidak mengulang seluruh wawancara."
      }
    ],
    commonMistakes: [
      {
        mistake: "Menjawab 'tidak ada' saat diberi kesempatan menambahkan.",
        impact: "Kesan terakhir menjadi datar dan peluang menegaskan nilai hilang.",
        fix: "Siapkan satu kalimat penutup yang merangkum nilai utama dan minat."
      },
      {
        mistake: "Menanyakan kapan pasti diterima.",
        impact: "Terkesan menekan dan kurang profesional.",
        fix: "Tanyakan tahapan proses dan waktu kabar yang wajar."
      },
      {
        mistake: "Langsung mengumpulkan barang sebelum wawancara ditutup.",
        impact: "Memberi sinyal tidak tertarik atau tidak sabar.",
        fix: "Tetap tenang sampai pewawancara benar-benar menutup sesi."
      }
    ],
    activities: [
      compareAnswers({
        key: "w09-l02-a1",
        instruction: "Bandingkan dua penutup wawancara, lalu pilih yang lebih kuat.",
        question:
          "Pewawancara bertanya: 'Ada yang ingin Anda tambahkan sebelum kita selesai?'",
        criteria: [
          "Merangkum nilai tanpa mengulang seluruh jawaban",
          "Menunjukkan ketertarikan yang tulus",
          "Menutup dengan sopan dan profesional"
        ],
        answers: [
          [
            "a",
            "Tidak ada, saya rasa semua sudah saya jawab. Terima kasih.",
            "Analisis: datar. Sopan, tetapi tidak memanfaatkan kesempatan untuk menegaskan nilai atau minat."
          ],
          [
            "b",
            "Saya ingin menegaskan bahwa saya sangat tertarik dengan posisi ini. Pengalaman saya mengelola jadwal dan koordinasi lintas divisi sepertinya relevan dengan kebutuhan tim yang tadi dibahas. Terima kasih atas waktu yang Bapak/Ibu berikan.",
            "Analisis: kuat. Ringkas, relevan dengan pembicaraan tadi, dan ditutup dengan hormat."
          ],
          [
            "c",
            "Sebenarnya saya masih punya banyak kemampuan lain, boleh saya ceritakan semuanya dari awal?",
            "Analisis: kurang. Mengulang wawancara tidak perlu dan bisa membuat pewawancara kehilangan waktu."
          ]
        ],
        better: "b",
        explanation:
          "Penutup terkuat merangkum nilai dalam satu kalimat, menghubungkannya dengan percakapan tadi, dan berterima kasih tanpa mengulang seluruh wawancara."
      }),
      whatWouldYouSay({
        key: "w09-l02-a2",
        instruction: "Pilih respons paling tepat saat wawancara akan ditutup.",
        scenario:
          "Wawancara telah selesai dan pewawancara berkata: 'Terima kasih sudah datang. Kami akan mengabari dalam satu minggu.'",
        options: [
          [
            "a",
            "Baik, terima kasih atas waktunya. Saya menantikan kabar dari tim dan siap bila ada tahap berikutnya.",
            "Paling tepat: sopan, tenang, dan menghargai proses yang dijelaskan pewawancara.",
            100,
            "Pewawancara mendapat kesan terakhir yang profesional dan ramah."
          ],
          [
            "b",
            "Satu minggu terlalu lama. Bisa lebih cepat? Saya ada tawaran lain.",
            "Menekan pewawancara di akhir sesi menurunkan kesan profesional dan terdengar mengancam.",
            10,
            "Pewawancara merasa ditekan dan mungkin menilai negatif sikapmu."
          ],
          [
            "c",
            "Baik, terima kasih. Berarti saya tunggu ya, kalau tidak ada kabar saya telepon setiap hari.",
            "Terima kasihnya baik, tetapi rencana menelepon setiap hari terkesan menekan dan tidak sabar.",
            40,
            "Pewawancara khawatir kamu akan sering menghubungi tanpa mengikuti proses.",
            "Cukup tanyakan atau ikuti waktu yang dijanjikan, lalu follow-up dengan sopan setelah lewat."
          ],
          [
            "d",
            "Baik. Sebelum saya pergi, sebenarnya berapa peluang saya diterima?",
            "Meminta jaminan peluang di akhir wawancara menempatkan pewawancara pada posisi tidak nyaman.",
            20,
            "Suasana akhir menjadi canggung."
          ]
        ],
        explanation:
          "Akhiri dengan mengucapkan terima kasih, mengonfirmasi bahwa kamu menantikan kabar, dan menghormati waktu yang dijanjikan. Hindari menekan atau meminta jaminan hasil."
      }),
      reflection({
        key: "w09-l02-a3",
        instruction: "Jawab pertanyaan refleksi berikut dengan jujur.",
        questions: [
          ["q1", "Kalimat penutup apa yang biasa kamu pakai di akhir wawancara? Apakah sudah menegaskan nilai dan minatmu?"],
          ["q2", "Tulis satu kalimat ringkasan nilai yang akan kamu gunakan di wawancara berikutnya."]
        ]
      })
    ],
    summaryPoints: [
      "Gunakan kesempatan terakhir untuk menegaskan satu nilai utama dan minat pada posisi.",
      "Tanyakan tahapan berikutnya dan waktu kabar, bukan meminta jaminan diterima.",
      "Ucapkan terima kasih dan tetap tenang sampai wawancara benar-benar selesai."
    ],
    application: {
      challenge:
        "Latih penutup wawancaramu dalam tiga kalimat: ringkasan nilai, minat, dan terima kasih.",
      reflection:
        "Setelah berlatih, apakah penutupmu terdengar tulus atau dibuat-buat? Bagaimana kamu membuatnya lebih alami?"
    }
  },

  {
    title: "Negosiasi dan percakapan penawaran awal",
    summary:
      "Saat perusahaan menyampaikan ketertarikan atau penawaran, jangan langsung menerima atau menolak tanpa berpikir. Pelajari cara menanggapi penawaran secara profesional dan membuka negosiasi yang sehat.",
    estimatedMinutes: 12,
    objectives: [
      "Menanggapi penawaran awal tanpa terburu-buru menerima atau menolak.",
      "Menilai keseluruhan paket kerja, bukan hanya gaji pokok.",
      "Menyampaikan permintaan negosiasi dengan sopan dan berbasis alasan."
    ],
    materi: [
      p(
        "Percakapan penawaran adalah momen ketika perusahaan menunjukkan minat serius. Banyak kandidat langsung berkata 'iya, saya terima' karena senang atau takut kehilangan kesempatan, lalu menyesal. Sebaliknya, menolak mentah-mentah tanpa membaca detail juga merugikan."
      ),
      p(
        "Menanggapi penawaran dengan tenang bukan berarti bermain keras. Kamu cukup berterima kasih, meminta waktu meninjau, lalu mengajukan pertanyaan atau usulan yang jelas."
      ),
      h("Langkah menerima kabar penawaran"),
      ul(
        "Ucapkan terima kasih dan tunjukkan apresiasi atas tawarannya.",
        "Minta waktu yang wajar untuk membaca rincian, misalnya satu sampai tiga hari kerja.",
        "Periksa komponen paket: gaji pokok, tunjangan, bonus, jam kerja, lokasi atau sistem kerja, masa kontrak, dan tanggal mulai.",
        "Bandingkan dengan kebutuhanmu dan data pasar sebelum memutuskan."
      ),
      note(
        "Jangan bernegosiasi di tempat tanpa data",
        "Saat menerima angka di telepon, kamu boleh berkata: 'Terima kasih, saya ingin meninjau rinciannya dulu dan akan memberi kabar paling lambat dua hari kerja.' Ini sopan dan memberi ruang berpikir.",
        "tip"
      ),
      h("Menyampaikan negosiasi"),
      p(
        "Ajukan satu atau dua permintaan utama yang paling penting, bukan daftar panjang. Jelaskan alasan yang relevan dengan nilai dan tanggung jawab posisi, bukan hanya kebutuhan pribadi. Contoh: 'Terima kasih atas penawarannya. Setelah meninjau tanggung jawab posisi ini, apakah ada ruang untuk menyesuaikan gaji pokok ke RpX? Saya membawa pengalaman ... yang bisa langsung membantu tim.'"
      ),
      p(
        "Jika anggaran gaji tidak bisa berubah, tanyakan komponen lain yang mungkin fleksibel: tunjangan, jadwal kerja, dukungan pelatihan, atau peninjauan gaji lebih awal. Keputusanmu tidak harus hanya bergantung pada satu angka."
      ),
      p(
        "Jika kamu menolak penawaran, sampaikan dengan sopan dan singkat. Jika menerima, minta penawaran tertulis yang memuat komponen yang disepakati agar tidak ada salah paham di kemudian hari."
      ),
      tbl(
        ["Komponen", "Pertanyaan yang perlu dipastikan"],
        [
          ["Gaji pokok", "Berapa jumlah bersih setelah potongan, dan kapan tanggal pembayaran?"],
          ["Tunjangan dan bonus", "Apa saja yang tetap dan apa yang bergantung pada kinerja perusahaan?"],
          ["Jam kerja dan lokasi", "Apakah ada shift, lembur, atau kebijakan kerja jarak jauh?"],
          ["Kontrak dan masa percobaan", "Berapa lama, apa syaratnya, dan bagaimana peninjauannya?"],
          ["Tanggal mulai", "Apakah bisa disepakati tanpa mengganggu komitmen sebelumnya?"]
        ]
      )
    ],
    concepts: [
      {
        title: "Terima kasih, lalu minta waktu",
        body: "Menanggapi penawaran dengan apresiasi dan meminta waktu meninjau adalah langkah profesional."
      },
      {
        title: "Nilai keseluruhan paket",
        body: "Gaji pokok bukan satu-satunya komponen; tunjangan, jam kerja, dan pengembangan juga memengaruhi keputusan."
      },
      {
        title: "Negosiasi berbasis alasan",
        body: "Ajukan sedikit permintaan utama dengan alasan nilai dan tanggung jawab, bukan daftar tuntutan."
      }
    ],
    examples: [
      {
        situation: "Perusahaan menawarkan gaji di bawah ekspektasimu melalui telepon.",
        answer:
          "Wah, kok segitu? Tadi saya minta lebih tinggi. Kalau tidak bisa naik, saya tidak mau, ya.",
        verdict: "lemah",
        analysis:
          "Reaksi spontan yang menolak tanpa meninjau atau menjelaskan alasan. Kamu kehilangan kesempatan bernegosiasi dan terdengar tidak profesional."
      },
      {
        situation: "Perusahaan menawarkan gaji di bawah ekspektasimu melalui telepon.",
        answer:
          "Terima kasih atas penawarannya. Saya tertarik dengan posisinya, tetapi angka itu sedikit di bawah rentang yang saya hitung berdasarkan data pasar untuk tanggung jawab ini. Saya ingin meninjau rinciannya dulu, lalu apakah kita bisa mendiskusikan penyesuaiannya dalam dua hari kerja?",
        verdict: "kuat",
        analysis:
          "Mengapresiasi tawaran, menyatakan ketertarikan, menjelaskan alasan dengan data, dan meminta waktu sebelum bernegosiasi. Sopan dan tetap profesional."
      }
    ],
    commonMistakes: [
      {
        mistake: "Langsung menerima atau menolak di tempat.",
        impact: "Keputusan diambil tanpa membaca rincian dan bisa merugikanmu.",
        fix: "Ucapkan terima kasih dan minta waktu wajar untuk meninjau."
      },
      {
        mistake: "Bernegosiasi tanpa alasan yang relevan.",
        impact: "Terkesan hanya menuntut dan sulit dipenuhi perusahaan.",
        fix: "Hubungkan permintaan dengan data pasar, nilai, dan tanggung jawab posisi."
      },
      {
        mistake: "Hanya fokus pada gaji pokok.",
        impact: "Kehilangan peluang mendapatkan kompensasi atau fleksibilitas lain yang bernilai.",
        fix: "Tanyakan juga tunjangan, pengembangan, dan fleksibilitas paket."
      }
    ],
    activities: [
      scenarioChallenge({
        key: "w09-l03-a1",
        instruction: "Pilih respons paling tepat saat menerima penawaran awal melalui telepon.",
        scenario:
          "Perusahaan menawarkan posisi yang kamu inginkan dengan gaji 10 persen di bawah ekspektasi yang sudah kamu riset. Mereka bertanya apakah kamu bersedia menerima.",
        options: [
          [
            "a",
            "Terima dengan senang hati saat itu juga agar tidak kehilangan kesempatan.",
            "Menerima tanpa meninjau detail bisa merugikanmu, terutama jika masih ada ruang diskusi.",
            30,
            "Kamu kehilangan kesempatan memahami komponen paket dan menyesuaikan gaji.",
            "Lebih baik berterima kasih, meninjau rincian, lalu berdiskusi bila perlu."
          ],
          [
            "b",
            "Terima kasih atas penawarannya. Saya tertarik dengan posisi ini. Boleh saya meninjau rincian paketnya dulu dan menghubungi kembali paling lambat dua hari kerja untuk mendiskusikan angka tersebut?",
            "Tepat: mengapresiasi, menunjukkan ketertarikan, meminta waktu wajar, dan menyiapkan ruang diskusi.",
            100,
            "Perusahaan menghargai keseriusanmu dan negosiasi tetap terbuka."
          ],
          [
            "c",
            "Menolak langsung karena gaji di bawah ekspektasi tanpa menanyakan komponen lain.",
            "Terlalu cepat menutup peluang; mungkin ada komponen lain yang bisa disesuaikan.",
            30,
            "Kamu kehilangan posisi yang sebenarnya diminati tanpa memahami paket keseluruhan.",
            "Tinjau keseluruhan paket dan diskusikan sebelum menolak."
          ],
          [
            "d",
            "Menyebut angka yang jauh lebih tinggi dari riset agar punya ruang tawar.",
            "Angka yang tidak realistis dapat membuat tawaran ditarik atau kredibilitasmu dipertanyakan.",
            20,
            "Perusahaan bisa menganggap ekspektasimu tidak sesuai anggaran."
          ]
        ],
        explanation:
          "Saat menerima penawaran awal, ucapkan terima kasih, tunjukkan ketertarikan, dan minta waktu wajar untuk meninjau rincian. Setelah itu kamu bisa berdiskusi dengan alasan yang jelas."
      }),
      buildAnswer({
        key: "w09-l03-a2",
        instruction: "Susun langkah menanggapi penawaran kerja yang lebih rendah dari ekspektasi ke dalam urutan yang tepat.",
        scenario:
          "Kamu menerima penawaran melalui surel dengan rincian paket. Kamu ingin menegosiasikan gaji pokok tanpa merusak hubungan baik.",
        parts: [
          ["a", "Sampaikan usulan angka yang wajar beserta satu alasan berbasis nilai dan tanggung jawab posisi."],
          ["b", "Ucapkan terima kasih dan nyatakan ketertarikanmu pada posisi tersebut."],
          ["c", "Tanyakan apakah masih ada ruang penyesuaian atau komponen lain yang bisa didiskusikan."],
          ["d", "Tinjau rincian paket dan bandingkan dengan riset pasar serta kebutuhanmu."]
        ],
        order: ["b", "d", "a", "c"],
        explanation:
          "Mulai dengan apresiasi, tinjau rincian, ajukan usulan beralasan, lalu buka ruang diskusi. Urutan ini menjaga hubungan tetap profesional."
      }),
      independentPractice({
        key: "w09-l03-a3",
        instruction: "Tulis skrip singkat untuk menanggapi penawaran yang ingin kamu negosiasikan.",
        scenario:
          "Gunakan situasi nyata atau bayangkan kamu mendapat penawaran untuk posisi incaran dengan satu komponen yang ingin didiskusikan.",
        guide: [
          "Kalimat 1: ucapkan terima kasih dan nyatakan ketertarikan.",
          "Kalimat 2: sebut komponen paket yang ingin didiskusikan.",
          "Kalimat 3: sebut alasan singkat berbasis data atau nilai yang kamu bawa.",
          "Kalimat 4: ajukan usulan yang jelas dan wajar.",
          "Kalimat 5: buka ruang diskusi dengan nada sopan."
        ],
        rubric: [
          ["Apresiasi di awal", "Tidak langsung menuntut atau menolak."],
          ["Alasan jelas", "Permintaan didukung data, nilai, atau tanggung jawab."],
          ["Usulan spesifik", "Menyebut angka atau komponen yang ingin disepakati."],
          ["Nada profesional", "Sopan dan terbuka untuk berdiskusi."]
        ],
        modelAnswer:
          "Terima kasih atas penawaran dan kesempatan bergabung dengan tim. Saya sangat tertarik dengan posisi ini. Saya sudah meninjau rinciannya dan melihat gaji pokok yang ditawarkan sedikit di bawah rentang pasar untuk tanggung jawab posisi ini. Berdasarkan pengalaman saya mengelola koordinasi lima divisi dan hasil yang saya capai, apakah ada ruang untuk menyesuaikan gaji pokok ke Rp8 juta? Jika anggaran gaji pokok sudah tetap, saya juga terbuka mendiskusikan komponen pengembangan atau peninjauan gaji pada masa percobaan. Terima kasih, saya menantikan tanggapan Bapak/Ibu.",
        minChars: 180
      })
    ],
    summaryPoints: [
      "Tanggapi penawaran dengan apresiasi dan minta waktu wajar untuk meninjau.",
      "Nilai keseluruhan paket, bukan hanya gaji pokok.",
      "Ajukan negosiasi dengan alasan yang relevan dan usulan yang spesifik."
    ],
    application: {
      challenge:
        "Tulis daftar komponen paket yang paling penting bagimu beserta batas bawah yang bisa kamu terima untuk masing-masing.",
      reflection:
        "Jika perusahaan tidak bisa menaikkan gaji pokok, komponen apa yang masih bisa membuat penawaran itu layak bagimu?"
    }
  },

  {
    title: "Follow-up setelah wawancara",
    summary:
      "Wawancara tidak benar-benar selesai saat kamu keluar dari ruangan. Pelajari cara mengirim pesan terima kasih, menanyakan kabar dengan sopan, dan menjaga profesionalisme setelah wawancara.",
    estimatedMinutes: 10,
    objectives: [
      "Menulis pesan terima kasih yang singkat dan relevan setelah wawancara.",
      "Menentukan waktu dan isi follow-up yang sopan saat belum ada kabar.",
      "Menangani penolakan dengan profesional dan menjaga hubungan baik."
    ],
    materi: [
      p(
        "Pesan terima kasih setelah wawancara bukan sekadar formalitas. Pesan ini mengingatkan pewawancara tentang dirimu, menunjukkan apresiasi, dan bisa menegaskan kembali hal yang relevan dengan posisi."
      ),
      h("Pesan terima kasih yang baik"),
      ul(
        "Kirim dalam 24 jam melalui kanal yang wajar, misalnya surel rekrutmen atau pesan yang memang dipakai komunikasi.",
        "Sebut nama pewawancara dan posisi yang dilamar.",
        "Sebut satu hal spesifik dari percakapan yang membuatmu makin tertarik.",
        "Tegaskan singkat kesiapanmu untuk tahap berikutnya.",
        "Jaga pesan tetap singkat, sekitar tiga sampai lima kalimat."
      ),
      note(
        "Jangan mengirim ulang lamaran atau mengulang semua jawaban",
        "Pesan terima kasih cukup singkat. Hindari melampirkan ulang CV tanpa diminta atau menulis esai yang mengulang seluruh wawancara.",
        "tip"
      ),
      h("Menanyakan kabar"),
      p(
        "Ikuti waktu yang dijanjikan pewawancara. Jika belum ada kabar setelah lewat satu sampai dua hari kerja dari batas waktu tersebut, kamu boleh mengirim satu surel singkat untuk menanyakan perkembangan proses. Sertakan nama, posisi, tanggal wawancara, dan nada yang sopan."
      ),
      p(
        "Jika belum ada kabar pada percobaan pertama, tunggu beberapa hari kerja sebelum menghubungi lagi. Satu kali follow-up sudah cukup untuk menunjukkan minat; terlalu sering bisa terkesan menekan. Kamu juga boleh mempertimbangkan tawaran lain sambil menunggu."
      ),
      h("Jika diterima atau ditolak"),
      p(
        "Jika ditolak, balas dengan singkat dan sopan. Ucapkan terima kasih atas waktunya dan, bila nyaman, minta masukan singkat untuk pengembangan diri. Tetap menjaga hubungan baik karena perusahaan atau perekrut bisa membuka peluang lain di masa depan."
      ),
      p(
        "Jika diterima, konfirmasi penerimaan secara tertulis, tanyakan langkah selanjutnya, dan pastikan detail penawaran yang disepakati. Profesionalisme setelah wawancara mencakup komunikasi yang jelas sampai hari pertama kerja."
      ),
      tbl(
        ["Situasi", "Tindakan", "Hindari"],
        [
          ["Sehari setelah wawancara", "Kirim pesan terima kasih singkat dan spesifik", "Pesan panjang yang mengulang seluruh jawaban"],
          ["Belum ada kabar lewat tenggat", "Kirim satu surel follow-up sopan", "Menelepon berulang kali atau mengirim pesan setiap hari"],
          ["Ditolak", "Balas terima kasih, jaga hubungan baik", "Membalas dengan kecewa atau menuduh"],
          ["Diterima", "Konfirmasi tertulis dan tanyakan langkah berikutnya", "Menghilang atau menunda konfirmasi tanpa kabar"]
        ]
      )
    ],
    concepts: [
      {
        title: "Pesan terima kasih yang spesifik",
        body: "Singkat, dikirim dalam 24 jam, menyebut satu hal dari percakapan, dan menegaskan kesiapan untuk tahap berikutnya."
      },
      {
        title: "Satu follow-up yang sopan",
        body: "Tunggu melewati tenggat yang dijanjikan, lalu kirim satu pesan singkat; jangan menekan dengan menghubungi berulang."
      },
      {
        title: "Profesional di semua hasil",
        body: "Baik diterima maupun ditolak, balas dengan sopan dan tindakan yang jelas."
      }
    ],
    examples: [
      {
        situation: "Setelah wawancara dengan manajer, kamu mengirim pesan terima kasih melalui surel.",
        answer:
          "Kepada Bapak Andi, terima kasih atas wawancaranya tadi. Saya senang bisa berdiskusi, terutama tentang cara tim menangani prioritas saat tenggat ketat. Penjelasan Bapak membuat saya makin yakin pengalaman koordinasi saya relevan dengan posisi ini. Saya siap bila ada tahap berikutnya. Hormat saya, Rani.",
        verdict: "kuat",
        analysis:
          "Singkat, menyebut hal spesifik dari percakapan, menegaskan relevansi, dan sopan. Tidak berlebihan."
      },
      {
        situation: "Setelah wawancara dengan manajer, kamu mengirim pesan terima kasih melalui surel.",
        answer:
          "Pak, saya sangat butuh pekerjaan ini, tolong pilih saya. Saya janji akan bekerja sangat keras dan melakukan apa pun. Kalau bisa kabari saya hari ini juga ya Pak, karena saya ada tawaran lain.",
        verdict: "lemah",
        analysis:
          "Terkesan memohon dan menekan sekaligus. Tidak menunjukkan nilai profesional dan bisa menurunkan kesan pewawancara."
      }
    ],
    commonMistakes: [
      {
        mistake: "Mengirim pesan terima kasih yang sangat panjang dan mengulang semua jawaban.",
        impact: "Pewawancara tidak punya waktu membaca dan pesan kehilangan fokus.",
        fix: "Cukup tiga sampai lima kalimat dengan satu hal spesifik dari percakapan."
      },
      {
        mistake: "Mengirim follow-up setiap hari saat belum ada kabar.",
        impact: "Terkesan menekan dan tidak menghargai proses rekrutmen.",
        fix: "Tunggu melewati tenggat yang dijanjikan, lalu kirim satu follow-up sopan."
      },
      {
        mistake: "Membalas penolakan dengan emosi atau menyebarkan keluhan.",
        impact: "Menutup peluang di masa depan dan merusak reputasi profesional.",
        fix: "Balas dengan singkat dan sopan, jaga hubungan baik."
      }
    ],
    activities: [
      spotMistake({
        key: "w09-l04-a1",
        instruction: "Tandai semua masalah pada pesan follow-up berikut.",
        scenario:
          "Kandidat mengirim pesan tiga hari setelah wawancara: 'Halo Kak, saya kemarin wawancara. Kok belum ada kabar ya? Saya kan sudah kasih jawaban terbaik. Tolong dikabari hari ini ya, saya butuh cepat soalnya ada tawaran lain. Kalau bisa sekalian kabari gajinya.'",
        options: [
          ["a", "Nada menuntut dan menekan pewawancara.", "Benar. Kata 'kok belum ada kabar' dan 'tolong dikabari hari ini' terdengar menuntut."],
          ["b", "Tidak menyebut nama, posisi, atau tanggal wawancara.", "Benar. Pewawancara mungkin kesulitan mengingat siapa yang menghubungi."],
          ["c", "Menyebut tawaran lain sebagai ancaman.", "Benar. Kalimat tentang tawaran lain di sini terdengar memaksa."],
          ["d", "Mengucapkan terima kasih.", "Salah. Pesan tersebut tidak mengandung terima kasih, itu justru salah satu masalahnya."],
          ["e", "Menanyakan gaji sekaligus tanpa konteks.", "Benar. Topik gaji tidak sesuai dalam pesan follow-up status seperti ini."]
        ],
        correct: ["a", "b", "c", "e"]
      }),
      chooseBest({
        key: "w09-l04-a2",
        instruction: "Pilih pesan follow-up paling tepat setelah melewati tenggat kabar.",
        question:
          "Kamu dijanjikan kabar dalam lima hari kerja, tetapi belum ada balasan setelah tujuh hari kerja. Apa pesan yang paling tepat?",
        options: [
          ["a", "\"Pak, saya belum dapat kabar. Apakah saya tidak lolos?\"", "Terlalu cepat menyimpulkan dan kurang sopan."],
          ["b", "\"Kepada Bapak/Ibu, saya ingin menanyakan perkembangan proses seleksi untuk posisi [nama posisi] yang saya ikuti pada [tanggal]. Saya masih tertarik dan siap memberikan informasi tambahan bila diperlukan. Terima kasih.\"", "Tepat: sopan, menyebut konteks, menunjukkan minat, dan tidak menekan."],
          ["c", "\"Halo, tolong dibalas ya pesan saya. Sudah seminggu nih.\"", "Terlalu santai dan menuntut, tanpa konteks yang jelas."],
          ["d", "\"Saya tunggu jawaban secepatnya karena ada tawaran lain.\"", "Terkesan mengancam dan menekan."]
        ],
        correct: "b"
      }),
      reflection({
        key: "w09-l04-a3",
        instruction: "Jawab pertanyaan refleksi berikut dengan jujur.",
        questions: [
          ["q1", "Apakah kamu biasanya mengirim pesan terima kasih setelah wawancara? Apa yang membuatmu ragu atau lupa?"],
          ["q2", "Tulis kerangka tiga kalimat untuk pesan terima kasih setelah wawancara berikutnya."]
        ]
      })
    ],
    summaryPoints: [
      "Kirim pesan terima kasih singkat dan spesifik dalam 24 jam setelah wawancara.",
      "Ikuti tenggat kabar dan kirim satu follow-up sopan jika terlewat.",
      "Tanggapi hasil apa pun dengan profesional dan jaga hubungan baik."
    ],
    application: {
      challenge:
        "Setelah wawancara atau simulasi wawancara berikutnya, tulis dan kirim pesan terima kasih sungguhan dalam 24 jam.",
      reflection:
        "Bagaimana reaksi lawan bicara setelah menerima pesanmu? Apa yang akan kamu perbaiki pada pesan berikutnya?"
    }
  }
]);
