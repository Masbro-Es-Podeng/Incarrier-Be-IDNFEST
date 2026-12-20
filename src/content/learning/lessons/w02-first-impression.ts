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

export const firstImpressionLessons = worldLessons("first-impression", [
  {
    title: "Enam puluh detik pertama: membuka wawancara",
    summary:
      "Awal wawancara membentuk lensa yang dipakai pewawancara untuk mendengar semua jawaban berikutnya. Pelajari cara membuka dengan tenang, sopan, dan siap.",
    estimatedMinutes: 11,
    objectives: [
      "Menunjukkan urutan pembuka wawancara yang profesional.",
      "Mengelola ketegangan di detik pertama.",
      "Membedakan pembuka yang hangat dan yang berlebihan."
    ],
    materi: [
      p(
        "Pewawancara mulai menilai sejak kamu masuk ruangan atau bergabung ke panggilan. Enam puluh detik pertama tidak menentukan hasil, tetapi membentuk cara mereka mendengarkan sisa wawancara."
      ),
      p(
        "Yang dinilai pada pembuka bukan percakapan cerdas, melainkan tiga hal sederhana: apakah kamu siap, apakah kamu hadir secara sosial, dan apakah kamu menghormati waktu."
      ),
      note(
        "Pembuka yang paling aman",
        "Sapa, sebut nama, pastikan koneksi atau tempat nyaman, lalu beri konfirmasi kesiapan. Urutan sederhana ini membantu semua orang merasa nyaman.",
        "tip"
      ),
      p(
        "Jika kamu gugup, jangan berusaha tampil sempurna. Berhenti satu tarikan napas, duduk tegak atau posisikan diri nyaman di depan kamera, lalu mulai dengan sapaan singkat. Pewawancara lebih menghargai ketenangan daripada kelancaran."
      ),
      ul(
        "Datang atau bergabung lebih awal, matikan notifikasi, dan cek perangkat.",
        "Sapa dengan nama pewawancara bila kamu mengetahuinya.",
        "Tunggu pewawancara menjelaskan alur, lalu ikuti dengan antusias."
      )
    ],
    concepts: [
      {
        title: "Pembuka membentuk lensa",
        body: "Kesan awal tidak menentukan semuanya, tetapi memengaruhi cara pewawancara mendengar jawabanmu berikutnya."
      },
      {
        title: "Sederhana lebih baik",
        body: "Sapaan jelas, nama, dan konfirmasi kesiapan sudah cukup untuk membuka wawancara dengan profesional."
      },
      {
        title: "Hadir secara sosial",
        body: "Kontak mata, senyum wajar, dan mendengarkan penuh saat pewawancara menjelaskan alur menunjukkan kesiapan."
      }
    ],
    examples: [
      {
        situation: "Wawancara dimulai, pewawancara menyapa: 'Halo, terima kasih sudah bergabung. Bisa Anda dengar saya dengan baik?'",
        answer:
          "Halo, terima kasih. Saya bisa mendengar Anda dengan jelas. Saya siap mendengarkan alurnya.",
        verdict: "kuat",
        analysis:
          "Jawaban singkat, sopan, mengonfirmasi kualitas teknis, dan menyerahkan kendali alur kepada pewawancara. Tidak ada basa-basi berlebihan."
      },
      {
        situation: "Pewawancara membuka wawancara lewat panggilan video.",
        answer:
          "Maaf sebelumnya kalau saya gugup ya, ini wawancara pertama saya, jadi mungkin banyak salahnya. Mohon bimbingannya.",
        verdict: "lemah",
        analysis:
          "Merendahkan diri sendiri di awal membuat pewawancara meragukan kesiapanmu. Lebih baik sampaikan rasa gugup secara ringan tanpa mengubahnya menjadi alasan."
      }
    ],
    commonMistakes: [
      {
        mistake: "Meminta maaf langsung tentang kegugupan.",
        impact: "Pewawancara menurunkan harapan sebelum kamu menunjukkan kemampuan.",
        fix: "Fokus pada sapaan dan kesiapan; kegugupan tidak perlu diumumkan."
      },
      {
        mistake: "Terlambat bergabung ke panggilan tanpa kabar.",
        impact: "Kesan pertama langsung rusak dan pewawancara meragukan kedisiplinanmu.",
        fix: "Bergabung 5 sampai 10 menit lebih awal atau kabari segera bila ada kendala."
      },
      {
        mistake: "Menyapa terlalu akrab agar terlihat percaya diri.",
        impact: "Bisa terdengar tidak profesional dan membuat pewawancara tidak nyaman.",
        fix: "Gunakan sapaan sopan sesuai situasi kerja."
      }
    ],
    activities: [
      chooseBest({
        key: "w02-l01-a1",
        instruction: "Pilih pembuka wawancara yang paling tepat.",
        scenario: "Kamu bergabung ke panggilan video dua menit sebelum waktu yang ditentukan. Pewawancara menyapa dan memperkenalkan diri.",
        options: [
          ["a", "Halo kak, maaf ya saya agak gugup. Langsung saja mau ditanya apa?", "Terlalu akrab dan terkesan tidak siap. Mengumumkan kegugupan di awal tidak membantu."],
          ["b", "Halo, terima kasih atas waktunya. Saya siap mengikuti alur yang Anda rencanakan.", "Tepat. Sopan, tenang, dan menyerahkan alur kepada pewawancara tanpa basa-basi berlebihan."],
          ["c", "Selamat siang. Saya sudah membaca profil perusahaan dan siap menjawab semua pertanyaan.", "Agak berlebihan dan terdorong menunjukkan persiapan yang belum tentu relevan di detik pertama."],
          ["d", "Halo. Koneksi saya agak kurang bagus, mohon dimaklumi ya.", "Menyebut kendala tanpa perlu membuat pewawancara khawatir sejak awal; lebih baik hanya bila memang benar-benar mengganggu."]
        ],
        correct: "b"
      }),
      whatWouldYouSay({
        key: "w02-l01-a2",
        instruction: "Pilih respons yang paling tepat saat wawancara dibuka.",
        scenario: "Pewawancara membuka dengan: 'Halo, saya senang akhirnya bisa bertemu. Sebelum mulai, ada yang ingin Anda tanyakan tentang alur wawancara ini?'",
        options: [
          [
            "a",
            "Tidak ada, Pak. Langsung saja, saya siap.",
            "Cukup baik, tetapi jawaban singkat tanpa antusiasme kurang menunjukkan keterlibatan.",
            60,
            "Pewawancara melanjutkan tanpa masalah, namun kesanmu datar.",
            "Menjawab langsung boleh, tetapi tambahkan konfirmasi singkat yang hangat."
          ],
          [
            "b",
            "Tidak ada pertanyaan untuk saat ini. Saya siap mendengarkan alurnya dan menjawab sebaik mungkin.",
            "Menjawab jelas, sopan, dan menunjukkan kesiapan mengikuti arahan pewawancara.",
            100,
            "Pewawancara merasa dihormati dan memulai dengan nyaman.",
            "Kalimat ini menghormati alur sekaligus menunjukkan antusiasme."
          ],
          [
            "c",
            "Sebelum mulai, boleh saya tahu berapa lama wawancara ini dan siapa saja yang menilai?",
            "Tidak salah, tetapi pertanyaan di detik pertama bisa terasa menuntut sebelum kamu menunjukkan nilai.",
            50,
            "Pewawancara menjawab singkat, tetapi fokus awal bergeser ke hal administratif.",
            "Simpan pertanyaan logistik untuk akhir atau tanyakan sebelum wawancara dimulai."
          ],
          [
            "d",
            "Saya ingin tahu apakah saya punya peluang diterima.",
            "Pertanyaan ini menempatkan pewawancara pada posisi yang tidak nyaman di awal wawancara.",
            0,
            "Suasana menjadi canggung dan pewawancara terganggu.",
            "Hindari meminta jaminan hasil; tunjukkan nilai melalui jawabanmu."
          ]
        ],
        explanation:
          "Pembuka yang baik menjawab dengan jelas, hangat, dan menyerahkan arahan alur kepada pewawancara. Pertanyaan logistik atau tentang peluang sebaiknya tidak dibuka di detik pertama."
      }),
      reflection({
        key: "w02-l01-a3",
        instruction: "Jawab pertanyaan refleksi berikut.",
        questions: [
          ["q1", "Apa yang biasanya kamu lakukan di menit pertama wawancara? Apakah itu membantu atau justru menambah gugup?"],
          ["q2", "Tulis satu kalimat pembuka yang akan kamu gunakan di wawancara berikutnya."]
        ]
      })
    ],
    summaryPoints: [
      "Pembuka membentuk cara pewawancara mendengar jawabanmu berikutnya.",
      "Sapa, sebut nama, konfirmasi kesiapan, lalu ikuti alur pewawancara.",
      "Jangan mengumumkan kegugupan atau merendahkan diri di awal."
    ],
    application: {
      challenge:
        "Latih kalimat pembuka di depan cermin atau kamera tiga kali sampai terdengar alami.",
      reflection:
        "Setelah wawancara berikutnya, tanyakan pada diri sendiri: apakah pembukaku terasa tenang dan sopan?"
    }
  },

  {
    title: "Perkenalan diri yang relevan, bukan biografi",
    summary:
      "Tell me about yourself bukan permintaan riwayat hidup. Pelajari kerangka tiga blok untuk merangkum diri secara relevan dengan posisi.",
    estimatedMinutes: 12,
    objectives: [
      "Menyusun perkenalan diri dengan kerangka sekarang, bukti, tujuan.",
      "Memilih informasi yang relevan untuk posisi yang dilamar.",
      "Memangkas bagian biografi yang tidak perlu."
    ],
    materi: [
      p(
        "Pertanyaan 'ceritakan tentang diri Anda' hampir selalu muncul, sering di awal wawancara. Walaupun terasa terbuka, pertanyaan ini sebenarnya sempit: pewawancara ingin tahu apakah ringkasan dirimu relevan dengan posisi ini."
      ),
      p(
        "Karena itu, perkenalan yang baik bukan biografi dari sekolah dasar. Gunakan tiga blok: siapa kamu sekarang secara profesional, bukti apa yang mendukungnya, dan apa yang kamu cari ke depan."
      ),
      ul(
        "Blok 1, sekarang: peran atau latar belakangmu saat ini dalam satu kalimat.",
        "Blok 2, bukti: satu atau dua pencapaian atau pengalaman yang relevan dengan posisi.",
        "Blok 3, tujuan: mengapa kamu tertarik pada posisi ini dan ingin melangkah ke mana."
      ),
      note(
        "Rumus praktis",
        "Sekarang tambah bukti tambah tujuan. Jika tiga blok ini sudah ada, kamu tidak perlu menceritakan hal yang tidak berhubungan dengan posisi.",
        "tip"
      ),
      p(
        "Perkenalan ideal berdurasi 60 sampai 90 detik. Lebih pendek terasa terlalu singkat untuk meyakinkan; lebih panjang membuat pewawancara kehilangan fokus dan memotongmu dengan pertanyaan lanjutan."
      ),
      p(
        "Jika kamu fresh graduate, bukti tidak harus berupa pengalaman kerja penuh waktu. Organisasi, proyek kuliah, magang, atau pekerjaan lepas bisa menjadi bukti selama relevan dan diceritakan spesifik."
      ),
      p(
        "Jangan lupa menyesuaikan penekanan dengan posisi. Calon akuntan menyebut ketelitian dan laporan keuangan, calon pemasar menyebut pemahaman audiens dan hasil kampanye, calon desainer menyebut proses desain dan dampaknya."
      )
    ],
    concepts: [
      {
        title: "Kerangka tiga blok",
        body: "Sekarang (siapa kamu secara profesional), bukti (apa yang sudah kamu tunjukkan), tujuan (mengapa posisi ini)."
      },
      {
        title: "Relevansi mengalahkan kelengkapan",
        body: "Perkenalan bukan riwayat hidup. Pilih pengalaman yang dekat dengan pekerjaan yang dilamar."
      },
      {
        title: "60 sampai 90 detik",
        body: "Cukup untuk membangun bukti tanpa membuat pewawancara kehilangan fokus."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Ceritakan tentang diri Anda.'",
        answer:
          "Saya lulusan baru manajemen yang sudah dua kali magang di bagian operasional. Saat magang terakhir, saya membantu menyusun ulang alur persediaan sehingga waktu pengecekan mingguan berkurang sekitar satu jam per minggu. Saya ingin melanjutkan karier di operasional, khususnya di bidang yang menuntut ketelitian dan koordinasi dengan pemasok seperti posisi ini.",
        verdict: "kuat",
        analysis:
          "Tiga blok jelas: sekarang (lulusan baru dengan magang operasional), bukti (perbaikan alur persediaan), tujuan (posisi operasional yang dilamar). Durasi wajar dan relevan."
      },
      {
        situation: "Pertanyaan: 'Ceritakan tentang diri Anda.'",
        answer:
          "Saya lahir dan besar di Bandung, sekolah di SMA negeri, lalu kuliah selama empat tahun. Selama kuliah saya ikut berbagai kepanitiaan, dari olahraga sampai seni. Hobi saya membaca dan berolahraga.",
        verdict: "lemah",
        analysis:
          "Semua kalimat adalah biografi tanpa bukti kompetensi dan tanpa kaitan dengan posisi. Pewawancara tidak mendapat alasan untuk memilihmu."
      }
    ],
    commonMistakes: [
      {
        mistake: "Menceritakan biografi dari kecil.",
        impact: "Informasi tidak relevan memakan waktu dan mengalihkan fokus dari bukti profesional.",
        fix: "Mulai dari status profesional sekarang atau hal terakhir yang menunjang posisi."
      },
      {
        mistake: "Menyebut banyak pengalaman tanpa hasil.",
        impact: "Pewawancara mendengar daftar, bukan pencapaian, sehingga sulit menilai kemampuanmu.",
        fix: "Satu pengalaman dengan bukti lebih kuat daripada lima pengalaman tanpa hasil."
      },
      {
        mistake: "Tidak menyesuaikan dengan lowongan.",
        impact: "Jawaban terasa copy-paste dan tidak menunjukkan kamu membaca deskripsi pekerjaan.",
        fix: "Sisipkan nama posisi atau tanggung jawab spesifik yang berkaitan dengan pengalamanmu."
      }
    ],
    activities: [
      buildAnswer({
        key: "w02-l02-a1",
        instruction: "Susun kerangka perkenalan diri untuk kandidat yang melamar posisi junior HR administrasi. Urutkan dari pembuka sampai penutup.",
        scenario:
          "Kandidat sedang bersiap menghadapi pertanyaan 'ceritakan tentang diri Anda' di perusahaan manufaktur. Ia lulusan baru psikologi dengan pengalaman magang di bidang administrasi dan rekrutmen.",
        parts: [
          ["a", "Saya ingin berkembang di bidang administrasi yang berhubungan langsung dengan orang, seperti posisi HR administrasi ini."],
          ["b", "Saya lulusan baru psikologi yang dua kali magang di bidang administrasi dan rekrutmen."],
          ["c", "Selama magang, saya mengelola jadwal wawancara untuk sekitar 15 kandidat per minggu dan merapikan data peserta agar tidak ada jadwal bentrok."]
        ],
        order: ["b", "c", "a"],
        explanation:
          "Urutan yang benar mengikuti tiga blok: sekarang, bukti, tujuan. Jika tujuan disebut lebih dulu, bukti terasa menggantung dan pewawancara harus menunggu terlalu lama untuk inti yang meyakinkan."
      }),
      spotMistake({
        key: "w02-l02-a2",
        instruction: "Tandai semua masalah pada perkenalan diri berikut.",
        question: "Ceritakan tentang diri Anda.",
        scenario:
          "Kandidat berkata: 'Nama saya Dimas, saya orangnya santai dan mudah bergaul. Waktu SMA saya juara lomba cerdas cermat, lalu kuliah di teknik sipil karena ikut teman. Saya belum tahu mau kerja apa, jadi saya coba saja melamar di sini.'",
        options: [
          ["a", "Tidak menyebut pengalaman atau bukti yang relevan dengan posisi.", "Benar. Tidak ada pencapaian profesional atau magang yang mendukung."],
          ["b", "Menyebut ketidakyakinan tentang arah karier.", "Benar. 'Belum tahu mau kerja apa' melemahkan motivasi dan keseriusan."],
          ["c", "Menceritakan hobi berolahraga.", "Salah. Jawaban tersebut sama sekali tidak menyebut hobi."],
          ["d", "Alasan memilih kuliah terdengar pasif.", "Benar. 'Karena ikut teman' membuat pilihan terlihat tidak disengaja."]
        ],
        correct: ["a", "b", "d"]
      }),
      independentPractice({
        key: "w02-l02-a3",
        instruction: "Tulis perkenalan diri 60 sampai 90 detik untuk posisi incaranmu dengan kerangka tiga blok.",
        scenario: "Gunakan pengalaman nyata yang kamu miliki, walaupun belum banyak. Jangan mengarang pencapaian.",
        guide: [
          "Blok 1: satu kalimat tentang status profesionalmu saat ini.",
          "Blok 2: satu pengalaman dengan bukti hasil yang relevan dengan posisi.",
          "Blok 3: satu kalimat tentang mengapa posisi ini dan arah yang kamu tuju.",
          "Baca ulang dan hapus informasi yang tidak mendukung tiga blok tersebut.",
          "Perkiraan durasi: satu kalimat sekitar tiga sampai empat detik ketika diucapkan wajar."
        ],
        rubric: [
          ["Tiga blok jelas", "Pembaca dapat memisahkan bagian sekarang, bukti, dan tujuan."],
          ["Bukti spesifik dan jujur", "Ada situasi dan hasil yang bisa dipertanggungjawabkan."],
          ["Relevan dengan posisi", "Ada kaitan eksplisit dengan pekerjaan yang dilamar."],
          ["Durasi wajar", "Sekitar 60 sampai 90 detik bila diucapkan."]
        ],
        modelAnswer:
          "Saya lulusan baru administrasi bisnis yang selama kuliah aktif mengelola acara organisasi. Saat menjadi koordinator acara, saya memimpin lima orang dan menyusun anggaran yang akhirnya hemat sepuluh persen dari rencana awal. Saya tertarik pada posisi operasional di perusahaan ini karena saya menikmati pekerjaan yang menuntut koordinasi detail dan ingin berkembang di bidang pengelolaan proses.",
        minChars: 140
      })
    ],
    summaryPoints: [
      "Gunakan kerangka tiga blok: sekarang, bukti, tujuan.",
      "Pilih pengalaman yang paling relevan dengan posisi, bukan yang paling lengkap.",
      "Jaga durasi 60 sampai 90 detik dan sesuaikan penekanan dengan lowongan."
    ],
    application: {
      challenge:
        "Rekam perkenalan dirimu dengan ponsel, lalu dengarkan ulang. Tandai kalimat yang tidak mendukung tiga blok dan hapus.",
      reflection:
        "Setelah latihan, apakah bukti yang kamu sebut sudah cukup meyakinkan untuk posisi tersebut? Bukti apa yang masih perlu kamu tambahkan?"
    }
  },

  {
    title: "Identitas profesional: peran, kekuatan, dan nilai",
    summary:
      "Orang perlu tahu siapa dirimu sebagai profesional dalam satu kalimat. Pelajari cara menyusun identitas profesional yang jujur dan mudah diingat.",
    estimatedMinutes: 12,
    objectives: [
      "Merumuskan identitas profesional dalam satu kalimat.",
      "Menyelaraskan kekuatan dan nilai dengan kebutuhan posisi.",
      "Membedakan identitas yang khas dan yang klise."
    ],
    materi: [
      p(
        "Identitas profesional adalah ringkasan cara kamu melihat kontribusimu: apa yang kamu kerjakan dengan baik dan dalam kondisi seperti apa. Identitas ini muncul di banyak jawaban, dari perkenalan hingga pertanyaan tentang kekuatan."
      ),
      p(
        "Banyak kandidat memakai kata sifat yang hampir semua orang bisa klaim, seperti 'pekerja keras', 'cepat belajar', dan 'mampu bekerja dalam tim'. Kata-kata itu tidak salah, tetapi tidak mudah diingat dan tidak membedakan."
      ),
      h("Menyusun identitas yang khas"),
      ul(
        "Pilih dua atau tiga kekuatan yang benar-benar kamu miliki dan sering kamu pakai.",
        "Hubungkan tiap kekuatan dengan bukti dan konteks penggunaannya.",
        "Tambahkan nilai, yaitu hal yang membuatmu peduli pada hasil kerja.",
        "Cek relevansinya dengan posisi yang dilamar."
      ),
      p(
        "Contoh identitas yang lebih khas: 'Saya orang yang terbiasa merapikan proses yang berantakan, terutama dalam pencatatan data, dan cukup sabar menjelaskan perubahan kepada orang lain.' Ini lebih mudah diingat daripada 'saya teliti dan komunikatif'."
      ),
      note(
        "Nilai bukan slogan",
        "Hindari kalimat seperti 'saya ingin membuat dunia lebih baik'. Nilai yang meyakinkan tampak dalam keputusan kecil, misalnya 'saya tidak nyaman mengirim data yang belum saya periksa dua kali'.",
        "tip"
      ),
      p(
        "Identitas profesional tidak perlu terdengar hebat. Yang penting jujur dan konsisten dengan ceritamu di bagian lain wawancara. Jika kamu mengaku unggul dalam negosiasi tetapi semua ceritamu tentang kepatuhan pada prosedur, pewawancara akan melihat ketidakkonsistenan."
      )
    ],
    concepts: [
      {
        title: "Identitas adalah pola",
        body: "Kekuatan yang berulang dalam banyak pengalaman, bukan satu pencapaian tunggal."
      },
      {
        title: "Kekuatan, bukti, konteks",
        body: "Setiap kekuatan perlu bukti dan kondisi kapan ia paling berguna."
      },
      {
        title: "Konsistensi",
        body: "Identitas harus sejalan dengan cerita dan jawabanmu yang lain."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Apa yang membuat Anda berbeda dari kandidat lain?'",
        answer:
          "Saya pribadi yang tekun dan cepat belajar banyak hal, sehingga saya yakin bisa menyesuaikan diri dengan pekerjaan apa pun.",
        verdict: "lemah",
        analysis:
          "Klaim umum yang bisa diucapkan siapa saja. Tidak ada bukti, tidak ada konteks, dan 'pekerjaan apa pun' justru melemahkan relevansi."
      },
      {
        situation: "Pertanyaan: 'Apa yang membuat Anda berbeda dari kandidat lain?'",
        answer:
          "Saya terbiasa menangani data yang berantakan. Di dua tempat magang, pekerjaan pertama saya selalu merapikan pencatatan yang tidak konsisten. Saya menikmatinya karena setelah rapi, orang lain lebih mudah bekerja.",
        verdict: "kuat",
        analysis:
          "Ada pola yang berulang (merapikan data), bukti lintas pengalaman, dan nilai yang menjelaskan mengapa ia melakukannya. Mudah diingat dan bisa diverifikasi."
      }
    ],
    commonMistakes: [
      {
        mistake: "Memakai kata sifat yang terlalu umum.",
        impact: "Identitas tidak membedakanmu dan mudah dilupakan.",
        fix: "Ganti kata sifat dengan pola perilaku yang spesifik dan sertakan bukti."
      },
      {
        mistake: "Mengklaim kekuatan yang tidak ditopang cerita.",
        impact: "Pewawancara menemukan ketidakkonsistenan dan meragukan kejujuranmu.",
        fix: "Pilih kekuatan yang benar-benar muncul di cerita pengalamanmu."
      },
      {
        mistake: "Menyebut terlalu banyak kekuatan sekaligus.",
        impact: "Tidak ada yang menonjol dan pesan menjadi kabur.",
        fix: "Pilih dua atau tiga kekuatan utama yang paling relevan dengan posisi."
      }
    ],
    activities: [
      compareAnswers({
        key: "w02-l03-a1",
        instruction: "Bandingkan dua jawaban atas pertanyaan tentang kekuatan, lalu pilih yang lebih meyakinkan.",
        question: "Apa kekuatan terbesar Anda?",
        criteria: [
          "Kekuatan bersifat spesifik, bukan kata sifat umum",
          "Didukung bukti atau contoh nyata",
          "Relevan dengan pekerjaan yang dilamar"
        ],
        answers: [
          [
            "a",
            "Saya orang yang sangat pekerja keras, disiplin, dan bertanggung jawab. Saya juga cepat beradaptasi dengan lingkungan baru.",
            "Analisis: lemah. Empat kata sifat umum tanpa satu pun bukti. Sulit dibedakan dari kandidat lain."
          ],
          [
            "b",
            "Saya cukup kuat dalam menjelaskan informasi secara sederhana. Di organisasi, saya sering diminta menyampaikan perubahan prosedur karena rekan lebih mudah memahami jika dijelaskan dengan contoh sehari-hari.",
            "Analisis: kuat. Kekuatan spesifik, ada bukti perilaku, dan relevan untuk pekerjaan yang menuntut komunikasi."
          ],
          [
            "c",
            "Saya paling hebat dalam memimpin dan mengambil keputusan sulit. Di setiap tim saya selalu menjadi pemimpin.",
            "Analisis: lemah dan tidak realistis. Klaim berlebihan tanpa bukti, serta bisa terkesan arogan."
          ]
        ],
        better: "b",
        explanation:
          "Kekuatan yang meyakinkan bersifat spesifik, didukung perilaku nyata, dan relevan dengan posisi. Kata sifat umum tanpa bukti tidak memberi pewawancara alasan untuk percaya."
      }),
      chooseBest({
        key: "w02-l03-a2",
        instruction: "Pilih identitas profesional yang paling khas dan kredibel untuk kandidat yang melamar posisi analis data junior.",
        options: [
          ["a", "Saya orang yang pintar dan cepat memahami hal baru.", "Terlalu umum dan tanpa bukti, tidak menunjukkan kesesuaian dengan posisi analis data."],
          ["b", "Saya suka mengubah data yang berantakan menjadi ringkasan yang mudah dipakai orang lain untuk mengambil keputusan.", "Khas, spesifik pada pekerjaan analis, dan menunjukkan nilai yang jelas."],
          ["c", "Saya berambisi menjadi manajer dalam waktu singkat.", "Lebih menunjukkan ambisi pribadi daripada kontribusi untuk posisi yang dilamar."],
          ["d", "Saya bisa bekerja sama dengan siapa saja.", "Terlalu umum dan tidak berhubungan langsung dengan pekerjaan analis data."]
        ],
        correct: "b"
      }),
      scenarioChallenge({
        key: "w02-l03-a3",
        instruction: "Pilih respons yang paling tepat saat identitas profesionalmu dipertanyakan.",
        scenario:
          "Pewawancara berkata: 'Anda menyebut kuat dalam komunikasi, tetapi tadi cerita Anda lebih banyak tentang pekerjaan teknis. Bisakah Anda jelaskan?'",
        options: [
          [
            "a",
            "Mengulang klaim bahwa kamu memang komunikatif dan berusaha meyakinkan.",
            "Mengulang klaim tidak menjawab keberatan. Pewawancara mencari bukti, bukan keyakinan.",
            20,
            "Pewawancara mencatat ketidakkonsistenan dan meragukan klaimmu.",
            "Akui jika klaim kurang ditopang lalu berikan bukti konkret."
          ],
          [
            "b",
            "Mengakui bahwa contoh tadi lebih menonjolkan sisi teknis, lalu menambahkan satu contoh singkat saat kamu menjelaskan temuan teknis kepada orang non-teknis hingga mereka memahaminya.",
            "Jujur, tenang, dan langsung memberi bukti baru yang mendukung klaim.",
            100,
            "Pewawancara menerima klarifikasi dan menganggapmu reflektif.",
            "Mengakui celah lalu memberi bukti adalah tanda kedewasaan."
          ],
          [
            "c",
            "Menyalahkan pewawancara karena tidak mendengarkan dengan baik.",
            "Defensif dan menyerang pewawancara akan langsung menurunkan penilaian.",
            0,
            "Wawancara menjadi tegang dan peluangmu menurun tajam.",
            "Jangan pernah menyerang pewawancara; klarifikasi dengan bukti."
          ],
          [
            "d",
            "Mengganti topik ke kekuatan lain agar tidak membahas keberatan tersebut.",
            "Mengalihkan topik terlihat menghindar dan membuat pewawancara makin ragu.",
            10,
            "Pewawancara menekan lebih jauh atau kehilangan kepercayaan.",
            "Hadapi keberatan dengan jujur dan bukti."
          ]
        ],
        explanation:
          "Saat klaimmu dipertanyakan, jangan mengulang atau menyerang. Akui celah, lalu beri bukti baru yang konkret. Ini menunjukkan refleksi diri dan konsistensi."
      })
    ],
    summaryPoints: [
      "Identitas profesional adalah pola kekuatan yang berulang, bukan satu pencapaian.",
      "Ganti kata sifat umum dengan perilaku spesifik, bukti, dan nilai.",
      "Jaga agar identitas tetap konsisten dengan cerita dan jawaban lainnya."
    ],
    application: {
      challenge:
        "Tulis satu kalimat identitas profesionalmu, lalu uji dengan tiga cerita pengalamanmu. Apakah ketiganya mendukung kalimat itu?",
      reflection:
        "Jika pewawancara meminta bukti untuk identitasmu, cerita mana yang akan kamu pakai lebih dulu?"
    }
  },

  {
    title: "Komunikasi awal: sapaan, nada, dan bahasa tubuh",
    summary:
      "Pesan yang sama bisa terdengar berbeda tergantung nada, tempo, dan bahasa tubuh. Pelajari cara menyelaraskan semuanya sejak awal wawancara.",
    estimatedMinutes: 11,
    objectives: [
      "Menyelaraskan kata, nada, dan bahasa tubuh saat membuka wawancara.",
      "Menghindari bahasa tubuh yang mengirim sinyal gugup berlebihan.",
      "Menyesuaikan etika komunikasi untuk wawancara daring dan tatap muka."
    ],
    materi: [
      p(
        "Pada detik awal, pewawancara membaca tiga saluran sekaligus: kata-kata, nada suara, dan bahasa tubuh. Ketika ketiganya selaras, pesanmu terasa jujur. Ketika bertentangan, misalnya mulut mengatakan siap tetapi suara bergetar dan mata terus melihat ke bawah, pewawancara cenderung memercayai saluran non-verbal."
      ),
      ul(
        "Nada: suara yang jelas dan tidak dipaksa. Bicara sedikit lebih lambat dari kecepatan biasa membantumu terdengar tenang.",
        "Postur: duduk tegak tetapi santai, bahu tidak terangkat, dan kedua tangan terlihat di permukaan meja atau pangkuan.",
        "Kontak mata: menatap lawan bicara saat mendengarkan dan sesekali mengalihkan pandangan saat berpikir itu wajar."
      ),
      note(
        "Trik jeda",
        "Saat gugup, kita cenderung berbicara lebih cepat dan mengisi jeda dengan bunyi 'ehm'. Berhenti sejenak setelah pertanyaan selesai, tarik napas, lalu mulai. Jeda singkat membuatmu terdengar lebih terkendali.",
        "tip"
      ),
      p(
        "Untuk wawancara daring, perhatikan hal teknis yang memengaruhi persepsi. Kamera sejajar mata, wajah mendapat cahaya dari depan, latar belakang rapi, dan suara jelas. Pandang kamera saat berbicara, bukan wajahmu di layar."
      ),
      p(
        "Bahasa tubuh juga perlu memperhatikan konteks. Mengangguk saat pewawancara berbicara menunjukkan kamu mendengarkan, tetapi mengangguk berlebihan sepanjang waktu bisa terlihat seperti berusaha menyenangkan."
      ),
      p(
        "Saat wawancara tatap muka, jabat tangan dan senyum wajar di awal serta di akhir memberi bingkai profesional. Jangan memaksakan gestur yang bukan gayamu; yang penting tenang dan sopan."
      )
    ],
    concepts: [
      {
        title: "Kata, nada, tubuh",
        body: "Ketika ketiganya selaras, pesan terasa jujur. Ketika bertentangan, non-verbal yang lebih dipercaya."
      },
      {
        title: "Jeda mengendalikan tempo",
        body: "Berhenti singkat sebelum menjawab mengurangi kecepatan bicara dan bunyi pengisi."
      },
      {
        title: "Kamera sebagai mata lawan bicara",
        body: "Di wawancara daring, tatap kamera saat berbicara agar terkesan kontak mata."
      }
    ],
    examples: [
      {
        situation: "Pewawancara: 'Ceritakan pengalaman organisasi Anda.'",
        answer:
          "(Bicara sangat cepat) 'Iya jadi ehm saya pernah jadi ketua ehm di organisasi ehm waktu kuliah ehm selama satu tahun dan ehm banyak banget pengalamannya.'",
        verdict: "lemah",
        analysis:
          "Tempo terlalu cepat dan penuh bunyi pengisi menyulitkan pendengar. Isinya pun belum menjawab karena masih berupa pembuka cerita."
      },
      {
        situation: "Pewawancara: 'Ceritakan pengalaman organisasi Anda.'",
        answer:
          "(berhenti sejenak, menarik napas) 'Saya pernah menjadi ketua divisi acara selama satu tahun. Yang paling saya ingat adalah ketika kami harus memindahkan lokasi acara seminggu sebelum hari-H. Saya membagi ulang tugas tim dan mengabari peserta dalam dua hari.'",
        verdict: "kuat",
        analysis:
          "Tempo terkendali, kalimat jelas, dan isi langsung menyorot pengalaman nyata dengan tantangan spesifik. Jeda di awal memberi kesan tenang."
      }
    ],
    commonMistakes: [
      {
        mistake: "Berbicara terlalu cepat karena gugup.",
        impact: "Pendengar kewalahan dan kesan yang muncul adalah tidak siap.",
        fix: "Berhenti singkat setelah pertanyaan, tarik napas, lalu bicara lebih lambat dari biasanya."
      },
      {
        mistake: "Menatap layar saat wawancara daring.",
        impact: "Pewawancara merasa tidak ditatap dan menganggapmu tidak fokus.",
        fix: "Posisikan jendela video dekat kamera, lalu pandang kamera saat berbicara."
      },
      {
        mistake: "Menyilangkan tangan atau memegang benda terus-menerus.",
        impact: "Bisa terdengar defensif atau gugup, walau tidak disengaja.",
        fix: "Letakkan tangan di permukaan meja atau pangkuan dengan santai."
      }
    ],
    activities: [
      spotMistake({
        key: "w02-l04-a1",
        instruction: "Tandai semua kebiasaan yang bisa merusak kesan awal saat wawancara daring.",
        options: [
          ["a", "Menatap layar untuk melihat diri sendiri saat berbicara.", "Benar. Pandanganmu tidak mengarah ke pewawancara sehingga terkesan menghindar."],
          ["b", "Kamera berada sedikit di atas atau sejajar mata.", "Salah. Ini justru posisi yang baik."],
          ["c", "Bicara sangat cepat tanpa jeda karena takut kehilangan kesempatan.", "Benar. Tempo terlalu cepat menyulitkan pendengar dan terkesan gugup."],
          ["d", "Memakai pencahayaan dari depan wajah.", "Salah. Pencahayaan dari depan membuat wajah jelas dan profesional."],
          ["e", "Mengangguk terus-menerus sepanjang percakapan tanpa henti.", "Benar. Berlebihan bisa terlihat tidak tulus dan mengalihkan perhatian."]
        ],
        correct: ["a", "c", "e"]
      }),
      scenarioChallenge({
        key: "w02-l04-a2",
        instruction: "Pilih respons yang paling tepat saat kamu menyadari suaramu bergetar di awal wawancara.",
        scenario:
          "Baru dua menit wawancara dimulai, kamu menyadari suaramu bergetar dan tanganmu dingin. Pewawancara sedang menjelaskan alur wawancara.",
        options: [
          [
            "a",
            "Menghentikan pewawancara dan meminta waktu untuk menenangkan diri karena kamu sangat gugup.",
            "Jujur, tetapi menghentikan pewawancara di awal bisa membuat situasi makin canggung.",
            30,
            "Pewawancara berpikir wawancara akan berat dan kamu belum siap.",
            "Cukup gunakan jeda napas secara diam-diam tanpa menghentikan alur."
          ],
          [
            "b",
            "Mengikuti penjelasan pewawancara sambil menarik napas panjang dan pelan, lalu menjawab dengan tempo lebih lambat saat giliranmu.",
            "Paling tepat. Mengatur pernapasan dan tempo tanpa mengganggu alur wawancara.",
            100,
            "Ketegangan mereda dalam beberapa pertanyaan dan kamu tampil lebih tenang.",
            "Napas dan tempo adalah dua alat paling cepat untuk mengurangi getaran suara."
          ],
          [
            "c",
            "Berpura-pura tidak gugup dengan berbicara lebih keras dan cepat agar tidak terlihat lemah.",
            "Justru memperbesar tanda gugup dan membuatmu sulit diikuti.",
            20,
            "Suara makin tidak stabil dan pewawancara sulit mengikuti jawabanmu.",
            "Menerima kegugupan dan memperlambat tempo jauh lebih efektif."
          ],
          [
            "d",
            "Mengalihkan pembicaraan ke topik yang sudah kamu hafal agar tidak perlu berpikir.",
            "Menghafal topik menjadikan jawaban kaku dan tidak menjawab pertanyaan.",
            10,
            "Jawabanmu terasa seperti hafalan dan pewawancara cepat menyadarinya.",
            "Gunakan kerangka, bukan naskah hafalan."
          ]
        ],
        explanation:
          "Mengurangi kegugupan di awal paling efektif dengan pernapasan dan memperlambat tempo, tanpa menghentikan alur atau berpura-pura. Pewawancara biasanya memberi waktu beberapa pertanyaan untuk kandidat menyesuaikan diri."
      }),
      reflection({
        key: "w02-l04-a3",
        instruction: "Jawab pertanyaan refleksi berikut dengan jujur.",
        questions: [
          ["q1", "Ketika gugup, apa yang paling terlihat pada dirimu: bicara cepat, banyak diam, atau menggerakkan tangan?"],
          ["q2", "Tulis satu kebiasaan non-verbal yang ingin kamu perbaiki di wawancara berikutnya dan cara berlatihnya."]
        ]
      })
    ],
    summaryPoints: [
      "Kata, nada, dan bahasa tubuh harus selaras agar pesan terasa jujur.",
      "Jeda singkat dan tempo yang lebih lambat mengurangi kesan gugup.",
      "Di wawancara daring, pandang kamera dan pastikan posisi serta cahaya mendukung."
    ],
    application: {
      challenge:
        "Rekam dirimu menjawab satu pertanyaan selama 60 detik. Perhatikan tempo, jeda, dan arah pandanganmu.",
      reflection:
        "Apa satu perubahan kecil pada nada atau bahasa tubuh yang paling terasa pengaruhnya saat kamu latihan?"
    }
  }
]);
