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
  ul,
  whatWouldYouSay,
  worldLessons
} from "../builders.js";

export const thinkOnYourFeetLessons = worldLessons("think-on-your-feet", [
  {
    title: "Pertanyaan situasional: kerangka tiga langkah",
    summary:
      "Pertanyaan 'apa yang akan kamu lakukan jika' menguji cara berpikir, bukan hafalan jawaban benar. Pelajari kerangka memahami, memprioritaskan, dan bertindak.",
    estimatedMinutes: 12,
    objectives: [
      "Mengenali struktur pertanyaan situasional.",
      "Menggunakan kerangka pahami, prioritaskan, bertindak saat menjawab.",
      "Menjelaskan alasan di balik tindakan hipotetis dengan jelas."
    ],
    materi: [
      p(
        "Pertanyaan situasional menggambarkan skenario yang mungkin belum pernah kamu alami, lalu meminta apa yang akan kamu lakukan. Tujuannya melihat cara kamu menilai keadaan dan memutuskan, bukan mencari jawaban tunggal yang sempurna."
      ),
      p(
        "Karena itu, jawaban yang baik menunjukkan proses berpikir, bukan hanya hasil akhir. Pewawancara ingin mendengar pertimbanganmu dan tahu bahwa kamu tidak asal bertindak."
      ),
      h("Kerangka tiga langkah"),
      ol(
        "Pahami: tunjukkan apa yang kamu perhatikan dari situasi dan hal penting yang perlu diklarifikasi.",
        "Prioritaskan: sebutkan kriteria yang kamu pakai untuk menentukan hal pertama yang harus ditangani.",
        "Bertindak: jelaskan tindakan konkret dan siapa yang perlu dikabari atau dilibatkan."
      ),
      note(
        "Boleh bertanya balik",
        "Dalam pertanyaan situasional, meminta klarifikasi yang wajar bukan tanda lemah. Contohnya, 'Sebelum memutuskan, saya akan memastikan apakah tenggat itu sudah disepakati klien.'",
        "tip"
      ),
      p(
        "Hindari dua ekstrem. Pertama, langsung melompat ke tindakan tanpa menunjukkan pertimbangan. Kedua, terlalu banyak menganalisis hingga tidak jelas apa yang akan kamu lakukan."
      ),
      p(
        "Jawaban situasional yang baik biasanya 30 sampai 60 detik: satu kalimat untuk memahami, satu untuk prioritas, dan dua sampai tiga kalimat untuk tindakan dan komunikasi."
      )
    ],
    concepts: [
      {
        title: "Pahami, prioritaskan, bertindak",
        body: "Tunjukkan apa yang kamu perhatikan, kriteria prioritasmu, lalu tindakan konkret dan komunikasi."
      },
      {
        title: "Proses lebih penting daripada jawaban tunggal",
        body: "Pewawancara menilai cara kamu mempertimbangkan keadaan dan trade-off."
      },
      {
        title: "Klarifikasi yang wajar",
        body: "Memastikan informasi penting sebelum bertindak menunjukkan pertimbangan yang matang."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Apa yang akan Anda lakukan jika rekan satu tim tiba-tiba tidak hadir saat tenggat?'",
        answer:
          "Saya akan langsung mengerjakan tugasnya sendiri dan berusaha menyelesaikan semuanya malam itu juga.",
        verdict: "bisa-diperbaiki",
        analysis:
          "Tindakan cepat memang baik, tetapi tidak menunjukkan penilaian prioritas, komunikasi, atau pemeriksaan kualitas. Solusi mengerjakan semuanya sendiri juga berisiko."
      },
      {
        situation: "Pertanyaan: 'Apa yang akan Anda lakukan jika rekan satu tim tiba-tiba tidak hadir saat tenggat?'",
        answer:
          "Pertama saya cek bagian mana yang belum selesai dan batas waktunya, lalu saya kabari atasan bahwa ada perubahan ketersediaan orang. Saya prioritaskan bagian yang dibutuhkan lebih dulu dan membagi sisa pekerjaan dengan anggota lain yang bisa membantu. Jika kualitas tetap bisa dijaga, saya lanjutkan; jika tidak, saya usulkan penyesuaian tenggat.",
        verdict: "kuat",
        analysis:
          "Memahami situasi, menetapkan prioritas, berkomunikasi dengan atasan, dan memberi solusi. Menunjukkan cara berpikir yang terorganisir tanpa mengambil seluruh beban."
      }
    ],
    commonMistakes: [
      {
        mistake: "Langsung bertindak tanpa memahami situasi.",
        impact: "Keputusan bisa salah sasaran dan pewawancara tidak melihat pertimbanganmu.",
        fix: "Sebutkan hal penting yang kamu perhatikan lebih dulu."
      },
      {
        mistake: "Menjawab terlalu abstrak tanpa tindakan konkret.",
        impact: "Pewawancara tidak tahu apa yang benar-benar akan kamu lakukan.",
        fix: "Tutup dengan tindakan spesifik dan siapa yang kamu kabari."
      },
      {
        mistake: "Menganggap hanya ada satu jawaban benar.",
        impact: "Kamu berhenti mengeksplorasi trade-off dan jawaban terasa kaku.",
        fix: "Tunjukkan pertimbangan dan alternatif yang kamu nilai."
      }
    ],
    activities: [
      chooseBest({
        key: "w06-l01-a1",
        instruction: "Pilih jawaban situasional yang paling kuat.",
        question:
          "Atasan Anda meminta laporan dengan data yang belum lengkap dan harus selesai sore ini. Apa yang akan Anda lakukan?",
        options: [
          ["a", "Mengerjakan laporan dengan data seadanya dan berharap tidak ada yang bertanya.", "Tidak menunjukkan tanggung jawab atas kualitas data dan tidak berkomunikasi tentang risiko."],
          ["b", "Menjelaskan data yang belum lengkap dan dampaknya ke atasan, menanyakan apakah laporan bisa memakai data yang tersedia dengan catatan bagian yang belum lengkap, lalu menyelesaikan bagian yang bisa dikerjakan lebih dulu.", "Kuat: memahami situasi, berkomunikasi tentang keterbatasan, mencari kesepakatan, dan tetap bertindak."],
          ["c", "Menolak membuat laporan karena datanya belum lengkap.", "Terlalu kaku dan tidak mencari jalan keluar; laporan tetap dibutuhkan sore ini."],
          ["d", "Menelepon semua pihak yang memegang data dan menunggu semua data lengkap tanpa memberi tahu atasan.", "Tidak menyadari tenggat; atasan tidak tahu ada risiko keterlambatan."]
        ],
        correct: "b"
      }),
      buildAnswer({
        key: "w06-l01-a2",
        instruction: "Susun jawaban situasional berikut menggunakan kerangka pahami, prioritaskan, bertindak.",
        scenario:
          "Pertanyaan: 'Seorang pelanggan marah di depan loket karena pesanannya belum datang. Antrean di belakangnya panjang. Apa yang akan Anda lakukan?'",
        parts: [
          ["a", "Saya cek status pesanan dan memberi perkiraan yang jelas, lalu mencatat keluhan untuk ditindaklanjuti ke bagian pengiriman."],
          ["b", "Saya akan memastikan dulu inti masalahnya dan apa yang dibutuhkan pelanggan saat ini, misalnya kepastian status pesanan."],
          ["c", "Saya akan mengutamakan meredakan situasi tanpa mengabaikan antrean, misalnya meminta rekan membuka jalur lain sementara saya menangani pelanggan tersebut."]
        ],
        order: ["b", "c", "a"],
        explanation:
          "Urutan kerangka: pahami inti masalah, prioritaskan (pelanggan marah dan antrean), lalu bertindak dan menindaklanjuti. Melompat ke tindakan tanpa memahami masalah bisa salah sasaran."
      }),
      compareAnswers({
        key: "w06-l01-a3",
        instruction: "Bandingkan dua jawaban situasional, lalu pilih yang lebih kuat.",
        question: "Apa yang akan Anda lakukan jika menemukan kesalahan pada pekerjaan yang sudah Anda kirim?",
        criteria: [
          "Menunjukkan pemahaman risiko",
          "Ada prioritas yang jelas",
          "Ada tindakan konkret dan komunikasi"
        ],
        answers: [
          ["a", "Saya akan memperbaikinya diam-diam sebelum ada yang tahu.", "Analisis: lemah. Menyembunyikan kesalahan meningkatkan risiko dan menghilangkan kepercayaan saat ketahuan."],
          ["b", "Saya akan segera memberi tahu pihak yang menerima pekerjaan itu, memperbaiki bagian yang salah, dan memeriksa apakah ada bagian lain yang terdampak sebelum mengirim versi perbaikan.", "Analisis: kuat. Komunikasi cepat, perbaikan konkret, dan pemeriksaan dampak. Menunjukkan tanggung jawab."],
          ["c", "Saya akan menunggu sampai ada yang menyadarinya, baru memperbaiki.", "Analisis: lemah. Menunda berarti dampak kesalahan makin besar."]
        ],
        better: "b",
        explanation:
          "Jawaban terkuat mengutamakan komunikasi cepat dan perbaikan yang menyeluruh. Menyembunyikan atau menunda kesalahan justru memperbesar risiko."
      })
    ],
    summaryPoints: [
      "Pertanyaan situasional menilai proses berpikir, bukan satu jawaban benar.",
      "Gunakan kerangka pahami, prioritaskan, bertindak.",
      "Tutup selalu dengan tindakan konkret dan komunikasi."
    ],
    application: {
      challenge:
        "Latih satu pertanyaan situasional dari lowongan incaranmu dengan kerangka tiga langkah dalam 60 detik.",
      reflection:
        "Langkah mana yang paling sering kamu lewati: memahami, memprioritaskan, atau bertindak? Bagaimana cara memperbaikinya?"
    }
  },

  {
    title: "Prioritas saat banyak pekerjaan",
    summary:
      "Pertanyaan prioritas menguji apakah kamu bisa memutuskan saat semuanya terasa penting. Pelajari cara menjelaskan kriteria prioritas yang masuk akal.",
    estimatedMinutes: 12,
    objectives: [
      "Menjelaskan kriteria prioritas berdasarkan dampak, tenggat, dan ketergantungan.",
      "Mengomunikasikan prioritas kepada pihak yang berkepentingan.",
      "Menunjukkan kesadaran akan kapasitas diri."
    ],
    materi: [
      p(
        "Pertanyaan prioritas sering muncul dalam bentuk 'bagaimana kamu mengatur banyak tugas sekaligus' atau 'apa yang kamu lakukan jika semuanya penting'. Yang dicari adalah cara kamu menilai keadaan, bukan kecepatanmu mengerjakan."
      ),
      h("Tiga kriteria prioritas"),
      ul(
        "Dampak: apa akibatnya jika pekerjaan ini terlambat atau salah? Siapa yang terdampak?",
        "Tenggat dan ketergantungan: apakah ada orang lain yang menunggu hasilmu, atau ada pekerjaan lain yang tidak bisa dimulai sebelum ini selesai?",
        "Usaha dan risiko: berapa lama pengerjaannya dan seberapa besar kemungkinan gagal?"
      ),
      p(
        "Setelah menilai, urutkan pekerjaan. Yang berdampak besar dan dibutuhkan orang lain lebih dulu, sedangkan yang bisa ditunda atau dibagi didiskusikan."
      ),
      note(
        "Prioritas perlu dikomunikasikan",
        "Memilih prioritas tanpa mengabari pemangku kepentingan bisa membuat orang lain merasa diabaikan. Kabari mereka tentang urutan yang kamu pilih dan alasannya.",
        "tip"
      ),
      p(
        "Jangan lupa kapasitas diri. Jika total pekerjaan melebihi waktu yang tersedia, sampaikan perkiraan yang jujur dan usulkan bantuan, penyesuaian tenggat, atau pengurangan cakupan."
      ),
      p(
        "Tunjukkan juga kesiapan bernegosiasi. Kadang 'urgent' berarti penting bagi seseorang, tetapi tidak selalu bagi tujuan tim. Tanyakan dampaknya agar prioritas tidak hanya ditentukan siapa yang paling keras meminta."
      )
    ],
    concepts: [
      {
        title: "Dampak lebih dahulu",
        body: "Pekerjaan yang keterlambatannya paling merugikan orang lain atau tujuan tim didahulukan."
      },
      {
        title: "Ketergantungan",
        body: "Pekerjaan yang menjadi penghalang bagi orang lain mendapat prioritas lebih tinggi."
      },
      {
        title: "Komunikasi dan kapasitas",
        body: "Sampaikan urutan dan keterbatasan waktumu, lalu usulkan solusi bila kelebihan beban."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Bagaimana Anda memprioritaskan pekerjaan saat semuanya terasa penting?'",
        answer:
          "Saya biasanya mengerjakan yang paling mudah dulu supaya cepat ada yang selesai. Sisanya saya kerjakan sesuai urutan permintaan.",
        verdict: "lemah",
        analysis:
          "Kriteria mudah dan urutan permintaan mengabaikan dampak dan ketergantungan. Bisa berakibat pekerjaan penting terlambat."
      },
      {
        situation: "Pertanyaan: 'Bagaimana Anda memprioritaskan pekerjaan saat semuanya terasa penting?'",
        answer:
          "Saya menilai tiap tugas dari dampaknya dan siapa yang menunggu. Pekerjaan yang dibutuhkan rapat besok dan menghambat rekan lain saya kerjakan lebih dulu. Setelah itu saya kabari pemilik tugas lain tentang urutan yang saya pilih dan perkiraan waktunya, lalu menanyakan apakah ada yang perlu ditukar.",
        verdict: "kuat",
        analysis:
          "Kriteria jelas (dampak dan ketergantungan), ada komunikasi, dan kesediaan menyesuaikan prioritas bila perlu."
      }
    ],
    commonMistakes: [
      {
        mistake: "Memprioritaskan yang paling mudah.",
        impact: "Pekerjaan berdampak besar justru terlambat.",
        fix: "Gunakan kriteria dampak dan ketergantungan, bukan kemudahan."
      },
      {
        mistake: "Menuruti siapa yang paling keras meminta.",
        impact: "Prioritas ditentukan tekanan, bukan kebutuhan tim.",
        fix: "Tanyakan dampak dan tenggat nyata sebelum mengubah urutan."
      },
      {
        mistake: "Tidak mengabari pemangku kepentingan.",
        impact: "Orang lain merasa diabaikan dan tidak bisa menyesuaikan rencananya.",
        fix: "Kabari urutan prioritas dan perkiraan waktu dengan singkat."
      }
    ],
    activities: [
      scenarioChallenge({
        key: "w06-l02-a1",
        instruction: "Pilih keputusan prioritas yang paling tepat.",
        scenario:
          "Pagi ini kamu menerima empat permintaan. A: rekap data untuk presentasi atasan jam 13.00 (butuh 2 jam). B: menjawab pertanyaan klien yang sudah menunggu 2 hari (30 menit). C: merapikan arsip (bisa dikerjakan kapan saja). D: menyiapkan materi onboarding rekan baru untuk besok pagi (1 jam, rekan baru tidak bisa mulai tanpa materi ini). Jam sekarang 09.00.",
        options: [
          ["a", "Mengerjakan C dulu karena paling mudah, lalu A, B, dan D jika sempat.", "Mudah bukan kriteria; ada pekerjaan dengan tenggat dan ketergantungan lebih penting.", 10, "A dan D berisiko terlambat dan rekan baru tertunda.", "Gunakan kriteria dampak dan ketergantungan."],
          ["b", "Mengerjakan A lebih dulu karena tenggatnya paling awal, lalu D, B, dan C.", "Cukup baik, tetapi D dibutuhkan besok pagi dan menghambat rekan baru; keduanya perlu dijadwalkan dengan jelas.", 70, "Jika A molor, D terancam."],
          ["c", "Mengerjakan D dan A lebih dulu karena keduanya bertenggat dan menghambat orang lain, menjawab B di sela-sela (30 menit), dan menunda C.", "Tepat: fokus pada tenggat, dampak, dan ketergantungan, dengan B tetap dijawab karena sudah menunggu 2 hari.", 100, "Semua kebutuhan penting terpenuhi."],
          ["d", "Menjawab B dulu karena klien sudah menunggu paling lama, lalu mengerjakan yang lain sesuai urutan masuk.", "Menjawab B penting, tetapi menumpuk A dan D di akhir berisiko besar.", 40, "A dan D bisa terlambat."]
        ],
        explanation:
          "Prioritas terbaik mempertimbangkan tenggat, dampak, dan ketergantungan: D (menghambat rekan baru), A (tenggat siang), B tetap dijawab karena pelanggan sudah menunggu, dan C ditunda karena tidak mendesak."
      }),
      chooseBest({
        key: "w06-l02-a2",
        instruction: "Pilih respons paling tepat saat kamu tidak sanggup mengerjakan semua permintaan.",
        question:
          "Atasan memberi tiga tugas yang semuanya diminta selesai hari ini, padahal waktumu tidak cukup. Apa yang Anda lakukan?",
        options: [
          ["a", "Menerima semuanya dan mengerjakan sebisa mungkin tanpa memberi tahu siapa pun.", "Risiko besar salah satu pekerjaan terlambat atau kualitas turun tanpa peringatan."],
          ["b", "Menyampaikan perkiraan waktu untuk ketiga tugas, meminta atasan menentukan prioritas, dan menawarkan siapa yang bisa membantu.", "Tepat: transparan tentang kapasitas, memberi pilihan, dan mencari solusi."],
          ["c", "Menolak salah satu tugas tanpa berdiskusi.", "Terlalu kaku; bisa sebenarnya ada solusi dengan prioritas atau bantuan."],
          ["d", "Mengerjakan semuanya dengan tergesa-gesa dan mengirim hasil seadanya.", "Mengorbankan kualitas dan mengecewakan pemakai hasil."]
        ],
        correct: "b"
      }),
      reflection({
        key: "w06-l02-a3",
        instruction: "Jawab pertanyaan refleksi berikut.",
        questions: [
          ["q1", "Saat banyak tugas, kriteria apa yang biasanya kamu pakai? Apakah kriteria itu sudah tepat?"],
          ["q2", "Kapan terakhir kali kamu kewalahan? Apa yang akan kamu lakukan berbeda untuk mengomunikasikan kapasitasmu?"]
        ]
      })
    ],
    summaryPoints: [
      "Prioritaskan berdasarkan dampak, tenggat, dan ketergantungan.",
      "Komunikasikan urutan dan perkiraan waktu kepada pihak yang berkepentingan.",
      "Sampaikan kapasitas dengan jujur dan usulkan solusi saat kelebihan beban."
    ],
    application: {
      challenge:
        "Besok pagi, tulis semua tugasmu lalu beri label dampak tinggi-sedang-rendah dan tenggat. Urutkan berdasarkan label tersebut.",
      reflection:
        "Apakah urutan barumu berbeda dari kebiasaanmu? Apa yang akan kamu lakukan dengan perbedaan itu?"
    }
  },

  {
    title: "Masalah mendadak dan pengambilan keputusan",
    summary:
      "Saat masalah datang tiba-tiba, pewawancara ingin melihat apakah kamu tetap tenang dan mengambil keputusan yang masuk akal. Pelajari langkah menangani masalah mendadak.",
    estimatedMinutes: 13,
    objectives: [
      "Menunjukkan langkah awal saat menghadapi masalah mendadak.",
      "Mengambil keputusan dengan informasi yang terbatas secara bertanggung jawab.",
      "Menutup cerita dengan evaluasi dan pencegahan."
    ],
    materi: [
      p(
        "Pertanyaan tentang masalah mendadak menilai ketenangan dan cara mengambil keputusan saat informasi belum lengkap. Pewawancara tidak mengharapkan kamu tahu jawaban sempurna, tetapi ingin melihat urutan langkahmu."
      ),
      h("Langkah menghadapi masalah mendadak"),
      ol(
        "Jeda sejenak dan nilai risikonya: apa yang paling mendesak dan siapa yang terancam?",
        "Kumpulkan informasi yang paling penting dengan cepat, tanpa menunggu semua data lengkap.",
        "Ambil tindakan sementara untuk mengurangi dampak, lalu konfirmasi kepada pihak berwenang.",
        "Setelah tenang, cari akar masalah dan tetapkan pencegahan."
      ),
      note(
        "Keputusan sementara boleh berubah",
        "Saat informasi terbatas, kamu boleh mengambil keputusan sementara sambil mengatakan bahwa keputusan itu akan ditinjau setelah data lengkap. Yang penting risikonya terkendali dan dikomunikasikan.",
        "tip"
      ),
      p(
        "Sebutkan siapa yang perlu dikabari. Dalam masalah mendadak, komunikasi sering sama pentingnya dengan tindakan teknis. Atasan, rekan terdampak, atau pelanggan perlu tahu apa yang terjadi dan apa rencanamu."
      ),
      p(
        "Untuk masalah yang di luar kewenanganmu, jangan mencoba menyelesaikan sendiri tanpa melibatkan orang yang berwenang. Contohnya, jika ada indikasi masalah keamanan data, laporkan segera sesuai prosedur."
      ),
      p(
        "Tutup cerita dengan evaluasi singkat: apa yang berhasil, apa yang bisa lebih baik, dan apa yang kamu ubah agar masalah tidak terulang."
      )
    ],
    concepts: [
      {
        title: "Nilai risiko lebih dulu",
        body: "Tentukan apa yang paling mendesak dan siapa yang terancam sebelum bertindak."
      },
      {
        title: "Tindakan sementara dan komunikasi",
        body: "Kurangi dampak dengan tindakan yang bisa ditinjau ulang, sambil mengabari pihak berwenang."
      },
      {
        title: "Akar masalah dan pencegahan",
        body: "Setelah situasi tenang, cari penyebab dan tetapkan langkah agar tidak terulang."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Apa yang akan Anda lakukan jika situs acara tiba-tiba tidak bisa diakses saat pendaftaran dibuka?'",
        answer:
          "Saya akan panik sebentar lalu mencari siapa yang bisa memperbaiki. Kalau tidak ada, saya akan menunggu sampai bisa diakses kembali.",
        verdict: "lemah",
        analysis:
          "Tidak menunjukkan tindakan untuk mengurangi dampak atau komunikasi kepada pendaftar. Menunggu pasif bukan strategi."
      },
      {
        situation: "Pertanyaan: 'Apa yang akan Anda lakukan jika situs acara tiba-tiba tidak bisa diakses saat pendaftaran dibuka?'",
        answer:
          "Saya akan cek apakah masalahnya di sisi kami atau penyedia layanan, lalu melapor ke pengelola teknis sambil menyiapkan jalur pendaftaran alternatif lewat formulir. Saya juga akan mengumumkan keadaan dan perkiraan waktu di kanal komunikasi agar pendaftar tidak bingung. Setelah pulih, saya akan mencatat kejadiannya untuk evaluasi agar pendaftaran berikutnya punya jalur cadangan.",
        verdict: "kuat",
        analysis:
          "Langkah jelas: diagnosis awal, tindakan sementara, komunikasi, lalu evaluasi dan pencegahan. Menunjukkan ketenangan dan tanggung jawab."
      }
    ],
    commonMistakes: [
      {
        mistake: "Panish dan menunggu arahan tanpa tindakan.",
        impact: "Dampak masalah membesar selama waktu terbuang.",
        fix: "Ambil tindakan awal untuk mengurangi dampak sambil melapor."
      },
      {
        mistake: "Menyelesaikan sendiri masalah di luar kewenangan.",
        impact: "Bisa memperburuk keadaan atau melanggar prosedur.",
        fix: "Libatkan pihak berwenang sesuai prosedur, sambil tetap berkontribusi pada penanganan."
      },
      {
        mistake: "Lupa mengabari pihak terdampak.",
        impact: "Kebingungan dan keluhan bertambah karena orang tidak tahu apa yang terjadi.",
        fix: "Sertakan komunikasi singkat tentang keadaan dan perkiraan waktu."
      }
    ],
    activities: [
      chooseBest({
        key: "w06-l03-a1",
        instruction: "Pilih langkah pertama yang paling tepat saat masalah mendadak terjadi.",
        question:
          "Lima belas menit sebelum presentasi, file presentasi tiba-tiba tidak bisa dibuka. Apa yang pertama Anda lakukan?",
        options: [
          ["a", "Mencari tahu kenapa file rusak dan mencoba memperbaikinya sendiri.", "Memperbaiki file penting, tetapi bukan langkah pertama; waktu sangat terbatas dan audiens menunggu."],
          ["b", "Mengabari penyelenggara atau audiens tentang kendala dan menyiapkan alternatif, misalnya versi daring di surel atau salinan cadangan.", "Tepat: mengurangi dampak dan mengelola harapan audiens terlebih dahulu."],
          ["c", "Tetap mencoba membuka file berulang kali sambil berharap berhasil.", "Menyia-nyiakan waktu tanpa mengurangi dampak."],
          ["d", "Membatalkan presentasi tanpa memberi tahu siapa pun.", "Tidak profesional dan merusak kepercayaan."]
        ],
        correct: "b"
      }),
      whatWouldYouSay({
        key: "w06-l03-a2",
        instruction: "Pilih respons paling tepat saat kamu menyadari kesalahan kecil namun berdampak.",
        scenario:
          "Kamu menyadari data yang kamu kirim ke klien kemarin memiliki satu angka yang salah. Klien belum membalas dan belum tentu sudah membacanya.",
        options: [
          ["a", "Segera mengirim versi perbaikan disertai penjelasan singkat tentang angka yang berubah dan permintaan maaf.", "Paling tepat: transparan, cepat, dan memberi informasi yang dibutuhkan klien.", 100, "Klien menghargai kejujuran dan bisa memperbaiki keputusan sebelum terlambat.", "Perbaiki dengan komunikasi yang jelas sebelum klien bertindak atas data salah."],
          ["b", "Menunggu klien bertanya dulu baru memperbaiki.", "Menunda berarti klien bisa mengambil keputusan berdasarkan data yang salah.", 20, "Risiko kerugian klien makin besar dan kepercayaan turun.", "Jangan tunggu ditanya untuk kesalahan yang kamu ketahui."],
          ["c", "Mengirim versi perbaikan tanpa penjelasan agar tidak terlihat salah.", "Menyembunyikan perubahan menimbulkan kebingungan dan mengurangi kepercayaan.", 30, "Klien bingung dan curiga.", "Jelaskan dengan jujur dan ringkas."],
          ["d", "Membiarkan karena mungkin tidak ada yang menyadari.", "Tidak bertanggung jawab dan berisiko besar.", 0, "Jika ketahuan, kredibilitasmu rusak.", "Selalu perbaiki kesalahan yang kamu ketahui."]
        ],
        explanation:
          "Dalam masalah yang kamu ketahui, transparansi dan kecepatan adalah kuncinya. Klien lebih menghargai koreksi jujur daripada pembiaran."
      }),
      independentPractice({
        key: "w06-l03-a3",
        instruction: "Tulis rencana penanganan untuk satu masalah mendadak yang mungkin terjadi di posisi incaranmu.",
        scenario:
          "Pikirkan satu masalah yang sering terjadi di pekerjaan yang kamu lamar, misalnya sistem error, pelanggan komplain, atau bahan yang terlambat datang.",
        guide: [
          "Nilai risiko: apa yang paling mendesak dan siapa yang terdampak.",
          "Informasi: data apa yang paling perlu kamu ketahui lebih dulu.",
          "Tindakan sementara: apa yang bisa dilakukan sekarang untuk mengurangi dampak.",
          "Komunikasi: siapa yang perlu dikabari dan apa isinya.",
          "Pencegahan: apa yang bisa diubah setelah masalah selesai."
        ],
        rubric: [
          ["Langkah awal masuk akal", "Ada penilaian risiko sebelum bertindak."],
          ["Tindakan sementara konkret", "Ada langkah untuk mengurangi dampak."],
          ["Komunikasi jelas", "Ada pihak yang dikabari dan isi pesannya wajar."],
          ["Ada pencegahan", "Ada usulan perbaikan setelah kejadian."]
        ],
        modelAnswer:
          "Jika sistem pendaftaran peserta tidak bisa diakses saat dibuka, saya akan pertama memastikan apakah masalahnya di sisi kami atau penyedia layanan, lalu melapor ke pengelola teknis sambil menyiapkan formulir alternatif. Saya juga akan mengumumkan keadaan dan perkiraan waktu di kanal komunikasi agar peserta tidak bingung. Setelah pulih, saya akan mencatat penyebabnya dan menyiapkan jalur cadangan untuk pendaftaran berikutnya.",
        minChars: 160
      })
    ],
    summaryPoints: [
      "Saat masalah mendadak, nilai risiko lebih dulu lalu ambil tindakan sementara.",
      "Komunikasikan keadaan dan rencana kepada pihak terdampak dan berwenang.",
      "Setelah tenang, cari akar masalah dan tetapkan pencegahan."
    ],
    application: {
      challenge:
        "Siapkan daftar periksa tiga langkah untuk satu masalah mendadak yang paling mungkin terjadi di pekerjaanmu.",
      reflection:
        "Apakah kamu cenderung menunda atau panik saat masalah muncul? Langkah mana yang paling perlu kamu latih?"
    }
  },

  {
    title: "Menjelaskan alasan di balik keputusan",
    summary:
      "Pewawancara menilai kemampuanmu menjelaskan pertimbangan. Pelajari cara menyampaikan alasan keputusan secara terbuka, termasuk trade-off dan hal yang belum diketahui.",
    estimatedMinutes: 12,
    objectives: [
      "Menjelaskan keputusan dalam format masalah, opsi, alasan, dan hasil yang diharapkan.",
      "Mengakui trade-off dan ketidakpastian tanpa terdengar ragu.",
      "Menyesuaikan penjelasan alasan dengan lawan bicara yang berbeda."
    ],
    materi: [
      p(
        "Kerja profesional hampir selalu melibatkan keputusan di bawah ketidakpastian. Pewawancara ingin tahu apakah kamu bisa mengambil keputusan dan mempertanggungjawabkannya dengan alasan yang masuk akal."
      ),
      h("Format menjelaskan keputusan"),
      ol(
        "Masalah: situasi atau pertanyaan yang perlu diputuskan.",
        "Opsi: pilihan yang kamu pertimbangkan, minimal dua.",
        "Alasan: kriteria yang kamu pakai untuk memilih.",
        "Hasil yang diharapkan dan risikonya: apa yang bisa terjadi jika pilihanmu salah."
      ),
      note(
        "Mengakui ketidakpastian bukan kelemahan",
        "Kalimat 'saya memilih ini karena datanya belum lengkap, dengan risiko ...' menunjukkan bahwa kamu berpikir tentang risiko, bukan tanpa dasar.",
        "tip"
      ),
      p(
        "Ketika menjelaskan keputusan kepada orang yang tidak terlibat teknis, kurangi istilah teknis dan fokuskan pada dampak. Ketika berbicara dengan orang teknis, kamu bisa menyebut detail pertimbangannya."
      ),
      p(
        "Hindari membingkai keputusan sebagai kebetulan atau hanya mengikuti perintah tanpa pemahaman. Walaupun keputusan akhirnya diputuskan atasan, ceritakan pertimbangan yang kamu sampaikan saat membantunya memutuskan."
      ),
      p(
        "Jika keputusanmu ternyata keliru, akui dengan tenang dan jelaskan apa yang kamu pelajari. Kemampuan mengevaluasi keputusan sendiri adalah tanda kematangan."
      )
    ],
    concepts: [
      {
        title: "Masalah, opsi, alasan, risiko",
        body: "Jelaskan keputusan sebagai proses memilih, bukan sekadar hasil akhir."
      },
      {
        title: "Trade-off",
        body: "Setiap pilihan punya biaya; menyebut trade-off menunjukkan pertimbangan matang."
      },
      {
        title: "Sesuaikan audiens",
        body: "Fokuskan penjelasan pada dampak untuk audiens non-teknis, dan detail untuk audiens teknis."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Ceritakan keputusan yang pernah Anda ambil dengan data terbatas.'",
        answer:
          "Saya memilih pemasok A karena bos saya menyuruhnya. Saya tidak tahu pasti alasannya, jadi saya ikuti saja.",
        verdict: "lemah",
        analysis:
          "Tidak menunjukkan pertimbangan pribadi atau pemahaman tentang keputusan. Pewawancara tidak mendapat gambaran cara berpikirmu."
      },
      {
        situation: "Pertanyaan: 'Ceritakan keputusan yang pernah Anda ambil dengan data terbatas.'",
        answer:
          "Saya harus memilih satu dari dua pemasok untuk pengiriman acara, tetapi data kualitas keduanya belum lengkap. Saya memilih pemasok yang lebih dekat karena waktu pengiriman lebih bisa diandalkan dan kerugian jika salah bisa ditekan dengan pengiriman bertahap. Saya juga menyiapkan pemasok cadangan. Pengiriman pertama datang tepat waktu, dan sisa barang tiba lebih awal dari perkiraan.",
        verdict: "kuat",
        analysis:
          "Menunjukkan masalah, opsi, kriteria (keandalan waktu), pengelolaan risiko (pengiriman bertahap dan cadangan), serta hasil. Lengkap dan meyakinkan."
      }
    ],
    commonMistakes: [
      {
        mistake: "Hanya menyebut hasil keputusan tanpa pertimbangan.",
        impact: "Pewawancara tidak bisa menilai cara berpikirmu.",
        fix: "Gunakan format masalah, opsi, alasan, dan risiko."
      },
      {
        mistake: "Menyembunyikan trade-off.",
        impact: "Keputusan terlihat tidak realistis dan kurang dipertimbangkan.",
        fix: "Sebutkan apa yang kamu korbankan dengan memilih opsi tersebut."
      },
      {
        mistake: "Terlalu teknis di hadapan audiens non-teknis.",
        impact: "Penjelasan tidak dipahami dan keputusan tampak tidak meyakinkan.",
        fix: "Fokuskan pada dampak dan alasan praktis."
      }
    ],
    activities: [
      compareAnswers({
        key: "w06-l04-a1",
        instruction: "Bandingkan dua penjelasan keputusan, lalu pilih yang lebih kuat.",
        question: "Ceritakan keputusan yang pernah Anda ambil saat informasinya belum lengkap.",
        criteria: [
          "Menyebut opsi yang dipertimbangkan",
          "Menjelaskan kriteria pemilihan",
          "Menyebut risiko atau trade-off"
        ],
        answers: [
          ["a", "Saya memilih vendor B karena harganya paling murah. Setelah itu kami pakai vendor B selamanya.", "Analisis: kurang. Hanya satu kriteria (harga) dan tidak mempertimbangkan risiko atau trade-off."],
          ["b", "Kami memilih vendor B karena harga lebih rendah, tetapi saya mengusulkan kontrak percobaan tiga bulan dan menyiapkan vendor A sebagai cadangan bila kualitas tidak sesuai. Setelah tiga bulan, kualitas B ternyata memenuhi standar sehingga kami lanjutkan.", "Analisis: kuat. Kriteria jelas, trade-off dikelola dengan kontrak percobaan dan cadangan, serta ada hasil dan evaluasi."],
          ["c", "Saya memilih vendor B karena sudah kenal lama dengan pemiliknya.", "Analisis: lemah. Keputusan berdasarkan kedekatan pribadi tanpa kriteria yang bisa dipertanggungjawabkan."]
        ],
        better: "b",
        explanation:
          "Penjelasan terkuat mencantumkan kriteria, mengelola risiko lewat langkah konkret, dan mengevaluasi hasil. Keputusan berbasis kedekatan atau harga saja kurang meyakinkan."
      }),
      scenarioChallenge({
        key: "w06-l04-a2",
        instruction: "Pilih respons paling tepat saat keputusanmu dipertanyakan.",
        scenario:
          "Pewawancara berkata: 'Keputusan Anda memilih pemasok yang lebih mahal terdengar tidak efisien. Mengapa tidak yang termurah?'",
        options: [
          ["a", "Mengakui bahwa memang seharusnya memilih yang termurah agar terlihat efisien.", "Mengubah posisi tanpa pertimbangan menunjukkan kamu mudah terpengaruh dan tidak yakin dengan alasanmu.", 20, "Pewawancara meragukan konsistensi pertimbanganmu.", "Pertahankan alasan yang benar dengan tenang."],
          ["b", "Menjelaskan bahwa harga bukan satu-satunya kriteria: pemasok lebih mahal menawarkan waktu pengiriman lebih bisa diandalkan, sehingga risiko keterlambatan acara lebih kecil, dan selisih biaya masih dalam anggaran.", "Tepat: menjawab keberatan dengan kriteria dan trade-off yang jelas serta tenang.", 100, "Pewawancara menghargai cara berpikirmu yang mempertimbangkan risiko."],
          ["c", "Mengatakan bahwa itu keputusan atasan, bukan dirinya.", "Melepas tanggung jawab membuatmu terlihat tidak memiliki pertimbangan sendiri.", 20, "Pewawancara tidak mendapat gambaran cara kerjamu.", "Jelaskan pertimbangan yang kamu sumbangkan pada keputusan itu."],
          ["d", "Membela diri dengan nada emosional karena merasa diserang.", "Emosi membuat diskusi tidak produktif dan mengesankan kamu tidak bisa dikritik.", 0, "Kesan profesional menurun.", "Tanggapi keberatan sebagai pertanyaan biasa dengan tenang."]
        ],
        explanation:
          "Saat keputusan dipertanyakan, pertahankan alasan yang benar dengan tenang dan tunjukkan trade-off yang sudah dipertimbangkan. Mengubah posisi tanpa alasan atau menolak tanggung jawab melemahkan kredibilitasmu."
      }),
      reflection({
        key: "w06-l04-a3",
        instruction: "Jawab pertanyaan refleksi berikut.",
        questions: [
          ["q1", "Ingat keputusan kerja terakhir yang kamu ambil. Opsi apa saja yang kamu pertimbangkan, dan apa kriteria pilihanmu?"],
          ["q2", "Pernahkah kamu mengubah keputusan setelah tahu ternyata keliru? Apa yang membuatmu nyaman atau tidak nyaman mengakuinya?"]
        ]
      })
    ],
    summaryPoints: [
      "Jelaskan keputusan dengan format masalah, opsi, alasan, dan risiko.",
      "Sebutkan trade-off dan ketidakpastian secara terbuka.",
      "Sesuaikan kedalaman penjelasan dengan audiens, dan akui kekeliruan dengan tenang."
    ],
    application: {
      challenge:
        "Tulis satu keputusan nyata dalam empat baris: masalah, opsi, alasan, risiko. Lalu latih menjelaskannya dalam 60 detik.",
      reflection:
        "Apakah kamu bisa menjelaskan alasan keputusan dengan tenang saat ditanya balik? Bagian mana yang perlu diperkuat?"
    }
  }
]);
