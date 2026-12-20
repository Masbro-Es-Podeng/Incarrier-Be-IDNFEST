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
  worldLessons
} from "../builders.js";

export const buildYourStoryLessons = worldLessons("build-your-story", [
  {
    title: "STAR bukan hafalan: kapan dan bagaimana dipakai",
    summary:
      "STAR adalah alat berpikir, bukan mantra. Pelajari kapan ia berguna, kapan tidak, dan bagaimana keempat bagiannya saling terhubung.",
    estimatedMinutes: 12,
    objectives: [
      "Menjelaskan fungsi tiap bagian STAR dan hubungannya.",
      "Mengenali pertanyaan yang cocok dijawab dengan STAR.",
      "Menghindari penggunaan STAR yang kaku dan berlebihan."
    ],
    materi: [
      p(
        "STAR adalah singkatan dari Situation, Task, Action, dan Result. Kedengarannya seperti hafalan, tetapi sebenarnya ia menjawab satu pertanyaan penting: bagaimana pengalamanmu mengubah sesuatu?"
      ),
      ol(
        "Situation: situasi atau latar yang membuat cerita ini relevan.",
        "Task: tugas, tanggung jawab, atau tantangan yang menjadi bagianmu.",
        "Action: tindakan spesifik yang kamu lakukan sendiri.",
        "Result: hasil yang bisa diamati, beserta pembelajaran bila relevan."
      ),
      p(
        "STAR paling berguna untuk pertanyaan perilaku, yaitu pertanyaan yang meminta cerita pengalaman. Untuk pertanyaan pengetahuan atau situasional, STAR tidak selalu cocok, kecuali jika kamu diminta contoh dari pengalaman."
      ),
      note(
        "Kunci yang sering terlupakan",
        "Pewawancara paling banyak menilai bagian Action dan Result. Situation dan Task hanya pengantar; jangan sampai menghabiskan separuh waktu cerita di bagian situasi.",
        "warning"
      ),
      h("Bukan naskah kaku"),
      p(
        "Cerita STAR yang bagus tidak terdengar seperti laporan keempat bagian. Kamu bisa memulai dengan situasi singkat, lalu langsung ke tindakan, dan menunjukkan hasil. Yang penting semua bagiannya hadir dan mudah dikenali."
      ),
      p(
        "Durasi ideal cerita STAR adalah 60 sampai 120 detik. Jika lebih panjang, biasanya situasi dan tugasnya terlalu bertele-tele, atau tindakanmu tidak selektif."
      ),
      tbl(
        ["Bagian", "Fungsi", "Porsi waktu wajar"],
        [
          ["Situation", "Memberi konteks singkat", "Sekitar 15 persen"],
          ["Task", "Menjelaskan tanggung jawabmu", "Sekitar 15 persen"],
          ["Action", "Menunjukkan tindakanmu sendiri", "Sekitar 45 persen"],
          ["Result", "Menyebut hasil dan pembelajaran", "Sekitar 25 persen"]
        ]
      )
    ],
    concepts: [
      {
        title: "STAR sebagai alat berpikir",
        body: "Gunakan untuk menyusun cerita pengalaman agar runtut dan relevan, bukan dihafal kata per kata."
      },
      {
        title: "Action dan Result adalah inti",
        body: "Bagian yang paling banyak dinilai adalah apa yang kamu lakukan dan apa yang berubah."
      },
      {
        title: "Gunakan saat pertanyaan meminta cerita",
        body: "STAR cocok untuk pertanyaan perilaku, bukan untuk semua jenis pertanyaan."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Ceritakan pengalaman saat Anda harus beradaptasi dengan perubahan mendadak.'",
        answer:
          "Saat magang di bagian operasional, sistem pencatatan kami diganti dari buku ke aplikasi hanya dalam tiga hari. Saya ditugaskan memasukkan ulang data dua bulan terakhir. Saya mencicil entri satu jam setiap pagi, menandai data yang meragukan, dan meminta bantuan rekan untuk memeriksa. Data selesai tepat waktu dengan sedikit kesalahan yang bisa langsung diperbaiki.",
        verdict: "kuat",
        analysis:
          "Keempat bagian STAR hadir secara alami. Porsi terbesar ada pada tindakan spesifik dan hasil yang jelas, bukan pada latar cerita."
      },
      {
        situation: "Pertanyaan: 'Ceritakan pengalaman saat Anda harus beradaptasi dengan perubahan mendadak.'",
        answer:
          "Waktu saya magang, kantornya lumayan nyaman. Saya berteman dengan semua orang di sana. Suasananya menyenangkan, makan siangnya enak, dan saya belajar banyak hal dari atasan yang baik. Pernah suatu kali ada perubahan sistem, tetapi saya tidak ingat detailnya.",
        verdict: "lemah",
        analysis:
          "Cerita penuh latar tanpa tindakan dan hasil. Pewawancara tidak mendapat bukti perilaku apa pun."
      }
    ],
    commonMistakes: [
      {
        mistake: "Menghabiskan waktu di Situation dan Task.",
        impact: "Waktu habis sebelum sampai ke tindakan dan hasil yang paling dinilai.",
        fix: "Batasi latar menjadi satu atau dua kalimat, lalu fokus ke Action."
      },
      {
        mistake: "Memakai STAR untuk semua pertanyaan.",
        impact: "Jawaban atas pertanyaan pengetahuan atau motivasi jadi tidak tepat sasaran.",
        fix: "Kenali jenis pertanyaan lebih dulu; gunakan STAR untuk pertanyaan perilaku."
      },
      {
        mistake: "Menghafal cerita kata per kata.",
        impact: "Jawaban terdengar kaku dan rapuh saat pewawancara bertanya lanjutan.",
        fix: "Hafalkan kerangka dan poin utama, bukan kalimat."
      }
    ],
    activities: [
      chooseBest({
        key: "w04-l01-a1",
        instruction: "Pilih pertanyaan yang paling cocok dijawab dengan STAR.",
        options: [
          ["a", "Apa definisi manajemen proyek menurut Anda?", "Pertanyaan pengetahuan, jadi membutuhkan penjelasan konsep, bukan cerita STAR."],
          ["b", "Bagaimana Anda akan menangani atasan yang memberi tenggat tidak realistis?", "Pertanyaan situasional, jadi kerangkanya rencana tindakan, bukan cerita STAR."],
          ["c", "Ceritakan pengalaman saat Anda harus menyelesaikan tugas dengan tenggat yang sangat ketat.", "Pertanyaan perilaku tentang pengalaman nyata, paling cocok dijawab dengan STAR."],
          ["d", "Apa yang memotivasi Anda?", "Pertanyaan motivasi, dijawab dengan alasan dan satu contoh singkat, bukan STAR lengkap."]
        ],
        correct: "c"
      }),
      buildAnswer({
        key: "w04-l01-a2",
        instruction: "Kelompokkan potongan cerita berikut ke dalam urutan STAR yang benar.",
        scenario:
          "Kandidat bercerita tentang pengalaman mengatasi penumpukan antrean saat pendaftaran kegiatan kampus.",
        parts: [
          ["a", "Saya membagi antrean menjadi tiga jalur, menempelkan petunjuk di depan pintu, dan meminta dua rekan bergiliran menjawab pertanyaan umum."],
          ["b", "Saat pendaftaran acara kampus, antrean peserta memanjang dan hampir mencapai area parkir."],
          ["c", "Waktu tunggu turun dari sekitar 30 menit menjadi 12 menit dan tidak ada peserta yang sampai meninggalkan antrean."],
          ["d", "Sebagai koordinator acara, saya bertanggung jawab memastikan pendaftaran selesai dalam dua jam."]
        ],
        order: ["b", "d", "a", "c"],
        explanation:
          "Urutan STAR: Situation (antrean memanjang), Task (tanggung jawab koordinator), Action (membagi jalur dan menempel petunjuk), Result (waktu tunggu turun)."
      }),
      compareAnswers({
        key: "w04-l01-a3",
        instruction: "Bandingkan dua jawaban STAR, lalu pilih yang lebih kuat.",
        question: "Ceritakan pengalaman saat Anda mengambil inisiatif.",
        criteria: [
          "Situasi dan tugas ringkas",
          "Tindakan jelas dan menunjukkan inisiatif",
          "Hasil terukur atau pembelajaran yang jelas"
        ],
        answers: [
          [
            "a",
            "Di organisasi, saya adalah anggota yang cukup aktif. Kami sering mengadakan acara. Suatu saat kami kesulitan mencari peserta, jadi saya dan teman-teman berusaha mempromosikan acara. Akhirnya cukup banyak yang datang.",
            "Analisis: lemah. Situasi terlalu umum, tindakan tidak spesifik, dan hasil tidak terukur."
          ],
          [
            "b",
            "Saat menjadi anggota divisi acara, pendaftaran peserta selalu hanya mendapat 20 orang padahal target 50. Saya mengusulkan satu sesi tanya jawab singkat di grup kelas dengan narasumber dari tim kami, lalu mengunggah rekamannya. Pendaftaran naik menjadi 47 orang dalam empat hari.",
            "Analisis: kuat. Situasi ringkas, tindakan spesifik adalah inisiatif, dan hasil terukur."
          ],
          [
            "c",
            "Saya sering mengambil inisiatif dalam banyak hal. Misalnya menyapu ruangan tanpa diminta dan membantu teman ketika kesulitan. Saya senang menjadi orang yang aktif.",
            "Analisis: kurang. Inisiatif sepele tanpa konteks dan tanpa hasil yang relevan."
          ]
        ],
        better: "b",
        explanation:
          "Jawaban terkuat menunjukkan inisiatif spesifik dengan latar ringkas dan hasil terukur. Cerita yang terlalu umum atau inisiatif yang remeh tidak memberi bukti perilaku."
      })
    ],
    summaryPoints: [
      "STAR membantu menyusun cerita pengalaman: Situation, Task, Action, Result.",
      "Porsi terbesar harus ada pada Action dan Result.",
      "Gunakan STAR hanya saat pertanyaan meminta cerita pengalaman."
    ],
    application: {
      challenge:
        "Pilih satu pengalaman nyata dan tulis kerangka STAR-nya dalam empat baris: satu baris untuk tiap bagian.",
      reflection:
        "Bagian mana yang selama ini paling banyak kamu bicarakan? Apakah porsinya sudah tepat?"
    }
  },

  {
    title: "Situation & Task: konteks yang cukup, bukan bertele-tele",
    summary:
      "Situasi dan tugas yang terlalu panjang membuat pewawancara bosan sebelum sampai ke inti. Pelajari cara menyusun latar singkat yang tetap memberi konteks penting.",
    estimatedMinutes: 11,
    objectives: [
      "Memilih detail situasi yang benar-benar diperlukan.",
      "Menjelaskan tugas pribadimu dengan jelas dalam satu kalimat.",
      "Menghindari latar yang mengaburkan peranmu."
    ],
    materi: [
      p(
        "Situation dan Task adalah pengantar cerita. Tugasnya memberi konteks secukupnya agar tindakanmu masuk akal. Jika bagian ini terlalu panjang, pewawancara akan menunggu kapan intinya dimulai."
      ),
      p(
        "Detail situasi yang perlu disebut biasanya hanya yang memengaruhi keputusanmu: ukuran masalah, tenggat, pihak yang terlibat, dan batasan penting."
      ),
      p(
        "Detail yang bisa dihilangkan antara lain nama teman, nama acara, cuaca, atau urutan kejadian yang tidak memengaruhi tindakanmu."
      ),
      h("Tiga pertanyaan penyaring"),
      ul(
        "Apakah detail ini memengaruhi tindakan atau keputusanmu?",
        "Apakah pewawancara perlu tahu ini untuk memahami hasilmu?",
        "Apakah detail ini bisa diganti dengan satu kata seperti 'proyek tim' atau 'saat puncak?'"
      ),
      note(
        "Satu kalimat tugas",
        "Task sebaiknya menyatakan peran dan tanggung jawabmu secara spesifik: 'saya bertanggung jawab ...' atau 'saya diminta ...'. Hindari kalimat pasif yang membuat peranmu kabur.",
        "tip"
      ),
      p(
        "Hati-hati dengan kata 'kami' di bagian tugas. Jika kamu menyebut 'kami harus menyelesaikan', pewawancara belum tahu apa bagianmu. Itu sebabnya setelah latar singkat, segera nyatakan tugasmu secara pribadi."
      ),
      p(
        "Jika ceritamu berasal dari pengalaman tim, sebutkan peranmu dengan jujur. Misalnya 'saya anggota tim yang menangani ...' lebih kredibel daripada mengesankan kamu memimpin segalanya."
      )
    ],
    concepts: [
      {
        title: "Latar secukupnya",
        body: "Sebut detail yang memengaruhi keputusan dan hasil, bukan semua kejadian."
      },
      {
        title: "Tugas pribadi",
        body: "Nyatakan peran dan tanggung jawabmu dalam satu kalimat yang jelas."
      },
      {
        title: "Hindari kalimat pasif",
        body: "Kalimat pasif menyembunyikan siapa yang bertindak dan membuat peranmu kabur."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Ceritakan pengalaman Anda menghadapi kekurangan sumber daya.'",
        answer:
          "Waktu itu kami mengadakan acara tahunan organisasi. Panitianya ada 20 orang dari tiga angkatan. Kami rapat setiap minggu mulai dua bulan sebelum acara. Pada minggu ketiga, ada masalah dengan konsumsi. Saya diberi tahu oleh ketua panitia bahwa anggaran konsumsi harus dipotong...",
        verdict: "lemah",
        analysis:
          "Terlalu banyak detail tidak relevan: jumlah panitia, angkatan, ritme rapat. Inti tugas dan tindakan belum dimulai saat cerita sudah panjang."
      },
      {
        situation: "Pertanyaan: 'Ceritakan pengalaman Anda menghadapi kekurangan sumber daya.'",
        answer:
          "Tiga hari sebelum acara tahunan, anggaran konsumsi kami dipotong 30 persen. Saya ditugaskan menyesuaikan kebutuhan konsumsi untuk 200 peserta tanpa mengurangi jumlah porsi. Saya menghubungi dua pemasok lokal, meminta penawaran paket sederhana, lalu menyusun ulang menu dengan pilihan yang lebih hemat tetapi tetap layak.",
        verdict: "kuat",
        analysis:
          "Situasi singkat namun memuat detail penting: tenggat tiga hari, pemotongan 30 persen, 200 peserta. Tugas jelas dan pribadi. Cerita langsung masuk ke tindakan."
      }
    ],
    commonMistakes: [
      {
        mistake: "Menyebut nama dan detail yang tidak relevan.",
        impact: "Pewawancara kehilangan fokus dan waktu terbuang.",
        fix: "Ganti nama dengan peran, misalnya 'ketua tim' atau 'satu rekan'."
      },
      {
        mistake: "Memakai kalimat pasif di bagian tugas.",
        impact: "Peranmu terlihat kabur dan tindakanmu tidak jelas milik siapa.",
        fix: "Gunakan kalimat aktif: 'saya bertanggung jawab...' atau 'saya diminta...'."
      },
      {
        mistake: "Menyamarkan peran tim sebagai peran pribadi.",
        impact: "Pertanyaan lanjutan akan membongkar klaim dan merusak kepercayaan.",
        fix: "Jujur menyebut posisimu, lalu tonjolkan kontribusi nyatamu."
      }
    ],
    activities: [
      spotMistake({
        key: "w04-l02-a1",
        instruction: "Tandai semua bagian situasi berikut yang sebaiknya dihilangkan.",
        scenario:
          "Kandidat memulai cerita: 'Pada hari Senin tanggal 12 Mei, cuaca sangat panas. Saya bersama tiga teman bernama Andi, Budi, dan Citra, yang semuanya teman SMA saya, ditugaskan menyiapkan presentasi untuk klien. Klien kami adalah perusahaan manufaktur yang sudah lama bekerja sama...'",
        options: [
          ["a", "Hari dan tanggal spesifik.", "Benar. Tanggal tidak memengaruhi tindakan atau hasil."],
          ["b", "Cuaca saat itu.", "Benar. Detail ini tidak relevan untuk memahami tindakanmu."],
          ["c", "Nama teman-teman.", "Benar. Cukup sebut 'tiga rekan' tanpa nama."],
          ["d", "Tugas menyiapkan presentasi untuk klien.", "Salah. Ini detail penting yang mengatur konteks."],
          ["e", "Klien adalah perusahaan manufaktur.", "Salah. Konteks klien membantu memahami jenis presentasi yang dibutuhkan."]
        ],
        correct: ["a", "b", "c"]
      }),
      chooseBest({
        key: "w04-l02-a2",
        instruction: "Pilih rumusan tugas yang paling jelas untuk cerita tentang penundaan proyek.",
        scenario:
          "Kamu adalah anggota tim proyek yang diminta menyelamatkan jadwal yang tertunda dua minggu.",
        options: [
          ["a", "Kami harus menyelesaikan proyek tepat waktu.", "'Kami' membuat peranmu tidak jelas dan hasilnya terdengar seperti kewajiban bersama."],
          ["b", "Saya diberi tugas menyusun ulang jadwal dan memeriksa bagian yang paling berisiko tertunda.", "Jelas, pribadi, dan spesifik tentang tanggung jawabmu."],
          ["c", "Proyeknya tertunda dua minggu.", "Itu situasi, bukan tugas. Tanggung jawabmu belum disebutkan."],
          ["d", "Semua orang sibuk dan panik.", "Tanggapan situasional yang tidak menyatakan peranmu."]
        ],
        correct: "b"
      }),
      reflection({
        key: "w04-l02-a3",
        instruction: "Jawab pertanyaan refleksi berikut.",
        questions: [
          ["q1", "Tulis ulang latar cerita pengalamanmu menjadi maksimal dua kalimat: situasi dan tugasmu."],
          ["q2", "Detail apa yang biasa kamu sebut tetapi ternyata tidak memengaruhi tindakan atau hasil?"]
        ]
      })
    ],
    summaryPoints: [
      "Situation dan Task hanya pengantar; cukupkan agar tindakanmu masuk akal.",
      "Saring detail dengan pertanyaan: apakah ini memengaruhi keputusan atau hasil?",
      "Nyatakan tugasmu dengan kalimat aktif dan pribadi."
    ],
    application: {
      challenge:
        "Ambil satu cerita dan potong bagian situasinya menjadi dua kalimat saja. Bandingkan sebelum dan sesudah.",
      reflection:
        "Setelah dipotong, apakah ceritanya masih jelas? Detail apa yang ternyata tidak diperlukan?"
    }
  },

  {
    title: "Action: kontribusi pribadi yang spesifik",
    summary:
      "Bagian Action menentukan apakah ceritamu terdengar sebagai pengalamanmu atau hanya cerita tim. Pelajari cara menjelaskan tindakan spesifik yang menunjukkan cara kerjamu.",
    estimatedMinutes: 13,
    objectives: [
      "Menjelaskan tindakan dengan kata kerja spesifik dan terukur.",
      "Membedakan kontribusi pribadi dari kontribusi tim.",
      "Memilih dua sampai empat tindakan penting, bukan daftar semua hal."
    ],
    materi: [
      p(
        "Action adalah jantung cerita. Pewawancara ingin tahu apa yang kamu lakukan, bagaimana kamu memutuskannya, dan bagaimana cara kerjamu terlihat dalam tindakan tersebut."
      ),
      p(
        "Kesalahan paling umum adalah berbicara dengan 'kami' sepanjang cerita. Pewawancara jadi tidak tahu bagian mana yang benar-benar kamu kerjakan, atau kamu terlihat mencoba mengambil kredit keberhasilan tim."
      ),
      p(
        "Sebutkan peran tim secara jujur, lalu fokuskan cerita pada bagianmu. 'Kami bekerja dalam tim lima orang. Bagian saya adalah ...' adalah pembuka yang jujur dan jelas."
      ),
      h("Ciri Action yang kuat"),
      ul(
        "Memakai kata kerja tindakan: menyusun, menghubungi, membandingkan, mengusulkan, memeriksa.",
        "Menunjukkan urutan atau alasan di balik tindakan, bukan hanya daftar.",
        "Menyertakan ukuran bila ada: jumlah, tenggat, porsi, atau jumlah percobaan."
      ),
      note(
        "Bukan daftar belanja",
        "Pilih dua sampai empat tindakan paling penting, lalu jelaskan mengapa itu yang kamu pilih. Daftar Panjang tindakan membuat ceritamu terdengar seperti laporan tanpa penilaian.",
        "tip"
      ),
      p(
        "Jika kamu mengambil keputusan di tengah jalan, sebutkan pertimbangannya. Misalnya, 'saya memilih menghubungi pemasok yang lebih dekat dulu karena waktu pengiriman lebih bisa diandalkan.' Ini menunjukkan cara berpikirmu, bukan hanya apa yang kamu lakukan."
      ),
      p(
        "Untuk pekerjaan yang hasil kerjanya bukan angka, kamu tetap bisa menunjukkan tindakan spesifik lewat perubahan perilaku atau proses, misalnya 'sejak itu rekan mulai memakai format catatan yang sama'."
      )
    ],
    concepts: [
      {
        title: "Saya, bukan kami",
        body: "Sebut kontribusi tim secara jujur, tetapi fokuskan Action pada apa yang kamu lakukan sendiri."
      },
      {
        title: "Kata kerja dan alasan",
        body: "Tindakan konkret disertai pertimbangan di baliknya menunjukkan cara kerjamu."
      },
      {
        title: "Dua sampai empat tindakan",
        body: "Pilih tindakan yang paling penting dan jelaskan, bukan mendaftar semuanya."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Ceritakan pengalaman Anda menyelesaikan masalah dalam tim.'",
        answer:
          "Waktu itu kami kesulitan menyelesaikan laporan karena datanya tidak lengkap. Kami lalu rapat dan membagi tugas. Akhirnya kami bisa menyelesaikannya tepat waktu.",
        verdict: "lemah",
        analysis:
          "Semua tindakan memakai 'kami', tanpa spesifik apa yang kandidat lakukan. Pewawancara tidak bisa menilai kontribusi pribadinya."
      },
      {
        situation: "Pertanyaan: 'Ceritakan pengalaman Anda menyelesaikan masalah dalam tim.'",
        answer:
          "Data dari dua divisi tidak cocok sehingga laporan tertunda. Saya memeriksa ulang daftar angka selama sehari dan menemukan sumber selisihnya di pencatatan retur. Saya lalu menyiapkan perbandingan dua versi data dan menunjukkannya ke tim untuk memastikan angka yang dipakai. Setelah itu saya mengusulkan daftar periksa lima poin yang dipakai sebelum laporan dikirim.",
        verdict: "kuat",
        analysis:
          "Tindakan spesifik milik kandidat: memeriksa, menemukan sumber, menyiapkan perbandingan, mengusulkan daftar periksa. Ada urutan yang jelas dan inisiatif untuk mencegah masalah terulang."
      }
    ],
    commonMistakes: [
      {
        mistake: "Bercerita dengan 'kami' sepanjang waktu.",
        impact: "Kontribusi pribadimu tidak terlihat.",
        fix: "Sebut peran tim sekali, lalu gunakan 'saya' untuk bagian yang kamu kerjakan."
      },
      {
        mistake: "Mendaftar semua tindakan yang dilakukan.",
        impact: "Cerita panjang tanpa fokus dan tidak menunjukkan prioritas.",
        fix: "Pilih dua sampai empat tindakan penting dan jelaskan pertimbangannya."
      },
      {
        mistake: "Mengambil kredit seluruh tim.",
        impact: "Pertanyaan lanjutan membongkar klaim dan merusak kepercayaan.",
        fix: "Jujur tentang peranmu; kredibilitas lebih penting daripada kesan hebat."
      }
    ],
    activities: [
      chooseBest({
        key: "w04-l03-a1",
        instruction: "Pilih versi Action yang paling kuat untuk cerita tentang kandidat yang mengatasi keterlambatan pengiriman.",
        scenario:
          "Kandidat adalah anggota tim logistik. Pengiriman ke cabang tertunda karena data alamat tidak lengkap.",
        options: [
          ["a", "Kami langsung menyelesaikan masalah pengiriman bersama-sama.", "Terlalu umum dan memakai 'kami' sehingga kontribusi pribadinya tidak terlihat."],
          ["b", "Saya menelepon lima cabang untuk memastikan alamat, membuat daftar alamat tervalidasi, dan mengusulkan format baru agar alamat wajib dicek sebelum pengiriman.", "Spesifik, terukur, menunjukkan inisiatif, dan memuat pencegahan."],
          ["c", "Saya merasa masalah ini penting dan berusaha keras agar cepat selesai.", "Berisi pernyataan sikap tanpa tindakan nyata."],
          ["d", "Akhirnya pengiriman berhasil sampai ke semua cabang.", "Itu hasil, bukan tindakan; pembaca tetap tidak tahu apa yang kandidat lakukan."]
        ],
        correct: "b"
      }),
      spotMistake({
        key: "w04-l03-a2",
        instruction: "Tandai semua masalah pada bagian Action berikut.",
        scenario:
          "Kandidat bercerita: 'Kami semua bekerja sangat keras. Kami melakukan banyak hal untuk menyelesaikan masalah itu. Kami rapat setiap hari dan akhirnya masalah selesai'.",
        options: [
          ["a", "Memakai 'kami' sehingga kontribusi pribadi tidak jelas.", "Benar. Tidak ada bagian yang menyebut apa yang kandidat lakukan sendiri."],
          ["b", "Tindakan disebut terlalu umum seperti 'banyak hal'.", "Benar. Pembaca tidak bisa membayangkan tindakan nyata."],
          ["c", "Tidak menjelaskan pertimbangan di balik tindakan.", "Benar. Tidak ada alasan mengapa langkah tersebut diambil."],
          ["d", "Menyebut rapat setiap hari.", "Salah. Rapat setiap hari adalah tindakan spesifik yang disebutkan, bukan masalahnya."],
          ["e", "Tidak ada hasil yang jelas.", "Benar. 'Masalah selesai' terlalu kabur untuk menggambarkan hasil."]
        ],
        correct: ["a", "b", "c", "e"]
      }),
      buildAnswer({
        key: "w04-l03-a3",
        instruction: "Susun tindakan berikut menjadi urutan Action yang logis.",
        scenario:
          "Kandidat diminta menangani keluhan pelanggan yang belum dijawab selama tiga hari. Ia bekerja di meja layanan pelanggan.",
        parts: [
          ["a", "Saya lalu menyusun balasan yang menjelaskan perbaikan dan meminta maaf secara tulus."],
          ["b", "Saya memeriksa daftar keluhan dan menemukan delapan pesan belum dijawab karena pergantian jam kerja."],
          ["c", "Saya mengusulkan papan status agar setiap pesan terlihat sudah ditangani atau belum."],
          ["d", "Saya mengelompokkan keluhan berdasarkan masalah, lalu mencari jawaban resmi untuk masing-masing."]
        ],
        order: ["b", "d", "a", "c"],
        explanation:
          "Action yang logis dimulai dari pemeriksaan data, lalu mengelompokkan masalah, menyusun balasan, dan terakhir mengusulkan pencegahan. Menyebut pencegahan di akhir menunjukkan inisiatif."
      })
    ],
    summaryPoints: [
      "Action harus menunjukkan kontribusi pribadimu, bukan hanya kegiatan tim.",
      "Gunakan kata kerja spesifik, urutan, dan alasan di balik tindakan.",
      "Pilih dua sampai empat tindakan penting dan hindari daftar panjang."
    ],
    application: {
      challenge:
        "Ambil cerita STAR-mu, lalu periksa bagian Action: berapa banyak 'kami' muncul? Ubah menjadi 'saya' untuk bagian yang benar-benar kamu kerjakan.",
      reflection:
        "Apakah kamu bisa menjelaskan alasan di balik tindakanmu? Jika tidak, coba ingat apa yang sedang kamu pikirkan saat itu."
    }
  },

  {
    title: "Result: hasil terukur dan pembelajaran",
    summary:
      "Tanpa Result, cerita STAR terasa menggantung. Pelajari cara menunjukkan hasil yang dapat diamati, termasuk saat hasilnya berupa pembelajaran.",
    estimatedMinutes: 12,
    objectives: [
      "Menyampaikan hasil dengan ukuran yang tersedia dan jujur.",
      "Mengakui hasil yang tidak sepenuhnya berhasil tanpa merusak cerita.",
      "Menambahkan pembelajaran yang relevan dengan posisi."
    ],
    materi: [
      p(
        "Result menjawab pertanyaan pewawancara: apa yang berubah karena tindakanmu? Jika bagian ini kosong, ceritamu hanya berisi proses tanpa bukti dampak."
      ),
      p(
        "Hasil tidak selalu berupa angka. Hasil bisa berupa perubahan proses, waktu yang dihemat, keluhan yang berkurang, keputusan yang lebih cepat, atau pembelajaran yang membuatmu bekerja berbeda."
      ),
      p(
        "Jika kamu punya angka, gunakan angka yang jujur. Jangan membulatkan ke atas atau mengklaim yang bukan hasil tindakanmu. 'Sekitar' jauh lebih dipercaya daripada angka yang terasa dikarang."
      ),
      note(
        "Hasil tidak harus sempurna",
        "Tidak semua cerita berakhir seperti harapan. Menjelaskan hasil yang kurang baik beserta pembelajaran dan perbaikan yang kamu lakukan justru menunjukkan kejujuran dan kemampuan belajar.",
        "tip"
      ),
      h("Cara menunjukkan hasil tanpa angka"),
      ul(
        "Bandingkan sebelum dan sesudah: 'sebelumnya laporan selesai dua hari setelah tenggat, setelahnya tepat waktu tiga bulan berturut-turut'.",
        "Sebutkan pengakuan orang lain: 'atasan memakai format laporan saya untuk tim lain'.",
        "Sebutkan perubahan perilaku: 'rekan mulai memakai daftar periksa yang sama'.",
        "Sebutkan pembelajaran: 'sejak itu saya selalu mengonfirmasi ulang data sebelum mengolahnya'."
      ),
      p(
        "Setelah hasil, satu kalimat pembelajaran dapat memperkuat ceritamu, terutama jika cerita tentang kegagalan atau tantangan. Pembelajaran harus spesifik dan terkait dengan tindakan, misalnya 'saya belajar bahwa asumsi awal saya tentang kesulitan teknis ternyata salah dan perlu diverifikasi lebih dulu'."
      ),
      p(
        "Hindari menutup cerita dengan kalimat kosong seperti 'dan akhirnya semuanya berjalan lancar'. Ganti dengan bukti yang lebih spesifik, walaupun kecil."
      )
    ],
    concepts: [
      {
        title: "Hasil = perubahan",
        body: "Tunjukkan apa yang berubah karena tindakanmu, bisa berupa angka, proses, atau perilaku."
      },
      {
        title: "Jujur pada ukuran",
        body: "Gunakan angka yang tersedia apa adanya, termasuk kata 'sekitar', dan akui keterbatasan data."
      },
      {
        title: "Pembelajaran spesifik",
        body: "Jika cerita tentang kegagalan, tutup dengan pembelajaran yang konkret dan mengubah caramu bekerja."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Ceritakan kegagalan terbesar Anda.'",
        answer:
          "Saya pernah gagal menyelesaikan proyek tepat waktu karena salah memperkirakan waktu. Setelah itu saya lebih berhati-hati dalam membuat jadwal dan proyek berikutnya selesai tepat waktu.",
        verdict: "bisa-diperbaiki",
        analysis:
          "Sudah ada unsur kegagalan dan pembelajaran, tetapi sangat umum. Tidak jelas proyek apa, seberapa besar dampaknya, atau apa yang berubah secara spesifik."
      },
      {
        situation: "Pertanyaan: 'Ceritakan kegagalan terbesar Anda.'",
        answer:
          "Saya ditugaskan membuat laporan besar dan saya memperkirakan selesai dalam tiga hari. Ternyata data dari dua divisi harus direkonsiliasi lebih dulu sehingga laporan terlambat satu hari. Saya memberi tahu atasan begitu sadar akan terlambat, lalu meminta bantuan untuk rekonsiliasi. Sejak itu saya selalu memeriksa kualitas data sebelum menetapkan tenggat, dan laporan berikutnya selesai tepat waktu.",
        verdict: "kuat",
        analysis:
          "Hasil jujur (terlambat satu hari), tindakan memperbaiki situasi, dan pembelajaran yang spesifik serta mengubah cara kerja. Kewajaran angka membuat cerita lebih dipercaya."
      }
    ],
    commonMistakes: [
      {
        mistake: "Cerita berhenti sebelum hasil.",
        impact: "Pewawancara tidak tahu dampak tindakanmu dan cerita terasa menggantung.",
        fix: "Selalu tutup dengan perubahan yang bisa diamati, walau kecil."
      },
      {
        mistake: "Mengarang angka agar terdengar meyakinkan.",
        impact: "Pertanyaan lanjutan membongkar cerita dan kredibilitasmu rusak.",
        fix: "Gunakan angka yang kamu ketahui, atau ganti dengan bukti lain seperti perubahan proses."
      },
      {
        mistake: "Menyembunyikan kegagalan.",
        impact: "Cerita tidak realistis dan pertanyaan lanjutan justru mengungkapnya.",
        fix: "Akui kegagalan dengan jujur, tunjukkan tindakan perbaikan dan pembelajaran."
      }
    ],
    activities: [
      compareAnswers({
        key: "w04-l04-a1",
        instruction: "Bandingkan dua jawaban tentang kegagalan, lalu pilih yang lebih kuat.",
        question: "Ceritakan kegagalan yang pernah Anda alami.",
        criteria: [
          "Mengakui kegagalan dengan jujur",
          "Menunjukkan tindakan perbaikan",
          "Ada pembelajaran spesifik"
        ],
        answers: [
          [
            "a",
            "Saya pernah salah mencetak brosur untuk acara. Saya langsung mencetak ulang dan meminta maaf. Sejak itu saya lebih teliti.",
            "Analisis: cukup baik, tetapi pembelajaran terlalu umum ('lebih teliti') dan dampak kesalahannya tidak dijelaskan."
          ],
          [
            "b",
            "Saya tidak pernah mengalami kegagalan besar. Semua yang saya kerjakan selalu berjalan sesuai rencana.",
            "Analisis: lemah. Tidak realistis dan menghindari pertanyaan."
          ],
          [
            "c",
            "Saat menjadi panitia acara, saya lupa memastikan ketersediaan proyektor di ruang utama sehingga sesi pembukaan tertunda 15 menit. Saya langsung menghubungi ruang lain dan memindahkan sesi, lalu membuat daftar periksa peralatan untuk acara berikutnya. Daftar itu dipakai tim dan tidak ada lagi kejadian serupa.",
            "Analisis: kuat. Mengakui kesalahan konkret, memperbaiki segera, dan menghasilkan pembelajaran yang berdampak."
          ]
        ],
        better: "c",
        explanation:
          "Jawaban terkuat mengakui kesalahan spesifik, menunjukkan tindakan perbaikan segera, dan pembelajaran yang mengubah proses sehingga tidak terulang."
      }),
      chooseBest({
        key: "w04-l04-a2",
        instruction: "Pilih Result yang paling kuat untuk cerita tentang perbaikan proses pengarsipan.",
        scenario: "Kandidat merapikan arsip dokumen yang sebelumnya sulit dicari.",
        options: [
          ["a", "Setelah itu arsip menjadi lebih rapi dan semua orang senang.", "Kosong, tanpa ukuran atau bukti perubahan."],
          ["b", "Waktu pencarian dokumen yang sebelumnya sekitar 15 menit turun menjadi kurang dari 5 menit, dan tiga rekan mulai memakai format penamaan yang sama.", "Kuat. Ada ukuran waktu yang jelas dan bukti perubahan perilaku rekan."],
          ["c", "Saya merasa sangat puas dengan hasil pekerjaan saya.", "Perasaan pribadi bukan bukti hasil."],
          ["d", "Arsip sekarang ada di lemari yang berbeda.", "Hanya perubahan fisik tanpa manfaat yang jelas."]
        ],
        correct: "b"
      }),
      independentPractice({
        key: "w04-l04-a3",
        instruction: "Tulis cerita STAR lengkap tentang satu pengalaman yang membanggakan, termasuk Result yang jujur.",
        scenario: "Gunakan pengalaman nyata. Jika tidak ada angka, gunakan sebelum-sesudah, pengakuan orang lain, atau perubahan perilaku.",
        guide: [
          "Situation: satu kalimat konteks.",
          "Task: satu kalimat tanggung jawab pribadimu.",
          "Action: dua sampai empat tindakan spesifik dengan 'saya'.",
          "Result: perubahan yang bisa diamati, dengan ukuran bila ada.",
          "Tutup dengan pembelajaran singkat bila relevan."
        ],
        rubric: [
          ["Latar ringkas", "Situation dan Task tidak lebih dari sepertiga cerita."],
          ["Action milik sendiri", "Ada tindakan pribadi yang spesifik."],
          ["Result jelas", "Ada hasil yang bisa diamati atau diukur."],
          ["Jujur", "Tidak melebih-lebihkan atau mengarang angka."]
        ],
        modelAnswer:
          "Saat magang di koperasi, pencatatan keanggotaan masih dilakukan di buku sehingga data lama sulit dicari. Saya ditugaskan merapikan data anggota. Saya mengelompokkan data per tahun, membuat format penamaan file, dan memindahkan catatan tiga tahun terakhir ke tabel. Setelah itu waktu mencari data anggota turun dari sekitar 15 menit menjadi di bawah 5 menit, dan rekan saya mulai memakai format yang sama. Saya belajar bahwa pekerjaan yang rapi di awal sangat menghemat waktu tim.",
        minChars: 200
      })
    ],
    summaryPoints: [
      "Result menjawab apa yang berubah; tanpa itu cerita STAR terasa menggantung.",
      "Hasil bisa berupa angka, perubahan proses, atau pengakuan orang lain, yang penting jujur.",
      "Cerita kegagalan yang disertai perbaikan dan pembelajaran spesifik justru kuat."
    ],
    application: {
      challenge:
        "Tambah satu baris Result yang jujur pada kerangka STAR-mu. Jika tidak ada angka, cari bukti perubahan perilaku atau proses.",
      reflection:
        "Jika pewawancara bertanya 'bagaimana Anda tahu itu berhasil?', apakah kamu punya jawabannya?"
    }
  },

  {
    title: "Menghindari cerita generik dan memilih bukti yang tepat",
    summary:
      "Struktur STAR saja tidak cukup jika ceritanya terasa umum. Pelajari cara memilih cerita yang paling relevan dan membuatnya terasa nyata.",
    estimatedMinutes: 12,
    objectives: [
      "Memilih cerita dari pengalaman yang paling relevan dengan pertanyaan.",
      "Membedakan cerita generik dan cerita yang khas.",
      "Menambahkan detail konkret tanpa membuat cerita bertele-tele."
    ],
    materi: [
      p(
        "Dua kandidat bisa memakai struktur STAR yang sama, tetapi hasilnya berbeda jauh. Pembeda utamanya adalah apakah cerita itu terasa nyata dan relevan dengan pertanyaan."
      ),
      p(
        "Cerita generik biasanya memiliki ciri: situasinya bisa terjadi di mana saja, tindakannya berupa usaha umum, dan hasilnya berupa perasaan. Cerita yang khas memuat detail yang hanya bisa diceritakan oleh orang yang benar-benar mengalaminya."
      ),
      h("Memilih cerita yang tepat"),
      ul(
        "Baca pertanyaan dengan cermat: kemampuan apa yang sedang diuji? Kepemimpinan, kerja sama, mengatasi hambatan, atau ketelitian?",
        "Pilih cerita di mana kamu memegang peran yang relevan, bukan sekadar ikut terlibat.",
        "Siapkan tiga sampai lima cerita inti yang bisa dipakai untuk berbagai pertanyaan dengan penekanan berbeda."
      ),
      p(
        "Jika memiliki banyak cerita, pilih yang paling dekat dengan jenis pekerjaan yang dilamar. Cerita tentang proyek kuliah bisa sangat relevan untuk posisi entry-level bila menunjukkan cara berpikir dan tindakan yang sesuai."
      ),
      note(
        "Detail yang menghidupkan cerita",
        "Detail konkret seperti jumlah orang, batas waktu, atau keputusan sulit membuat cerita terasa nyata. Pilih detail yang mendukung inti cerita, bukan yang sekadar menarik.",
        "tip"
      ),
      p(
        "Untuk pengalaman yang terasa kecil, jangan meremehkan diri sendiri. Cerita mengelola tugas kelompok atau membantu usaha keluarga bisa menunjukkan inisiatif dan tanggung jawab jika diceritakan dengan detail spesifik."
      ),
      p(
        "Sebaliknya, hindari membesar-besarkan peran. Pewawancara terlatih bisa membedakan pemimpin tim yang sebenarnya dari anggota yang menggambarkan dirinya sebagai pemimpin."
      )
    ],
    concepts: [
      {
        title: "Relevansi cerita",
        body: "Pilih cerita yang menguji kemampuan yang sedang ditanyakan dan paling dekat dengan pekerjaan incaran."
      },
      {
        title: "Cerita inti",
        body: "Siapkan beberapa cerita kunci yang bisa dipakai ulang dengan penekanan berbeda."
      },
      {
        title: "Detail konkret",
        body: "Detail kecil yang spesifik membuat cerita terasa nyata tanpa harus bertele-tele."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Ceritakan pengalaman Anda bekerja sama dalam tim.'",
        answer:
          "Saya pernah bekerja dalam tim untuk tugas kuliah. Kami membagi tugas dan berdiskusi setiap minggu. Walaupun ada perbedaan pendapat, kami bisa menyelesaikannya dan mendapat nilai yang baik.",
        verdict: "lemah",
        analysis:
          "Cerita ini bisa diceritakan siapa saja. Tidak ada peran spesifik, tindakan konkret, atau hasil yang jelas."
      },
      {
        situation: "Pertanyaan: 'Ceritakan pengalaman Anda bekerja sama dalam tim.'",
        answer:
          "Dalam proyek penelitian pasar, lima orang tim kami punya jadwal yang sulit cocok. Saya mengusulkan platform catatan bersama dan pertemuan 15 menit setiap Jumat. Saat dua anggota berbeda pendapat soal metode survei, saya meminta keduanya menulis kelebihan dan kekurangan masing-masing, lalu kami memilih bersama berdasarkan tenggat. Proyek selesai dua hari lebih awal dari rencana.",
        verdict: "kuat",
        analysis:
          "Cerita terasa khas: jumlah tim, jadwal sulit, usulan spesifik, cara menyelesaikan perbedaan, dan hasil. Semua bagian mendukung tema kerja sama."
      }
    ],
    commonMistakes: [
      {
        mistake: "Menceritakan pengalaman yang tidak relevan dengan pertanyaan.",
        impact: "Pewawancara tidak mendapat bukti untuk kemampuan yang ditanyakan.",
        fix: "Tentukan kemampuan yang diuji lebih dulu, baru pilih cerita yang paling dekat."
      },
      {
        mistake: "Meremehkan pengalaman kecil.",
        impact: "Kehilangan cerita yang sebenarnya bisa menunjukkan inisiatif dan tanggung jawab.",
        fix: "Gali detail pengalaman kecil: peran apa, tindakan apa, apa hasilnya."
      },
      {
        mistake: "Membesar-besarkan peran.",
        impact: "Pertanyaan lanjutan mengungkap ketidaksesuaian dan kredibilitas turun.",
        fix: "Jujur tentang peran, lalu tonjolkan kontribusi nyata."
      }
    ],
    activities: [
      chooseBest({
        key: "w04-l05-a1",
        instruction: "Pilih cerita yang paling relevan untuk pertanyaan 'ceritakan saat Anda memimpin orang lain'.",
        question: "Ceritakan pengalaman saat Anda memimpin orang lain.",
        options: [
          ["a", "Saya pernah menjadi bendahara organisasi dan mengelola anggaran kegiatan.", "Relevan dengan keuangan dan tanggung jawab, tetapi bukan tentang memimpin orang."],
          ["b", "Saya menjadi koordinator tim lima orang untuk proyek media sosial kampus, membagi peran, dan mengatur jadwal hingga konten terbit konsisten selama dua bulan.", "Paling relevan: ada posisi memimpin, jumlah orang, tindakan, dan hasil yang bisa diukur."],
          ["c", "Saya sering membantu teman yang kesulitan memahami pelajaran.", "Membantu belajar bukan menunjukkan kepemimpinan dalam arti mengelola orang lain."],
          ["d", "Saya pernah ikut kepanitiaan acara sebagai anggota divisi logistik.", "Peran anggota tidak menunjukkan kepemimpinan secara langsung."]
        ],
        correct: "b"
      }),
      scenarioChallenge({
        key: "w04-l05-a2",
        instruction: "Pilih respons yang paling tepat saat jawabanmu dianggap terlalu umum.",
        scenario:
          "Kamu baru saja menceritakan pengalaman kerja tim, lalu pewawancara berkata: 'Bisa Anda beri contoh yang lebih spesifik? Cerita tadi masih terlalu umum.'",
        options: [
          [
            "a",
            "Mengulang cerita yang sama dengan kata-kata yang lebih panjang.",
            "Mengulang tanpa detail baru tidak menjawab permintaan pewawancara.",
            10,
            "Pewawancara menganggapmu tidak bisa memberi bukti.",
            "Berikan detail spesifik yang baru, bukan pengulangan."
          ],
          [
            "b",
            "Memilih satu momen dari cerita tadi, lalu menjelaskan peranmu, keputusan yang kamu ambil, dan hasilnya secara konkret.",
            "Tepat. Menggali lebih dalam pada satu momen adalah cara terbaik menjawab permintaan spesifik.",
            100,
            "Pewawancara mendapat gambaran nyata dan menilai tinggi ketelitianmu.",
            "Satu momen spesifik lebih bernilai daripada cerita baru yang masih umum."
          ],
          [
            "c",
            "Mengganti dengan cerita lain yang lebih umum tetapi berbeda.",
            "Tidak menjawab permintaan spesifik, hanya memindahkan masalah.",
            20,
            "Pewawancara tetap tidak mendapat bukti yang meyakinkan.",
            "Gali detail dari cerita yang sudah ada."
          ],
          [
            "d",
            "Mengatakan bahwa cerita itu sudah yang paling spesifik yang kamu miliki.",
            "Menyerah terlalu cepat; hampir semua pengalaman punya detail lebih spesifik.",
            10,
            "Pewawancara kehilangan kesempatan menilai kemampuanmu.",
            "Coba ingat detail peran, keputusan, dan hasil."
          ]
        ],
        explanation:
          "Permintaan untuk lebih spesifik adalah kesempatan menunjukkan bukti. Gali satu momen dari cerita: peranmu, keputusanmu, dan hasilnya. Jangan mengganti cerita atau mengulang."
      }),
      independentPractice({
        key: "w04-l05-a3",
        instruction: "Siapkan tiga cerita inti yang bisa dipakai untuk berbagai pertanyaan perilaku.",
        scenario:
          "Tiga cerita inti sebaiknya mencakup: mengatasi hambatan atau masalah, bekerja sama atau memimpin, dan belajar atau beradaptasi.",
        guide: [
          "Untuk setiap tema, tulis judul singkat cerita.",
          "Tulis peranmu dan dua sampai empat tindakan spesifik.",
          "Tulis hasil yang bisa diamati dan satu pembelajaran.",
          "Periksa apakah ada detail khas yang hanya bisa diceritakan olehmu."
        ],
        rubric: [
          ["Tiga tema tercakup", "Ada cerita untuk hambatan, kerja sama, dan adaptasi."],
          ["Peran jelas", "Setiap cerita menyebut peran pribadimu."],
          ["Tindakan dan hasil konkret", "Setiap cerita memuat tindakan spesifik dan hasil yang terlihat."],
          ["Detail khas", "Ada detail yang membuat cerita terasa nyata."]
        ],
        modelAnswer:
          "Tema hambatan: saat data laporan tidak cocok, saya memeriksa ulang catatan retur dan membuat daftar periksa sebelum laporan dikirim, sehingga laporan selesai tepat waktu. Tema kerja sama: saat tim proyek kesulitan mencocokkan jadwal, saya mengusulkan catatan bersama dan pertemuan singkat mingguan, sehingga proyek selesai lebih awal. Tema adaptasi: saat sistem pencatatan berganti dalam tiga hari, saya mencicil entri data satu jam setiap pagi dan menandai data yang meragukan untuk diverifikasi, sehingga data selesai tepat waktu.",
        minChars: 200
      })
    ],
    summaryPoints: [
      "Cerita kuat terasa nyata karena relevan dengan pertanyaan dan memuat detail khas.",
      "Siapkan tiga sampai lima cerita inti yang bisa dipakai ulang dengan penekanan berbeda.",
      "Gali detail dari pengalaman kecil daripada meremehkannya."
    ],
    application: {
      challenge:
        "Tulis tiga cerita inti dalam kartu terpisah. Uji dengan lima pertanyaan perilaku berbeda dan lihat cerita mana yang paling pas.",
      reflection:
        "Cerita mana yang paling sering menghilang saat kamu gugup? Bagaimana kamu akan mengingatnya?"
    }
  }
]);
