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

export const toughQuestionsLessons = worldLessons("tough-questions", [
  {
    title: "Minim pengalaman dan fresh graduate",
    summary:
      "Kurang pengalaman kerja bukan akhir segalanya. Pelajari cara menunjukkan bukti yang relevan dari proyek, organisasi, magang, atau pekerjaan lepas, lalu menutup dengan rencana belajar yang meyakinkan.",
    estimatedMinutes: 13,
    objectives: [
      "Membingkai kekurangan pengalaman tanpa terdengar defensif atau memohon.",
      "Mengubah pengalaman non-kerja menjadi bukti kemampuan yang relevan.",
      "Menyampaikan rencana belajar yang konkret untuk menutup celah."
    ],
    materi: [
      p(
        "Pertanyaan seperti 'Anda belum punya pengalaman kerja, bagaimana kami bisa memilih Anda?' sering membuat fresh graduate langsung menunduk. Padahal pertanyaan ini tidak menuntut pengalaman bertahun-tahun; pewawancara ingin tahu apakah kamu bisa menunjukkan bukti yang relevan dan belajar dengan cepat."
      ),
      p(
        "Langkah pertama adalah berhenti meminta maaf atas statusmu. 'Saya memang belum punya pengalaman' bukan pembuka yang kuat. Ganti dengan pengakuan singkat lalu segera arahkan ke bukti: proyek kuliah, organisasi, magang, pekerjaan lepas, atau kegiatan sukarela yang menunjukkan caramu bekerja."
      ),
      h("Mengubah pengalaman menjadi bukti kerja"),
      tbl(
        ["Pengalaman", "Yang bisa dibuktikan", "Cara menyampaikannya"],
        [
          ["Proyek kuliah", "Menyelesaikan tugas kompleks dan bekerja dalam tim", "Sebut peranmu, cara membagi tugas, dan hasil yang selesai"],
          ["Organisasi", "Koordinasi, komunikasi, tanggung jawab", "Sebut jumlah orang, tenggat, dan perubahan yang terjadi"],
          ["Magang singkat", "Pemahaman dasar cara kerja dan etika kantor", "Fokus pada tugas yang kamu selesaikan sendiri"],
          ["Pekerjaan lepas atau usaha keluarga", "Inisiatif, disiplin, pelayanan", "Sebut jumlah transaksi atau pelanggan yang kamu tangani"]
        ]
      ),
      note(
        "Jangan mengarang pengalaman",
        "Lebih baik menunjukkan bukti kecil yang nyata daripada mengklaim peran besar yang tidak bisa dipertanggungjawabkan. Pewawancara akan menggali detail, dan ketenanganmu saat menjawab menunjukkan kejujuran.",
        "warning"
      ),
      h("Menutup dengan rencana belajar"),
      p(
        "Setelah bukti, sampaikan bagaimana kamu akan menutup celah dalam tiga bulan pertama: hal spesifik yang akan kamu pelajari, siapa yang bisa membimbingmu, dan bagaimana kamu mengukur kemajuan. Ini mengubah kekurangan pengalaman menjadi kesiapan belajar yang terencana."
      ),
      p(
        "Jika posisi menuntut keterampilan teknis yang belum kamu kuasai, jujur menyebut batasnya. Lalu tunjukkan bukti terdekat: alat serupa yang pernah kamu pelajari, kursus yang sedang kamu ikuti, atau proyek pribadi yang relevan."
      )
    ],
    concepts: [
      {
        title: "Akui singkat, lalu arahkan ke bukti",
        body: "Tidak perlu memohon atau merendahkan diri. Akui celahnya singkat, lalu tunjukkan pengalaman non-kerja yang relevan."
      },
      {
        title: "Pengalaman non-kerja bisa menjadi bukti",
        body: "Proyek, organisasi, magang, dan pekerjaan lepas menunjukkan cara kerjamu jika diceritakan dengan peran, tindakan, dan hasil yang jelas."
      },
      {
        title: "Rencana belajar konkret",
        body: "Sebut apa yang akan dipelajari, caranya, dan cara mengukur kemajuan dalam periode awal."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Anda belum punya pengalaman kerja, mengapa kami harus memilih Anda?'",
        answer:
          "Saya sadar belum banyak pengalaman, tetapi saya cepat belajar dan sangat bersemangat. Saya mau bekerja keras dan siap belajar apa pun yang dibutuhkan agar tidak mengecewakan perusahaan.",
        verdict: "lemah",
        analysis:
          "Terdengar tulus, tetapi hanya berisi janji tanpa bukti. 'Cepat belajar' dan 'siap belajar' perlu ditunjukkan dengan proyek, tindakan, atau rencana konkret."
      },
      {
        situation: "Pertanyaan: 'Anda belum punya pengalaman kerja, mengapa kami harus memilih Anda?'",
        answer:
          "Saya memang belum bekerja penuh waktu, tetapi saya sudah menunjukkan kemampuan yang dibutuhkan posisi ini lewat proyek kuliah. Sebagai koordinator tim lima orang, saya mengatur jadwal dan membagi tugas sehingga laporan selesai dua hari lebih awal. Untuk tiga bulan pertama, saya berencana mendalami sistem administrasi yang dipakai tim dan belajar dari rekan senior agar bisa mandiri lebih cepat.",
        verdict: "kuat",
        analysis:
          "Mengakui celah dengan singkat, memberi bukti kepemimpinan dan penyelesaian tugas, lalu menutup dengan rencana belajar yang spesifik."
      }
    ],
    commonMistakes: [
      {
        mistake: "Meminta maaf berlebihan atas status fresh graduate.",
        impact: "Pewawancara mulai meragukan kesiapanmu sebelum mendengar bukti.",
        fix: "Akui celah dalam satu kalimat, lalu segera tampilkan bukti dan rencana belajar."
      },
      {
        mistake: "Menganggap pengalaman organisasi tidak layak diceritakan.",
        impact: "Kamu kehilangan kesempatan menunjukkan kemampuan yang relevan.",
        fix: "Ceritakan peran, tindakan, dan hasil dari organisasi atau proyek dengan konkret."
      },
      {
        mistake: "Mengarang pengalaman atau peran agar terdengar hebat.",
        impact: "Pertanyaan lanjutan membongkar cerita dan merusak kepercayaan.",
        fix: "Gunakan pengalaman nyata, sekecil apa pun, dan tunjukkan nilai kerjanya."
      }
    ],
    activities: [
      chooseBest({
        key: "w08-l01-a1",
        instruction: "Pilih jawaban paling kuat untuk pertanyaan tentang minimnya pengalaman kerja.",
        question:
          "Anda belum pernah bekerja penuh waktu. Mengapa kami harus memilih Anda untuk posisi staf operasional ini?",
        options: [
          ["a", "Karena saya lulusan baru yang masih muda dan mudah dibentuk, jadi saya siap belajar apa saja.", "Menunjukkan kesediaan belajar, tetapi tanpa bukti kemampuan atau kejelasan relevansi dengan posisi."],
          ["b", "Saat kuliah saya mengelola jadwal kegiatan untuk 12 anggota dan menangani pemesanan tempat untuk tiga acara tanpa bentrok. Untuk posisi ini, saya berencana mempelajari sistem pencatatan tim pada bulan pertama dan belajar dari rekan senior agar bisa mandiri lebih cepat.", "Kuat: mengakui belum bekerja penuh waktu secara implisit, memberi bukti koordinasi yang relevan, lalu rencana belajar yang konkret."],
          ["c", "Saya belum berpengalaman, tetapi saya akan bekerja sangat keras dan tidak menuntut gaji tinggi.", "Berfokus pada janji dan harga diri yang rendah, bukan bukti nilai kerja."],
          ["d", "Saya pernah membantu usaha keluarga, jadi sebenarnya saya sudah punya pengalaman kerja.", "Berpotensi relevan, tetapi tidak menjelaskan tindakan atau hasil dan terkesan membantah pertanyaan."]
        ],
        correct: "b"
      }),
      compareAnswers({
        key: "w08-l01-a2",
        instruction: "Bandingkan dua jawaban fresh graduate, lalu pilih yang lebih meyakinkan.",
        question: "Apa yang membuat Anda layak direkrut meskipun belum punya pengalaman kerja?",
        criteria: [
          "Mengakui celah secara wajar tanpa merendahkan diri",
          "Memberi bukti yang relevan dengan posisi",
          "Menunjukkan rencana belajar atau kemauan berkembang"
        ],
        answers: [
          [
            "a",
            "Saya memang belum berpengalaman. Saya hanya lulusan baru yang belum tahu banyak, jadi saya berharap perusahaan mau melatih saya. Saya akan berusaha sebisa mungkin.",
            "Analisis: lemah. Fokus pada kekurangan dan memindahkan beban pelatihan ke perusahaan tanpa menunjukkan bukti atau inisiatif."
          ],
          [
            "b",
            "Saya belum berpengalaman penuh waktu, tetapi saya sudah terbiasa menjelaskan data kepada orang lain. Dalam proyek kuliah, saya membuat ringkasan temuan untuk tim non-teknis dan presentasi kami mendapat masukan positif dari dosen praktisi. Saya sedang memperdalam alat visualisasi data dan berencana belajar alur pelaporan tim di bulan pertama.",
            "Analisis: kuat. Mengakui celah singkat, memberi bukti keterampilan yang relevan, dan menunjukkan rencana belajar yang konkret."
          ],
          [
            "c",
            "Saya jauh lebih cepat belajar daripada banyak orang, jadi dalam waktu singkat saya pasti bisa mengalahkan mereka yang sudah berpengalaman.",
            "Analisis: kurang. Klaim berlebihan tanpa bukti dan terdengar meremehkan orang lain."
          ]
        ],
        better: "b",
        explanation:
          "Jawaban yang meyakinkan mengakui celah tanpa merendahkan diri, memberi bukti yang relevan, dan menunjukkan rencana belajar yang spesifik."
      }),
      independentPractice({
        key: "w08-l01-a3",
        instruction: "Tulis jawaban untuk pertanyaan tentang kurangnya pengalaman kerja pada posisi yang kamu incar.",
        scenario:
          "Gunakan pengalaman nyata dari proyek kuliah, organisasi, magang, atau pekerjaan lepas. Pilih yang paling dekat dengan kebutuhan posisi.",
        guide: [
          "Kalimat pertama: akui celah dengan singkat tanpa meminta maaf berlebihan.",
          "Kalimat kedua: sebut satu pengalaman non-kerja dan peranmu di dalamnya.",
          "Kalimat ketiga: sebut tindakan dan hasil yang bisa diamati.",
          "Kalimat keempat: sambungkan pengalaman itu dengan kebutuhan posisi.",
          "Kalimat kelima: sebut rencana belajar konkret untuk tiga bulan pertama."
        ],
        rubric: [
          ["Tidak defensif", "Nada tenang dan tidak memohon."],
          ["Bukti relevan", "Pengalaman yang disebut berhubungan dengan posisi."],
          ["Ada hasil", "Bisa menyebut hasil atau perubahan yang nyata."],
          ["Rencana belajar jelas", "Ada langkah belajar yang spesifik, bukan janji umum."]
        ],
        modelAnswer:
          "Saya memang belum berpengalaman kerja penuh waktu, tetapi saya sudah terbiasa mengelola administrasi kegiatan. Saat menjadi sekretaris organisasi, saya mencatat kehadiran dan notulen untuk 10 anggota setiap pertemuan dan tidak ada laporan yang terlambat selama satu semester. Untuk posisi administrasi ini, kebiasaan mencatat rapi dan menjaga tenggat akan saya bawa. Dalam tiga bulan pertama, saya berencana mendalami format laporan tim dan meminta masukan dari rekan senior agar bisa bekerja mandiri lebih cepat.",
        minChars: 180
      })
    ],
    summaryPoints: [
      "Akui kurangnya pengalaman dengan singkat, lalu segera tampilkan bukti relevan.",
      "Pengalaman non-kerja bisa menjadi bukti jika memuat peran, tindakan, dan hasil.",
      "Tutup dengan rencana belajar konkret dan jangan mengarang pengalaman."
    ],
    application: {
      challenge:
        "Tulis tiga pengalaman non-kerja dan pasangkan dengan satu kebutuhan posisi incaranmu.",
      reflection:
        "Bukti mana yang paling relevan? Bagian mana dari rencana belajarmu yang belum benar-benar kamu lakukan?"
    }
  },

  {
    title: "Ketika tidak tahu jawaban",
    summary:
      "Tidak ada kandidat yang tahu segalanya. Pelajari cara mengakui ketidaktahuan dengan tenang, menunjukkan cara berpikir, dan tetap terlihat kompeten serta mau belajar.",
    estimatedMinutes: 12,
    objectives: [
      "Mengakui ketidaktahuan tanpa panik atau berbohong.",
      "Menghubungkan pertanyaan yang belum dikuasai dengan pengetahuan terdekat.",
      "Menjelaskan cara kamu akan mencari jawaban yang benar."
    ],
    materi: [
      p(
        "Pertanyaan sulit tidak selalu tentang pengalaman pribadi. Kadang pewawancara menanyakan istilah teknis, alat yang belum pernah kamu pakai, atau situasi yang benar-benar asing. Reaksi terhadap pertanyaan semacam itu menunjukkan integritas dan cara belajarmu."
      ),
      p(
        "Kesalahan terbesar adalah mengarang jawaban. Pewawancara biasanya tahu batas pengetahuan kandidat dan akan bertanya lanjutan; karangan yang runtuh merusak kepercayaan lebih parah daripada mengaku tidak tahu."
      ),
      h("Empat langkah saat tidak tahu"),
      ol(
        "Akui dengan tenang: 'Saya belum pernah memakai alat itu secara langsung.'",
        "Tunjukkan pengetahuan terdekat yang relevan: 'Saya pernah memakai alat serupa untuk ...'",
        "Jelaskan cara kamu akan mencari jawaban: 'Saya akan membaca dokumentasinya lalu mencoba di data contoh.'",
        "Tawarkan pengalaman belajar: 'Saya pernah mempelajari alat baru dalam ...'"
      ),
      note(
        "Jangan berhenti di 'saya tidak tahu'",
        "Mengakui ketidaktahuan adalah langkah pertama, bukan jawaban lengkap. Tambahkan cara berpikirmu, langkah mencari jawaban, atau pengalaman belajar terdekat agar pewawancara tetap melihat potensi.",
        "tip"
      ),
      p(
        "Jika pertanyaannya berupa soal atau kasus, kamu boleh berpikir dengan suara: sebutkan asumsi yang kamu pakai, data yang kamu perlukan, dan cara kamu akan mendekati jawabannya. Dalam banyak posisi, cara berpikir lebih penting daripada jawaban akhir."
      ),
      p(
        "Sesuaikan tingkat kejujuran dengan konteks. Untuk pertanyaan pengetahuan inti posisi, kejujuran tetap wajib, tetapi tekankan kesiapan belajar dan langkah konkret. Untuk pertanyaan yang di luar bidang pekerjaanmu, kamu boleh menjawab singkat lalu mengarahkan ke bidang yang relevan."
      ),
      p(
        "Hindari kalimat seperti 'saya kira semua orang tahu itu' atau 'ah, itu kan gampang'. Meremehkan pertanyaan membuat pewawancara merasa tidak dihargai, padahal kamu sendiri tidak tahu jawabannya."
      )
    ],
    concepts: [
      {
        title: "Jujur lebih aman",
        body: "Mengarang jawaban berisiko runtuh saat ditanya lanjutan; mengakui ketidaktahuan justru menjaga kepercayaan."
      },
      {
        title: "Akui, hubungkan, rencanakan",
        body: "Akui celah, hubungkan dengan pengetahuan terdekat, lalu jelaskan cara mencari jawaban yang benar."
      },
      {
        title: "Tunjukkan cara berpikir",
        body: "Untuk pertanyaan kasus, memperlihatkan asumsi dan langkah pendekatan sering lebih bernilai daripada jawaban akhir."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Apakah Anda berpengalaman memakai perangkat lunak X untuk analisis keuangan?'",
        answer:
          "Belum, tetapi saya pernah memakai perangkat lunak Y untuk analisis serupa. Prinsipnya cukup mirip: memasukkan data, membuat rumus, lalu menyusun ringkasan. Saya juga aktif mencari tutorial resmi sebelum mencoba. Jika dipercaya, saya yakin bisa mempelajari X dalam waktu singkat karena pernah pindah dari Y ke Z sebelumnya.",
        verdict: "kuat",
        analysis:
          "Mengakui belum pernah memakai X, menunjukkan pengetahuan terdekat, cara belajar, dan bukti kecepatan belajar. Jujur dan tetap meyakinkan."
      },
      {
        situation: "Pertanyaan: 'Apakah Anda berpengalaman memakai perangkat lunak X untuk analisis keuangan?'",
        answer:
          "Oh, pasti bisa. Saya menguasai semua perangkat lunak analisis, tinggal bilang mau pakai yang mana saja saya siap.",
        verdict: "lemah",
        analysis:
          "Klaim berlebihan yang mudah diuji. Jika ternyata tidak bisa, kepercayaan langsung hilang. Lebih baik jujur dan menunjukkan cara belajar."
      }
    ],
    commonMistakes: [
      {
        mistake: "Mengarang jawaban atau mengklaim menguasai hal yang belum dipelajari.",
        impact: "Pertanyaan lanjutan membongkar karangan dan kredibilitas rusak.",
        fix: "Akui celah dengan tenang, lalu tunjukkan pengetahuan terdekat dan cara belajar."
      },
      {
        mistake: "Hanya berkata 'tidak tahu' lalu berhenti.",
        impact: "Pewawancara tidak mendapat gambaran potensi atau cara berpikirmu.",
        fix: "Tambahkan pendekatan, langkah mencari jawaban, atau pengalaman belajar serupa."
      },
      {
        mistake: "Meremehkan pertanyaan karena menganggapnya mudah atau tidak relevan.",
        impact: "Terkesan arogan dan tidak menghargai pewawancara.",
        fix: "Tanggapi pertanyaan dengan serius, akui batasmu, dan tawarkan cara mempelajarinya."
      }
    ],
    activities: [
      whatWouldYouSay({
        key: "w08-l02-a1",
        instruction: "Pilih respons paling tepat saat ditanya tentang alat yang belum pernah kamu pakai.",
        scenario:
          "Pewawancara bertanya: 'Apakah Anda pernah memakai perangkat lunak akuntansi X? Posisi ini akan memakainya setiap hari.' Kamu belum pernah memakainya, tetapi pernah memakai perangkat lunak sejenis.",
        options: [
          [
            "a",
            "Saya belum pernah memakai X, tetapi saya pernah memakai perangkat lunak sejenis untuk mencatat transaksi dan membuat laporan. Saya sudah melihat dokumentasi X dan berencana mencoba fitur dasarnya lewat uji coba sebelum mulai bekerja, agar bisa cepat menyesuaikan diri.",
            "Paling tepat: jujur, menunjukkan pengalaman terdekat, dan punya rencana belajar konkret.",
            100,
            "Pewawancara menghargai kejujuran dan melihat kesiapan belajarmu.",
            "Jawaban ini tetap menjawab kekhawatiran pewawancara tentang kesiapanmu memakai X."
          ],
          [
            "b",
            "Belum pernah, tetapi kalau soal perangkat lunak saya biasanya cepat belajar. Tinggal diajari saja nanti.",
            "Jujur, tetapi kurang menunjukkan inisiatif atau bukti kecepatan belajar. Kata 'tinggal diajari' terdengar pasif.",
            50,
            "Pewawancara ragu apakah kamu akan bisa mandiri dalam waktu dekat.",
            "Tambahkan pengalaman terdekat dan langkah belajar yang sudah kamu lakukan."
          ],
          [
            "c",
            "Saya cukup paham konsep akuntansi, jadi paling tidak masalah kalau belum pernah memakai alatnya. Semua alat kan mirip.",
            "Meremehkan alat yang akan dipakai setiap hari dan mengabaikan kebutuhan belajar.",
            30,
            "Pewawancara khawatir kamu akan kesulitan dan tidak menyadari kompleksitas pekerjaan.",
            "Tunjukkan penghargaan pada alat tersebut dan rencana belajar yang realistis."
          ],
          [
            "d",
            "Saya pernah memakai X beberapa kali, mungkin lupa detailnya saja.",
            "Tidak jujur. Jika dites, klaim ini mudah terbongkar dan kepercayaan langsung hilang.",
            0,
            "Pewawancara menguji klaimmu dan mendapati kamu tidak bisa, lalu ragu pada semua jawabanmu.",
            "Jangan pernah mengklaim pengalaman yang tidak ada."
          ]
        ],
        explanation:
          "Saat tidak memiliki pengalaman langsung, akui dengan tenang, hubungkan dengan pengalaman terdekat, dan tunjukkan langkah belajar yang sudah atau akan dilakukan. Kejujuran yang disertai inisiatif jauh lebih meyakinkan daripada klaim palsu."
      }),
      chooseBest({
        key: "w08-l02-a2",
        instruction: "Pilih jawaban yang paling tepat ketika pertanyaannya di luar bidang pekerjaanmu.",
        question:
          "Anda melamar posisi admin HR. Pewawancara bertanya tentang cara kerja algoritma pencarian. Apa respons terbaik?",
        options: [
          ["a", "Menjelaskan panjang tentang algoritma meskipun hanya tahu garis besarnya, agar terlihat pintar.", "Mengarang penjelasan berisiko salah dan mengalihkan wawancara dari kompetensi yang relevan."],
          ["b", "Mengakui tidak mendalami algoritma pencarian, lalu mengarahkan ke kemampuan yang relevan dengan posisi seperti mengelola data kandidat dan komunikasi dengan pelamar.", "Tepat: jujur, singkat, dan mengembalikan fokus ke kompetensi yang dibutuhkan posisi."],
          ["c", "Mengatakan pertanyaan itu tidak penting untuk posisi admin HR dan menolak menjawab.", "Benar bahwa tidak relevan, tetapi nada menolak terkesan defensif dan tidak menghormati pewawancara."],
          ["d", "Berusaha mengalihkan ke topik lain tanpa mengakui pertanyaannya.", "Pewawancara akan merasa pertanyaannya diabaikan dan menilaimu tidak peka."]
        ],
        correct: "b"
      }),
      reflection({
        key: "w08-l02-a3",
        instruction: "Jawab pertanyaan refleksi berikut dengan jujur.",
        questions: [
          ["q1", "Pernahkah kamu mengarang jawaban dalam wawancara atau latihan? Apa risikonya bagimu?"],
          ["q2", "Sebutkan satu hal yang belum kamu kuasai untuk posisi incaranmu dan langkah konkret untuk mempelajarinya minggu ini."]
        ]
      })
    ],
    summaryPoints: [
      "Mengarang jawaban lebih berisiko daripada mengakui ketidaktahuan.",
      "Setelah mengakui celah, hubungkan dengan pengetahuan terdekat dan tunjukkan cara belajar.",
      "Untuk pertanyaan di luar bidang, jawab singkat lalu arahkan kembali ke kompetensi yang relevan."
    ],
    application: {
      challenge:
        "Tulis daftar tiga hal teknis yang belum kamu kuasai untuk posisi incaran, lalu cari satu sumber belajar untuk masing-masing.",
      reflection:
        "Bagaimana kamu akan menjawab jika ditanya tentang salah satu hal itu besok? Tulis kerangkanya dalam tiga kalimat."
    }
  },

  {
    title: "Ekspektasi gaji: menjawab dengan data, bukan tebakan",
    summary:
      "Pertanyaan gaji menguji kesiapan dan kesadaran nilai, bukan keserakahan. Pelajari cara menyiapkan rentang yang wajar dan menyampaikannya dengan tenang.",
    estimatedMinutes: 13,
    objectives: [
      "Menyusun rentang gaji berdasarkan riset pasar dan kebutuhan pribadi.",
      "Menjawab pertanyaan ekspektasi gaji dengan struktur yang jelas.",
      "Menghindari jawaban yang merugikan diri atau terdengar menuntut."
    ],
    materi: [
      p(
        "Pertanyaan tentang ekspektasi gaji sering muncul di wawancara HR atau screening awal. Banyak kandidat menjawab 'terserah perusahaan' karena takut terlihat matrealistis, lalu menyesal saat penawaran terlalu rendah. Sebaliknya, menyebut angka tanpa dasar membuatmu terlihat tidak realistis."
      ),
      p(
        "Kesiapan membahas gaji adalah bagian dari profesionalisme. Kamu tidak harus menyebut angka pasti di awal, tetapi kamu perlu punya rentang yang sudah dipikirkan."
      ),
      h("Menyiapkan angka"),
      ul(
        "Cari rentang gaji untuk posisi, tingkat pengalaman, dan lokasi yang sama dari beberapa sumber.",
        "Hitung kebutuhan pribadimu: pengeluaran wajib, tabungan, transportasi, dan hal lain yang relevan.",
        "Tentukan angka bawah yang masih layak kamu terima dan angka atas yang realistis.",
        "Siapkan satu kalimat alasan yang menghubungkan rentang itu dengan nilai dan tanggung jawab posisi."
      ),
      note(
        "Rentang lebih baik daripada satu angka mati",
        "Memberi rentang menunjukkan fleksibilitas. Pastikan angka bawah rentangmu adalah angka yang benar-benar mau kamu terima, karena perusahaan bisa menawarkan di batas bawah.",
        "tip"
      ),
      h("Menjawab pertanyaan gaji"),
      p(
        "Gunakan tiga bagian singkat: sebut rentang berdasarkan riset, jelaskan bahwa kamu terbuka berdiskusi tergantung keseluruhan paket, lalu arahkan ke nilai yang bisa kamu berikan. Contoh: 'Berdasarkan riset untuk posisi dan pengalaman saya, saya melihat rentang RpX sampai RpY. Saya terbuka mendiskusikan keseluruhan paket, dan yang paling penting bagi saya adalah kontribusi serta kesempatan berkembang di posisi ini.'"
      ),
      p(
        "Jika pewawancara meminta angka pasti, kamu tetap boleh menyebut batas bawah rentang sambil menyampaikan fleksibilitas. Jika ditanya gaji terakhir atau saat ini, jawab jujur, lalu kembalikan fokus ke ekspektasi untuk posisi baru."
      ),
      p(
        "Hindari menanggapi dengan 'saya tidak tahu' atau 'berapapun saya mau'. Jawaban pertama membuatmu terlihat tidak siap, jawaban kedua merendahkan nilai kerjamu dan menyulitkan negosiasi yang sehat."
      ),
      tbl(
        ["Jawaban", "Kesan", "Saran perbaikan"],
        [
          ["\"Terserah perusahaan saja.\"", "Tidak siap, nilai diri rendah", "Sebut rentang berdasarkan riset dan kesediaan berdiskusi"],
          ["\"Saya mau Rp50 juta.\"", "Tidak realistis atau terlalu menuntut", "Hubungkan angka dengan data pasar dan tingkat pengalaman"],
          ["\"Saya butuh Rp8 juta karena cicilan.\"", "Fokus pada kebutuhan pribadi", "Sebut rentang pasar lalu nilai yang dibawa ke posisi"],
          ["\"Saya melihat rentang X sampai Y, fleksibel untuk paket keseluruhan.\"", "Siap, profesional, terbuka", "Pertahankan dan siapkan alasan singkat"]
        ]
      )
    ],
    concepts: [
      {
        title: "Riset pasar dan kebutuhan",
        body: "Rentang gaji disusun dari data pasar untuk posisi dan lokasi serupa, disesuaikan dengan kebutuhanmu."
      },
      {
        title: "Rentang, bukan angka mati",
        body: "Rentang menunjukkan fleksibilitas, tetapi batas bawahnya harus angka yang benar-benar bisa kamu terima."
      },
      {
        title: "Fleksibel pada paket keseluruhan",
        body: "Gaji adalah satu bagian dari paket; tunjukkan keterbukaan berdiskusi tanpa kehilangan batas bawahmu."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Berapa ekspektasi gaji Anda untuk posisi ini?'",
        answer:
          "Saya belum tahu berapa yang pas. Saya ikut perusahaan saja, yang penting bisa diterima dan belajar.",
        verdict: "lemah",
        analysis:
          "Menunjukkan kurang persiapan dan merendahkan nilai diri. Perusahaan tetap perlu tahu apakah ekspektasimu masuk anggaran."
      },
      {
        situation: "Pertanyaan: 'Berapa ekspektasi gaji Anda untuk posisi ini?'",
        answer:
          "Berdasarkan riset untuk posisi staf administrasi dengan pengalaman satu tahun di kota ini, saya melihat rentang Rp5 sampai Rp6,5 juta. Saya terbuka berdiskusi tentang keseluruhan paket, karena yang juga penting bagi saya adalah kesempatan belajar dan kontribusi di tim. Untuk posisi ini saya merasa rentang tersebut masih wajar dengan tanggung jawab yang disebutkan.",
        verdict: "kuat",
        analysis:
          "Menyebut data riset, memberi rentang dengan batas bawah yang layak, menunjukkan fleksibilitas pada paket, dan mengaitkan dengan tanggung jawab posisi."
      }
    ],
    commonMistakes: [
      {
        mistake: "Berkata 'terserah perusahaan'.",
        impact: "Terlihat tidak siap dan membuka peluang ditawari gaji terlalu rendah.",
        fix: "Siapkan rentang berdasarkan riset dan sebutkan dengan tenang."
      },
      {
        mistake: "Menyebut angka sangat tinggi tanpa dasar.",
        impact: "Terlihat tidak realistis atau hanya mengejar uang.",
        fix: "Hubungkan angka dengan data pasar, pengalaman, dan tanggung jawab posisi."
      },
      {
        mistake: "Membahas gaji sebelum pertanyaan muncul di tahap awal.",
        impact: "Fokus wawancara bergeser dari kompetensi dan motivasi.",
        fix: "Ikuti alur pewawancara; bahas gaji saat ditanya atau di tahap penawaran."
      }
    ],
    activities: [
      buildAnswer({
        key: "w08-l03-a1",
        instruction: "Susun jawaban ekspektasi gaji berikut ke dalam urutan yang paling tepat.",
        scenario:
          "Kandidat melamar posisi analis junior. Ia sudah mencari data gaji pasar dan menentukan rentang yang layak.",
        parts: [
          ["a", "Saya terbuka mendiskusikan keseluruhan paket dan kesempatan berkembang, karena yang utama adalah kontribusi saya di tim."],
          ["b", "Berdasarkan riset untuk posisi analis junior di kota ini, saya melihat rentang Rp7 sampai Rp9 juta."],
          ["c", "Dengan tanggung jawab menyusun laporan bulanan dan berkoordinasi dengan tim, saya rasa rentang tersebut wajar."]
        ],
        order: ["b", "c", "a"],
        explanation:
          "Mulai dari rentang berbasis riset, kaitkan dengan tanggung jawab posisi, lalu akhiri dengan keterbukaan berdiskusi tanpa merendahkan batas bawah."
      }),
      scenarioChallenge({
        key: "w08-l03-a2",
        instruction: "Pilih respons paling tepat saat pewawancara mendesak angka pasti.",
        scenario:
          "Kamu sudah menyebut rentang Rp7 sampai Rp9 juta. Pewawancara berkata: 'Saya butuh satu angka. Berapa angka paling rendah yang Anda mau terima?'",
        options: [
          [
            "a",
            "Menurunkan angka jauh di bawah rentang agar terlihat mudah diterima, misalnya Rp5 juta.",
            "Menurunkan angka drastis merugikanmu dan memberi sinyal bahwa rentang awalmu tidak serius.",
            20,
            "Kamu kehilangan posisi tawar dan bisa dihargai jauh di bawah kemampuan.",
            "Pertahankan batas bawah yang sudah kamu hitung."
          ],
          [
            "b",
            "Menyebut batas bawah rentang, yaitu Rp7 juta, sambil menjelaskan bahwa angka itu berdasarkan riset dan kemampuan yang kamu bawa untuk tanggung jawab posisi.",
            "Tepat: konsisten dengan rentang yang sudah disebut dan tetap menjelaskan dasarnya.",
            100,
            "Pewawancara mendapat angka yang jelas dan melihatmu siap berdiskusi."
          ],
          [
            "c",
            "Menolak menjawab dan meminta pewawancara menyebut angka lebih dulu.",
            "Boleh dalam negosiasi, tetapi pada pertanyaan langsung seperti ini bisa terkesan menghindar.",
            40,
            "Pewawancara mungkin memaksa atau menandaimu tidak kooperatif.",
            "Sebut batas bawah rentangmu dengan tenang, lalu buka ruang diskusi."
          ],
          [
            "d",
            "Mengatakan tidak ada angka tetap karena gaji bukan hal penting bagi dirimu.",
            "Meremehkan pertanyaan dan tidak realistis; gaji tetap penting dalam keputusan kerja.",
            10,
            "Pewawancara meragukan keseriusan dan pemahamanmu tentang nilai profesional.",
            "Jawab dengan angka batas bawah yang sudah dipertimbangkan."
          ]
        ],
        explanation:
          "Saat diminta angka pasti, sebut batas bawah rentangmu dengan tenang dan jelaskan dasarnya. Jangan menurunkan angka drastis hanya agar diterima."
      }),
      chooseBest({
        key: "w08-l03-a3",
        instruction: "Pilih pendapat yang paling tepat tentang kapan gaji dibahas.",
        question: "Kapan sebaiknya kandidat menanyakan gaji lebih dulu?",
        options: [
          ["a", "Di kalimat pertama saat menghubungi perekrut.", "Terlalu cepat; kesan pertama fokus pada uang tanpa menunjukkan minat pada pekerjaan."],
          ["b", "Tidak pernah sampai perusahaan menawarkan.", "Bisa membuat ekspektasi tidak selaras; lebih baik siap menjawab saat ditanya."],
          ["c", "Saat ditanya, atau di tahap akhir setelah kebutuhan perusahaan dan kontribusimu jelas.", "Tepat: mengikuti alur wawancara dan membahas gaji dengan konteks yang lengkap."],
          ["d", "Saat wawancara teknis dengan calon atasan.", "Topik gaji biasanya lebih tepat dengan HR di tahap yang sesuai, bukan di sesi teknis."]
        ],
        correct: "c"
      })
    ],
    summaryPoints: [
      "Siapkan rentang gaji berdasarkan riset pasar dan kebutuhan pribadi.",
      "Sebut rentang dengan batas bawah yang benar-benar bisa kamu terima.",
      "Tunjukkan fleksibilitas pada paket keseluruhan tanpa merendahkan nilai kerja."
    ],
    application: {
      challenge:
        "Cari data gaji dari tiga sumber untuk posisi incaranmu, lalu tulis rentangmu beserta alasan singkatnya.",
      reflection:
        "Apakah batas bawah rentangmu sudah cukup layak? Bagaimana kamu akan menjawab jika pewawancara meminta satu angka?"
    }
  },

  {
    title: "Jeda karier, pindah bidang, dan riwayat kerja",
    summary:
      "Celah dalam riwayat atau perpindahan bidang memancing pertanyaan sulit. Pelajari cara menjelaskannya dengan jujur, singkat, dan tetap mengarahkan fokus ke kesiapan kerjamu saat ini.",
    estimatedMinutes: 13,
    objectives: [
      "Menjelaskan jeda karier secara jujur dan singkat tanpa terdengar defensif.",
      "Menghubungkan pengalaman lintas bidang dengan kebutuhan posisi baru.",
      "Menunjukkan komitmen dan mengurangi keraguan pewawancara tentang stabilitas."
    ],
    materi: [
      p(
        "Pewawancara wajar bertanya tentang jeda karier, pindah bidang, atau riwayat kerja yang tidak lurus. Tujuannya bukan menghakimi, melainkan memahami konteks dan menilai apakah kamu akan bertahan di posisi ini."
      ),
      p(
        "Prinsipnya sederhana: jujur, singkat, fokus ke masa kini dan masa depan. Kamu tidak perlu menceritakan seluruh detail pribadi, tetapi jangan memberi alasan palsu yang sulit dipertahankan."
      ),
      h("Menjelaskan jeda karier"),
      ul(
        "Sebutkan alasan utama dengan singkat, misalnya melanjutkan pendidikan, mengurus keluarga, atau mencari arah karier.",
        "Sebutkan apa yang kamu lakukan untuk menjaga kesiapan kerja: belajar, proyek, pekerjaan lepas, atau kegiatan sukarela.",
        "Tegaskan mengapa kamu siap kembali dan mengapa tertarik pada posisi ini."
      ),
      note(
        "Fokus ke masa kini",
        "Pewawancara tidak perlu mendengar kronologi lengkap masalahmu. Setelah alasan utama disebut dalam satu atau dua kalimat, segera arahkan ke langkah yang sudah kamu ambil dan kesiapanmu sekarang.",
        "tip"
      ),
      h("Pindah bidang"),
      p(
        "Jika kamu berpindah bidang, tunjukkan jembatan antara pengalaman lama dan bidang baru. Misalnya, guru yang beralih ke pelatihan korporat membawa kemampuan menjelaskan dan mengelola kelas; admin yang beralih ke analis data membawa ketelitian dan pemahaman proses bisnis."
      ),
      p(
        "Jelaskan alasan pindah secara positif, bukan dengan menjelekkan pekerjaan atau perusahaan sebelumnya. 'Saya ingin mendalami analisis data karena selama ini bagian paling saya nikmati adalah mengolah laporan' lebih meyakinkan daripada 'kantor lama membosankan'."
      ),
      p(
        "Antisipasi keberatan tentang stabilitas. Tunjukkan bahwa keputusanmu sudah dipertimbangkan: apa yang sudah kamu pelajari, berapa lama, dan apa komitmenmu untuk berkembang di jalur baru."
      ),
      h("Riwayat kerja yang tidak lurus"),
      p(
        "Jika kamu sering berganti pekerjaan, kelompokkan pengalaman menjadi benang merah, misalnya selalu bekerja di layanan pelanggan atau proyek proyek dengan tenggat ketat. Akui alasan perubahan secara singkat, lalu tegaskan apa yang membuat posisi sekarang berbeda dan cocok untukmu dalam jangka panjang."
      )
    ],
    concepts: [
      {
        title: "Jujur, singkat, ke masa depan",
        body: "Sebut alasan utama tanpa berTele-tele, lalu segera arahkan ke kesiapan dan minatmu saat ini."
      },
      {
        title: "Jembatan lintas bidang",
        body: "Tunjukkan keterampilan yang bisa dipindahkan dari pengalaman lama ke posisi baru."
      },
      {
        title: "Kurangi keraguan stabilitas",
        body: "Jelaskan pertimbangan di balik keputusan dan komitmenmu untuk berkembang di jalur baru."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Mengapa ada jeda enam bulan dalam riwayat kerja Anda?'",
        answer:
          "Setelah lulus saya bingung mau kerja apa, jadi saya menganggur saja sambil menunggu lowongan yang cocok. Tidak ada kegiatan khusus.",
        verdict: "lemah",
        analysis:
          "Jujur, tetapi tidak menunjukkan inisiatif atau kesiapan. Pewawancara mungkin bertanya-tanya bagaimana kamu memanfaatkan waktu."
      },
      {
        situation: "Pertanyaan: 'Mengapa ada jeda enam bulan dalam riwayat kerja Anda?'",
        answer:
          "Setelah magang selesai, saya mengambil jeda untuk membantu usaha keluarga sambil menentukan arah karier. Selama itu saya mengikuti kursus singkat administrasi dan beberapa proyek lepas penyusunan data. Sekarang saya sudah yakin ingin bekerja di bidang operasional, dan posisi ini sesuai dengan keterampilan yang saya latih.",
        verdict: "kuat",
        analysis:
          "Alasan singkat, kegiatan produktif yang relevan, dan penegasan kesiapan serta ketertarikan pada posisi. Tidak defensif dan tidak berlebihan."
      }
    ],
    commonMistakes: [
      {
        mistake: "Memberi alasan palsu yang mudah terbantah.",
        impact: "Jika ketahuan, kepercayaan hilang sepenuhnya.",
        fix: "Gunakan alasan yang benar, singkat, dan tidak perlu membuka detail pribadi yang tidak relevan."
      },
      {
        mistake: "Menceritakan kronologi masalah pribadi secara panjang.",
        impact: "Wawancara bergeser dari kompetensi dan pewawancara tidak nyaman.",
        fix: "Sebut inti alasan dalam satu atau dua kalimat, lalu fokus ke kesiapanmu sekarang."
      },
      {
        mistake: "Menjelekkan perusahaan atau bidang sebelumnya.",
        impact: "Pewawancara khawatir kamu akan melakukan hal serupa tentang tempat kerja ini.",
        fix: "Sampaikan alasan pindah secara positif: apa yang ingin kamu capai atau pelajari."
      }
    ],
    activities: [
      compareAnswers({
        key: "w08-l04-a1",
        instruction: "Bandingkan dua jawaban tentang pindah bidang, lalu pilih yang lebih kuat.",
        question:
          "Anda berlatar belakang pendidikan guru, mengapa melamar posisi pelatih korporat?",
        criteria: [
          "Menjelaskan jembatan keterampilan dari latar lama ke bidang baru",
          "Alasan pindah disampaikan secara positif",
          "Menunjukkan komitmen untuk berkembang di bidang baru"
        ],
        answers: [
          [
            "a",
            "Saya sudah bosan mengajar karena anak-anak sulit diatur dan gaji guru kecil. Saya pindah ke pelatihan korporat karena ingin penghasilan lebih baik dan suasana lebih profesional.",
            "Analisis: lemah. Alasan pindah terdengar negatif dan tidak menunjukkan keterampilan yang bisa dibawa ke bidang baru."
          ],
          [
            "b",
            "Selama mengajar saya paling menikmati bagian merancang sesi belajar dan melihat peserta memahami hal baru. Saya melihat pekerjaan pelatih korporat membutuhkan kemampuan menyederhanakan materi dan mengelola kelas, yang sudah saya latih setiap hari. Saya juga sudah mengambil kursus desain pelatihan agar bisa menyesuaikan dengan kebutuhan perusahaan.",
            "Analisis: kuat. Jembatan keterampilan jelas, alasan positif, dan komitmen belajar ditunjukkan secara konkret."
          ],
          [
            "c",
            "Saya hanya mencoba-coba bidang ini karena tidak ada lowongan guru di dekat rumah.",
            "Analisis: kurang. Menunjukkan motivasi rendah dan risiko tidak bertahan."
          ]
        ],
        better: "b",
        explanation:
          "Jawaban terkuat menunjukkan keterampilan yang bisa dipindahkan, alasan pindah yang positif, dan komitmen untuk belajar di bidang baru."
      }),
      spotMistake({
        key: "w08-l04-a2",
        instruction: "Tandai semua masalah pada jawaban tentang jeda karier berikut.",
        scenario:
          "Kandidat berkata: 'Saya berhenti kerja setahun karena stres dengan atasan yang sangat tidak masuk akal dan lingkungan kantor yang buruk. Setelah itu saya bingung dan sedih terus, jadi saya belum mencari kerja sampai sekarang karena takut mengulang pengalaman yang sama.'",
        options: [
          ["a", "Menjelekkan atasan dan lingkungan kerja sebelumnya.", "Benar. Ini membuat pewawancara khawatir kamu akan bersikap sama di tempat baru."],
          ["b", "Terlalu banyak berbagi masalah pribadi yang tidak diperlukan.", "Benar. Detail stres dan kesedihan tidak membantu menilai kesiapan kerjamu."],
          ["c", "Tidak menunjukkan kegiatan yang menjaga kesiapan kerja.", "Benar. Tidak ada usaha belajar, proyek, atau kesiapan kembali."],
          ["d", "Menyebut adanya jeda setahun.", "Salah. Menyebut fakta bahwa ada jeda adalah kejujuran yang diperlukan."]
        ],
        correct: ["a", "b", "c"]
      }),
      independentPractice({
        key: "w08-l04-a3",
        instruction: "Tulis jawaban singkat untuk satu pertanyaan sulit tentang riwayatmu: jeda karier, pindah bidang, atau alasan keluar dari pekerjaan sebelumnya.",
        scenario:
          "Pilih salah satu yang paling relevan dengan riwayatmu. Jujur, singkat, dan arahkan ke kesiapanmu sekarang.",
        guide: [
          "Kalimat pertama: sebut alasan utama secara jujur dalam satu kalimat.",
          "Kalimat kedua: sebut kegiatan yang kamu lakukan selama periode itu atau keterampilan yang kamu bawa.",
          "Kalimat ketiga: sampaikan pembelajaran atau alasan positif di balik keputusanmu.",
          "Kalimat keempat: tegaskan kesiapan dan ketertarikanmu pada posisi yang dilamar.",
          "Periksa: apakah ada kalimat yang menjelekkan pihak lain? Jika ada, ganti dengan alasan positif."
        ],
        rubric: [
          ["Jujur", "Alasan yang disebut masuk akal dan tidak berlebihan."],
          ["Singkat", "Tidak menceritakan kronologi panjang atau detail pribadi."],
          ["Ada jembatan relevansi", "Menunjukkan keterampilan atau kegiatan yang mendukung posisi."],
          ["Fokus ke depan", "Menegaskan kesiapan dan komitmen saat ini."]
        ],
        modelAnswer:
          "Saya mengambil jeda delapan bulan setelah lulus untuk membantu usaha keluarga sambil memutuskan arah karier. Selama itu saya mengikuti kursus administrasi dan mengerjakan proyek lepas penyusunan data untuk dua usaha kecil. Saya menyadari saya paling menikmati pekerjaan yang rapi dan terukur, sehingga ingin fokus di bidang operasional. Sekarang saya sudah siap dan posisi ini sesuai dengan keterampilan yang saya latih.",
        minChars: 160
      })
    ],
    summaryPoints: [
      "Jelaskan jeda karier dengan jujur, singkat, dan arahkan ke kesiapanmu sekarang.",
      "Untuk pindah bidang, tunjukkan keterampilan yang bisa dipindahkan dan alasan positif.",
      "Hindari menjelekkan tempat kerja sebelumnya; tunjukkan komitmen dan stabilitas."
    ],
    application: {
      challenge:
        "Tulis jawaban 60 detik untuk pertanyaan tentang jeda atau perpindahan bidangmu, lalu latih sampai terasa tenang.",
      reflection:
        "Apakah alasanmu terdengar positif? Satu kalimat apa yang bisa kamu ubah agar lebih berfokus pada masa depan?"
    }
  },

  {
    title: "Pertanyaan pribadi, menjebak, dan tak terduga",
    summary:
      "Tidak semua pertanyaan wawancara nyaman atau relevan. Pelajari cara menjaga batas pribadi dengan sopan, menjawab pertanyaan menjebak tanpa defensif, dan menangani pertanyaan aneh dengan tenang.",
    estimatedMinutes: 12,
    objectives: [
      "Menjaga batas privasi sambil tetap sopan dan profesional.",
      "Menanggapi pertanyaan menjebak tanpa terjebak membela diri atau menyalahkan pihak lain.",
      "Menghadapi pertanyaan tidak terduga dengan tenang dan mengembalikan fokus ke kompetensi."
    ],
    materi: [
      p(
        "Kadang pewawancara mengajukan pertanyaan yang terasa pribadi, menjebak, atau aneh. Pertanyaan seperti ini bisa menguji ketenangan dan batas diri, tetapi bisa juga muncul karena gaya wawancara yang kurang terlatih. Reaksimu tetap harus profesional."
      ),
      h("Pertanyaan pribadi yang tidak relevan"),
      p(
        "Untuk pertanyaan tentang rencana menikah, punya anak, agama, atau urusan keluarga, kamu tidak wajib membuka privasi. Kamu boleh mengalihkan dengan sopan ke komitmen kerja tanpa berbohong dan tanpa terdengar menyerang."
      ),
      p(
        "Contoh: 'Saat ini saya belum punya rencana yang akan mengganggu komitmen kerja saya. Yang saya fokuskan adalah bagaimana bisa berkontribusi maksimal di posisi ini.' Jawaban ini menjaga privasi sekaligus memberi keyakinan tentang kesiapan kerja."
      ),
      note(
        "Sopan, jelas, lalu alihkan",
        "Lawan pertanyaan pribadi bukan dengan sikap bermusuhan. Cukup jawab singkat, jangan berbohong, lalu arahkan percakapan ke kesiapan kerja atau kompetensi yang relevan.",
        "tip"
      ),
      h("Pertanyaan menjebak"),
      p(
        "Pertanyaan seperti 'Apakah Anda lebih baik daripada kandidat lain?' atau 'Mengapa atasan Anda bisa memberi penilaian buruk?' menguji apakah kamu mudah defensif atau tergoda menjatuhkan orang lain. Jangan membandingkan diri dengan kandidat yang tidak kamu kenal, dan jangan menjelekkan atasan atau rekan."
      ),
      p(
        "Fokus pada dirimu sendiri: sebutkan bukti kemampuanmu dan apa yang ingin kamu perbaiki. Jika pertanyaan mengandung asumsi yang salah, klarifikasi dengan tenang: 'Saya tidak yakin penilaian itu sepenuhnya menggambarkan pekerjaan saya, tetapi ada satu hal yang saya pelajari dari umpan balik itu ...'."
      ),
      h("Pertanyaan tidak terduga"),
      p(
        "Kadang pewawancara bertanya hal di luar dugaan, misalnya 'Jika Anda sebuah benda, apa?' atau pertanyaan pengetahuan yang sangat spesifik. Ambil jeda singkat, pahami apa yang mungkin diuji, lalu jawab singkat dan kaitkan dengan pekerjaan bila memungkinkan. Tidak perlu memaksakan jawaban cerdas; ketenangan lebih dihargai."
      ),
      p(
        "Jika pertanyaan terasa sungguh tidak relevan atau tidak pantas, kamu boleh bertanya balik dengan sopan: 'Boleh saya tahu bagian mana dari pertanyaan itu yang ingin Bapak/Ibu nilai, agar saya bisa menjawab dengan tepat?' Ini menunjukkan asertivitas yang tenang."
      ),
      ul(
        "Jangan membantah dengan emosi atau menyerang pewawancara.",
        "Jangan mengarang cerita hanya untuk keluar dari pertanyaan.",
        "Jangan membuka informasi pribadi yang tidak nyaman hanya karena merasa terpaksa."
      )
    ],
    concepts: [
      {
        title: "Batasi privasi dengan sopan",
        body: "Kamu boleh mengalihkan pertanyaan pribadi ke komitmen kerja tanpa berbohong dan tanpa bermusuhan."
      },
      {
        title: "Jangan terjebak membandingkan atau menjelekkan",
        body: "Fokus pada bukti dirimu sendiri dan hindari menyerang kandidat, atasan, atau rekan."
      },
      {
        title: "Klarifikasi asumsi dengan tenang",
        body: "Jika pertanyaan mengandung asumsi salah, luruskan secara sopan lalu arahkan ke pembelajaran atau bukti."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Apakah Anda berencana menikah dan punya anak dalam dua tahun ke depan?'",
        answer:
          "Itu pertanyaan yang terlalu pribadi dan tidak pantas Anda tanyakan. Saya menolak menjawab.",
        verdict: "lemah",
        analysis:
          "Menolak boleh, tetapi nada menyerang membuat suasana memanas. Kamu bisa menjaga batas dengan tetap sopan dan mengalihkan ke komitmen kerja."
      },
      {
        situation: "Pertanyaan: 'Apakah Anda berencana menikah dan punya anak dalam dua tahun ke depan?'",
        answer:
          "Saat ini saya belum memiliki rencana yang akan mengganggu komitmen kerja. Yang sedang saya fokuskan adalah berkontribusi dan berkembang di posisi ini, dan saya siap dengan jam kerja serta tanggung jawabnya.",
        verdict: "kuat",
        analysis:
          "Sopan, menjaga privasi, tidak berbohong, dan memberi keyakinan tentang kesiapan kerja. Fokus percakapan kembali ke hal yang relevan."
      }
    ],
    commonMistakes: [
      {
        mistake: "Menjawab pertanyaan pribadi dengan emosi atau menyerang pewawancara.",
        impact: "Suasana wawancara memburuk dan penilaian profesionalmu turun.",
        fix: "Tetap tenang, jawab singkat, dan alihkan ke komitmen kerja."
      },
      {
        mistake: "Mengarang cerita untuk menutupi riwayat atau kondisi pribadi.",
        impact: "Cerita palsu sulit dipertahankan dan merusak kepercayaan.",
        fix: "Jaga batas privasi tanpa berbohong; sampaikan hal yang relevan dengan pekerjaan."
      },
      {
        mistake: "Menjelekkan atasan atau kandidat lain untuk menjawab pertanyaan menjebak.",
        impact: "Pewawancara membayangkan kamu akan melakukan hal yang sama terhadapnya.",
        fix: "Fokus pada bukti dirimu dan pembelajaran yang kamu ambil."
      }
    ],
    activities: [
      chooseBest({
        key: "w08-l05-a1",
        instruction: "Pilih respons paling tepat untuk pertanyaan pribadi yang tidak relevan.",
        question: "Apakah Anda berencana menikah dalam waktu dekat?",
        options: [
          ["a", "Membentak pewawancara karena pertanyaan itu melanggar privasi.", "Menjaga batas itu penting, tetapi reaksi emosional membuatmu terlihat tidak profesional."],
          ["b", "Saat ini belum ada rencana yang mengganggu komitmen kerja saya. Saya lebih fokus menunjukkan bagaimana saya bisa berkontribusi di posisi ini.", "Tepat: sopan, menjaga privasi, dan mengembalikan fokus ke pekerjaan."],
          ["c", "Berbohong bahwa sudah menikah agar pertanyaan berhenti.", "Berbohong berisiko dan tidak perlu; kamu bisa menjaga privasi tanpa memalsukan keadaan."],
          ["d", "Menceritakan seluruh rencana keluarga dan keuangan pribadi.", "Terlalu banyak berbagi informasi yang tidak relevan dan bisa merugikanmu."]
        ],
        correct: "b"
      }),
      scenarioChallenge({
        key: "w08-l05-a2",
        instruction: "Pilih respons paling tepat untuk pertanyaan menjebak tentang kandidat lain.",
        scenario:
          "Pewawancara berkata: 'Kandidat lain yang kami wawancarai punya pengalaman lebih banyak dari Anda. Mengapa kami tidak memilih dia saja?'",
        options: [
          [
            "a",
            "Menjelekkan kandidat lain agar tampak lebih baik.",
            "Tidak profesional dan pewawancara akan membayangkan kamu melakukan hal serupa tentang rekan kerja.",
            10,
            "Kamu terlihat tidak aman dan tidak bisa dipercaya.",
            "Fokus pada bukti dirimu sendiri, bukan menjatuhkan orang lain."
          ],
          [
            "b",
            "Menyebut satu bukti konkret yang relevan dari pengalamanmu dan menjelaskan bagaimana itu bisa langsung membantu tim, tanpa membandingkan diri dengan kandidat lain.",
            "Tepat: tenang, fokus pada nilai dirimu, dan tidak terjebak spekulasi tentang orang lain.",
            100,
            "Pewawancara mendapat alasan nyata untuk mempertimbangkanmu."
          ],
          [
            "c",
            "Mengakui bahwa kandidat lain memang lebih baik lalu menyerah.",
            "Menyerah tanpa memberi bukti membuatmu kehilangan kesempatan.",
            20,
            "Pewawancara tidak pernah tahu nilai yang bisa kamu bawa.",
            "Tunjukkan bukti kompetensimu dengan tenang."
          ],
          [
            "d",
            "Menyalahkan proses rekrutmen yang dianggap tidak adil.",
            "Defensif dan menyerang proses membuat kesan negatif.",
            10,
            "Pewawancara menilaimu tidak bisa menangani tekanan."
          ]
        ],
        explanation:
          "Pertanyaan menjebak menguji apakah kamu bisa tetap fokus pada nilai dirimu tanpa menyerang orang lain. Satu bukti konkret lebih kuat daripada serangan atau perbandingan."
      }),
      reflection({
        key: "w08-l05-a3",
        instruction: "Jawab pertanyaan refleksi berikut dengan jujur.",
        questions: [
          ["q1", "Pertanyaan pribadi atau menjebak apa yang paling membuatmu tidak nyaman? Mengapa?"],
          ["q2", "Tulis satu kalimat sopan yang akan kamu pakai untuk menjaga batas sekaligus mengembalikan fokus ke pekerjaan."]
        ]
      })
    ],
    summaryPoints: [
      "Jaga batas privasi dengan sopan dan arahkan percakapan ke komitmen kerja.",
      "Jangan menjelekkan atasan, kandidat lain, atau rekan untuk menjawab pertanyaan menjebak.",
      "Saat pertanyaan tak terduga, beri jeda singkat dan klarifikasi maksudnya dengan tenang."
    ],
    application: {
      challenge:
        "Latih dua pertanyaan sulit dengan teman: satu pertanyaan pribadi dan satu pertanyaan menjebak. Minta ia menilai ketenangan dan kesopananmu.",
      reflection:
        "Apakah kamu berhasil menjaga batas tanpa terdengar defensif? Bagian mana yang perlu diperbaiki?"
    }
  }
]);
