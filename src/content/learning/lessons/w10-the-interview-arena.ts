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

export const interviewArenaLessons = worldLessons("the-interview-arena", [
  {
    title: "Menyusun rencana wawancara lengkap",
    summary:
      "Wawancara yang kuat adalah hasil persiapan yang terencana. Pelajari cara menyiapkan cerita inti, pertanyaan, riset perusahaan, dan logistik dalam satu rencana yang bisa dijalankan.",
    estimatedMinutes: 13,
    objectives: [
      "Menyusun rencana persiapan wawancara yang lengkap dan realistis.",
      "Menentukan cerita inti dan pertanyaan yang paling relevan untuk posisi incaran.",
      "Menyiapkan logistik dan latihan secukupnya tanpa menghafal naskah."
    ],
    materi: [
      p(
        "Sampai di dunia terakhir, kamu sudah memiliki banyak alat: cara membuka wawancara, kerangka jawaban, STAR, menjawab pertanyaan sulit, dan menutup wawancara. Sekarang saatnya menyatukan semuanya menjadi rencana persiapan yang bisa dijalankan sebelum wawancara nyata."
      ),
      p(
        "Rencana yang baik tidak membuatmu menghafal semua jawaban. Ia memastikan hal-hal penting sudah disiapkan sehingga saat wawancara kamu bisa fokus mendengarkan dan berpikir."
      ),
      h("Lima bagian rencana persiapan"),
      ol(
        "Riset posisi dan perusahaan: tiga kebutuhan utama posisi dan tiga fakta menarik tentang perusahaan.",
        "Cerita inti: tiga cerita STAR yang mencakup mengatasi hambatan, kerja sama atau kepemimpinan, dan belajar atau beradaptasi.",
        "Perkenalan dan jawaban umum: kerangka 60 detik, kekuatan, kelemahan, alasan melamar, dan ekspektasi gaji.",
        "Pertanyaan untuk pewawancara: empat pertanyaan yang dibagi untuk HRD dan calon atasan.",
        "Logistik dan latihan: lokasi atau perangkat, pakaian, dokumen, serta dua sampai tiga sesi latihan singkat."
      ),
      note(
        "Satu lembar rencana sudah cukup",
        "Tulis rencana di satu lembar kertas atau catatan ponsel: tiga kebutuhan posisi, tiga cerita inti, tiga pertanyaan. Catatan yang terlalu panjang justru membuatmu tergoda membaca saat wawancara.",
        "tip"
      ),
      p(
        "Latihan tetap penting, tetapi lakukan dengan format yang mirip wawancara nyata: jawab tanpa membaca, rekam atau minta teman bertanya, lalu perbaiki satu hal setiap sesi. Jangan menghafal kata per kata karena akan membuat jawaban kaku saat pertanyaan berubah."
      ),
      tbl(
        ["Waktu", "Aktivitas persiapan", "Hasil yang diharapkan"],
        [
          ["H-3", "Riset posisi dan perusahaan, tulis tiga kebutuhan dan tiga fakta", "Bahan untuk menghubungkan jawaban dengan posisi"],
          ["H-2", "Siapkan tiga cerita inti dan jawaban pertanyaan umum", "Kerangka jawaban yang bisa diadaptasi"],
          ["H-1", "Siapkan pertanyaan untuk pewawancara, cek logistik, latihan 30 menit", "Kesiapan teknis dan mental"],
          ["Hari-H", "Baca ulang satu lembar rencana, atur napas, datang atau bergabung lebih awal", "Fokus dan tenang"]
        ]
      ),
      p(
        "Siapkan juga rencana cadangan untuk hal di luar kendali: koneksi internet cadangan untuk wawancara daring, salinan dokumen, atau rute alternatif. Kesiapan logistik mengurangi kegugupan yang tidak perlu."
      )
    ],
    concepts: [
      {
        title: "Rencana satu lembar",
        body: "Tiga kebutuhan posisi, tiga cerita inti, tiga pertanyaan, dan logistik yang sudah dicek."
      },
      {
        title: "Kerangka, bukan hafalan",
        body: "Persiapan yang baik menyiapkan poin dan alur, bukan naskah kata per kata."
      },
      {
        title: "Rencana cadangan",
        body: "Siapkan alternatif untuk koneksi, dokumen, dan rute agar gangguan teknis tidak merusak wawancara."
      }
    ],
    examples: [
      {
        situation: "Sehari sebelum wawancara, kandidat menyiapkan persiapannya.",
        answer:
          "Menghafal sepuluh jawaban lengkap kata per kata sampai malam. Saat wawancara dimulai, pertanyaan pertama sedikit berbeda dari hafalannya sehingga ia panik dan lupa semuanya.",
        verdict: "lemah",
        analysis:
          "Menghafal naskah membuat jawaban rapuh terhadap perubahan pertanyaan. Persiapan seharusnya berupa kerangka poin dan cerita inti yang bisa diadaptasi."
      },
      {
        situation: "Sehari sebelum wawancara, kandidat menyiapkan persiapannya.",
        answer:
          "Membaca ulang satu lembar rencana berisi tiga kebutuhan posisi, tiga cerita inti, dan empat pertanyaan. Lalu berlatih 30 menit dengan teman tanpa membaca catatan, dan memeriksa perangkat serta pakaian untuk besok.",
        verdict: "kuat",
        analysis:
          "Persiapan lengkap namun ringkas, latihan dilakukan tanpa membaca, dan logistik sudah dicek. Fokus tersisa untuk mendengarkan pertanyaan saat wawancara."
      }
    ],
    commonMistakes: [
      {
        mistake: "Menghafal semua jawaban kata per kata.",
        impact: "Jawaban kaku dan mudah panik saat pertanyaan sedikit berbeda.",
        fix: "Hafalkan kerangka dan poin utama, lalu latih menyampaikannya dengan kata-katamu sendiri."
      },
      {
        mistake: "Hanya menyiapkan jawaban tanpa menyiapkan pertanyaan.",
        impact: "Saat diberi kesempatan bertanya, kamu tidak punya pertanyaan bernilai.",
        fix: "Siapkan empat pertanyaan untuk HRD dan calon atasan."
      },
      {
        mistake: "Mengabaikan logistik dan rencana cadangan.",
        impact: "Gangguan teknis kecil membuat panik dan merusak kesan.",
        fix: "Cek perangkat, koneksi cadangan, dokumen, dan rute sehari sebelumnya."
      }
    ],
    activities: [
      buildAnswer({
        key: "w10-l01-a1",
        instruction: "Susun urutan persiapan wawancara berikut dari H-3 sampai hari-H.",
        scenario:
          "Kandidat akan menghadapi wawancara untuk posisi analis junior di perusahaan distribusi. Ia punya tiga hari untuk menyiapkan diri.",
        parts: [
          ["a", "H-1: menyiapkan pertanyaan untuk pewawancara, mengecek logistik, dan berlatih 30 menit dengan teman."],
          ["b", "H-3: meneliti posisi dan perusahaan, mencatat tiga kebutuhan posisi dan tiga fakta menarik."],
          ["c", "Hari-H: membaca ulang satu lembar rencana, mengatur napas, dan bergabung lebih awal."],
          ["d", "H-2: menyiapkan tiga cerita inti dan kerangka jawaban pertanyaan umum."]
        ],
        order: ["b", "d", "a", "c"],
        explanation:
          "Persiapan dimulai dari riset posisi, lalu menyiapkan cerita dan jawaban, kemudian pertanyaan serta latihan dan logistik, dan terakhir menenangkan diri pada hari-H."
      }),
      chooseBest({
        key: "w10-l01-a2",
        instruction: "Pilih rencana persiapan yang paling efektif.",
        question: "Apa rencana persiapan wawancara yang paling tepat?",
        options: [
          ["a", "Menghafal sepuluh jawaban sempurna dan tidak perlu berlatih dengan orang lain.", "Menghafal tanpa latihan membuat jawaban kaku dan tidak teruji saat pertanyaan berubah."],
          ["b", "Menyiapkan tiga cerita inti, tiga kebutuhan posisi, empat pertanyaan, lalu berlatih dua kali dengan teman tanpa membaca catatan.", "Tepat: ringkas, relevan, dan melatih kemampuan menyampaikan secara alami."],
          ["c", "Membaca semua berita tentang perusahaan semalaman sampai larut agar hafal semua fakta.", "Kelelahan mengurangi ketenangan dan terlalu banyak fakta tidak semuanya relevan."],
          ["d", "Tidak perlu persiapan karena yang penting tampil percaya diri.", "Kepercayaan diri tanpa persiapan tidak cukup dan mudah goyah saat ditanya detail."]
        ],
        correct: "b"
      }),
      independentPractice({
        key: "w10-l01-a3",
        instruction: "Tulis rencana persiapan wawancara satu halaman untuk posisi incaranmu.",
        scenario:
          "Gunakan format lima bagian: riset posisi dan perusahaan, tiga cerita inti, jawaban umum, pertanyaan untuk pewawancara, dan logistik atau latihan.",
        guide: [
          "Tulis tiga kebutuhan utama posisi berdasarkan lowongan.",
          "Tulis tiga fakta tentang perusahaan yang menarik bagimu.",
          "Tulis judul tiga cerita inti: hambatan, kerja sama atau kepemimpinan, dan adaptasi atau belajar.",
          "Tulis kerangka singkat untuk perkenalan diri, kekuatan, kelemahan, alasan melamar, dan ekspektasi gaji.",
          "Tulis empat pertanyaan untuk pewawancara dan daftar periksa logistik serta jadwal latihan."
        ],
        rubric: [
          ["Riset posisi dan perusahaan", "Ada kebutuhan posisi dan fakta perusahaan yang relevan."],
          ["Tiga cerita inti", "Mencakup hambatan, kerja sama, dan adaptasi."],
          ["Jawaban umum", "Ada kerangka, bukan naskah hafalan."],
          ["Pertanyaan dan logistik", "Ada pertanyaan bernilai serta daftar periksa teknis."]
        ],
        modelAnswer:
          "Kebutuhan posisi: ketelitian data, koordinasi dengan tim, dan pelaporan bulanan. Fakta perusahaan: memperluas layanan ke kota kecil, membuka cabang baru, dan mengutamakan pelatihan internal. Tiga cerita inti: (1) hambatan: data laporan tidak cocok dan saya memeriksa ulang sumber selisih; (2) kerja sama: saya membantu anggota tim yang kesulitan agar proyek selesai lebih awal; (3) adaptasi: saya mempelajari sistem pencatatan baru dalam tiga hari. Jawaban umum: sekarang lulusan baru dengan magang administrasi, bukti: memeriksa ulang 40 data laporan, tujuan: berkembang di operasional. Pertanyaan: ukuran keberhasilan tiga bulan pertama, cara tim menangani tenggat, tahapan rekrutmen, proses onboarding. Logistik: cek kamera dan koneksi, siapkan dokumen, latihan dua kali dengan teman pada H-2 dan H-1.",
        minChars: 240
      })
    ],
    summaryPoints: [
      "Rencana persiapan wawancara cukup satu halaman: kebutuhan posisi, tiga cerita inti, pertanyaan, logistik.",
      "Hafalkan kerangka dan poin utama, bukan naskah kata per kata.",
      "Latih penyampaian tanpa membaca dan siapkan rencana cadangan untuk gangguan teknis."
    ],
    application: {
      challenge:
        "Buat rencana satu halamanmu sendiri dan minta teman menanyakan pertanyaan sulit berdasarkan rencana itu.",
      reflection:
        "Bagian mana dari rencanamu yang masih kosong atau belum kamu latih? Kapan kamu akan menyelesaikannya?"
    }
  },

  {
    title: "Simulasi HR screening dan pertanyaan umum",
    summary:
      "Simulasikan wawancara HR singkat: perkenalan diri, alasan melamar, kekuatan dan kelemahan, hingga kesiapan waktu. Latih jawaban yang ringkas dan relevan di bawah tekanan waktu.",
    estimatedMinutes: 14,
    objectives: [
      "Menjawab pertanyaan HR umum dengan ringkas dan relevan.",
      "Menghubungkan jawaban dengan kebutuhan posisi dalam waktu 60 detik.",
      "Menjaga konsistensi antara perkenalan, kekuatan, dan alasan melamar."
    ],
    materi: [
      p(
        "Wawancara HR atau screening awal biasanya berlangsung singkat, 15 sampai 30 menit. Pewawancara ingin mendapat gambaran cepat: siapa dirimu, apakah kamu paham posisi yang dilamar, dan apakah alasanmu masuk akal."
      ),
      p(
        "Karena waktunya singkat, jawaban yang terlalu panjang justru merugikan. Simulasi ini membantumu berlatih menjawab pertanyaan umum dalam 30 sampai 60 detik tanpa kehilangan bukti."
      ),
      h("Alur simulasi HR"),
      ul(
        "Perkenalan diri: tiga blok singkat tentang status profesional, bukti, dan tujuan.",
        "Alasan melamar: hubungkan minat pada posisi dengan bukti pengalaman dan kebutuhan perusahaan.",
        "Kekuatan dan kelemahan: satu kekuatan dengan bukti, satu kelemahan nyata dengan perbaikan.",
        "Ketersediaan dan ekspektasi: jawab jujur, siapkan tanggal mulai dan rentang gaji."
      ),
      note(
        "Jaga satu benang merah",
        "Semua jawaban HR sebaiknya mendukung satu identitas profesional yang sama. Jika perkenalan menyebut kuat dalam koordinasi, kekuatan dan alasan melamar juga sebaiknya menunjukkan koordinasi sebagai benang merah.",
        "tip"
      ),
      p(
        "Gunakan struktur jawaban yang sudah dipelajari: tiga blok untuk perkenalan, PREP untuk pertanyaan umum, dan rumus kekuatan serta kelemahan. Dalam simulasi, perhatikan juga tempo bicara dan kontak mata."
      ),
      p(
        "Bila pewawancara melompat ke pertanyaan lain sebelum kamu selesai, jangan memaksakan sisa jawaban. Jawab pertanyaan baru dengan sepenuh perhatian; kamu bisa menyisipkan poin yang belum tersampaikan pada jawaban berikutnya jika relevan."
      ),
      tbl(
        ["Pertanyaan", "Panjang ideal", "Yang wajib ada"],
        [
          ["Ceritakan tentang diri Anda", "60–90 detik", "Status profesional, satu bukti, tujuan"],
          ["Mengapa melamar di sini", "30–60 detik", "Minat pada posisi, bukti relevan, kontribusi"],
          ["Apa kekuatan Anda", "30–45 detik", "Satu kekuatan, satu contoh nyata"],
          ["Apa kelemahan Anda", "30–45 detik", "Kelemahan nyata dan tindakan perbaikan"],
          ["Ekspektasi gaji", "15–30 detik", "Rentang berbasis data dan keterbukaan berdiskusi"]
        ]
      )
    ],
    concepts: [
      {
        title: "Ringkas dan relevan",
        body: "Jawaban HR idealnya 30 sampai 90 detik, langsung menjawab pertanyaan, dan terhubung ke posisi."
      },
      {
        title: "Benang merah yang konsisten",
        body: "Perkenalan, kekuatan, dan alasan melamar harus mendukung identitas profesional yang sama."
      },
      {
        title: "Ikuti alur pewawancara",
        body: "Jika pertanyaan berpindah, ikuti pertanyaan baru dan jangan memaksakan jawaban lama."
      }
    ],
    examples: [
      {
        situation: "Simulasi HR: 'Ceritakan tentang diri Anda.'",
        answer:
          "Saya lulusan baru administrasi bisnis yang pernah magang di bagian operasional selama empat bulan. Saat magang, saya membantu menyusun ulang alur pencatatan persediaan sehingga waktu pengecekan mingguan berkurang sekitar satu jam. Saya tertarik dengan posisi staf operasional ini karena pekerjaannya banyak berhubungan dengan koordinasi dan ketelitian, hal yang saya nikmati sejak magang.",
        verdict: "kuat",
        analysis:
          "Tiga blok hadir: status profesional, bukti hasil, dan tujuan yang terhubung ke posisi. Durasi sekitar 60 detik dan relevan."
      },
      {
        situation: "Simulasi HR: 'Ceritakan tentang diri Anda.'",
        answer:
          "Saya orangnya supel, mudah bergaul, suka belajar hal baru, pekerja keras, dan bisa bekerja dalam tim. Saya juga punya banyak hobi seperti membaca dan berolahraga. Pokoknya saya siap bekerja di mana saja dan belajar apa saja yang dibutuhkan.",
        verdict: "lemah",
        analysis:
          "Kumpulan klaim umum tanpa bukti atau kaitan spesifik dengan posisi. Pewawancara tidak mendapat alasan untuk mengingat atau memilih kandidat ini."
      }
    ],
    commonMistakes: [
      {
        mistake: "Menceritakan riwayat hidup dari awal dalam perkenalan.",
        impact: "Waktu habis untuk informasi yang tidak relevan.",
        fix: "Gunakan tiga blok: status profesional, satu bukti, tujuan."
      },
      {
        mistake: "Memberi jawaban yang saling bertentangan antar pertanyaan.",
        impact: "Pewawancara meragukan kejujuran atau kejelasan arah kariermu.",
        fix: "Tentukan satu identitas profesional dan benang merah sebelum simulasi."
      },
      {
        mistake: "Terus berbicara meski pewawancara sudah berpindah pertanyaan.",
        impact: "Terkesan tidak mendengarkan dan tidak peka.",
        fix: "Berhenti dengan sopan dan jawab pertanyaan baru yang sedang diajukan."
      }
    ],
    activities: [
      chooseBest({
        key: "w10-l02-a1",
        instruction: "Pilih jawaban perkenalan diri paling kuat untuk simulasi HR posisi staf operasional.",
        question: "Ceritakan tentang diri Anda.",
        options: [
          ["a", "Saya lulusan baru yang supel dan pekerja keras. Saya suka belajar hal baru dan siap ditempatkan di bagian mana pun.", "Klaim umum tanpa bukti atau kaitan dengan posisi."],
          ["b", "Saya lulusan baru administrasi yang pernah magang di operasional selama empat bulan. Saat magang, saya merapikan alur pencatatan persediaan sehingga pengecekan mingguan lebih cepat sekitar satu jam. Saya tertarik posisi ini karena banyak melibatkan koordinasi dan ketelitian, yang saya nikmati sejak magang.", "Kuat: tiga blok jelas, bukti terukur, dan relevan dengan posisi."],
          ["c", "Saya lahir di Bandung, sekolah di SMA negeri, lalu kuliah di Jakarta. Saya anak kedua dari tiga bersaudara dan hobi saya membaca.", "Biografi tanpa bukti profesional dan tanpa kaitan dengan posisi."],
          ["d", "Saya orang yang paling cocok untuk posisi ini karena saya bisa melakukan apa saja dan tidak keberatan bekerja lembur.", "Klaim berlebihan tanpa bukti dan menyebut lembur sebagai nilai utama."]
        ],
        correct: "b"
      }),
      whatWouldYouSay({
        key: "w10-l02-a2",
        instruction: "Pilih respons paling tepat dalam simulasi screening telepon yang singkat.",
        scenario:
          "Perekrut menelepon pada jam kerja dan berkata: 'Saya ada 10 menit sebelum meeting berikutnya. Bisa ceritakan singkat mengapa Anda tertarik dengan posisi analyst ini?'",
        options: [
          [
            "a",
            "Karena perusahaan ini besar dan terkenal, jadi saya ingin menambah pengalaman. Saya juga butuh pekerjaan secepatnya.",
            "Motivasi lemah dan berpusat pada kebutuhan pribadi; tidak menunjukkan minat pada pekerjaan analyst.",
            20,
            "Perekrut mencatat motivasi yang dangkal dan tidak melanjutkan ke tahap berikutnya."
          ],
          [
            "b",
            "Saya tertarik karena posisi ini menggabungkan pengolahan data dan komunikasi temuan. Saat magang, saya membuat ringkasan data penjualan mingguan untuk tim pemasaran dan penjelasan saya dipakai dalam rapat. Saya ingin memperdalam kemampuan itu di posisi ini.",
            "Tepat: ringkas, menyebut ketertarikan spesifik, bukti relevan, dan tujuan pengembangan.",
            100,
            "Perekrut mendapat gambaran jelas dan mencatatmu sebagai kandidat yang fokus."
          ],
          [
            "c",
            "Saya tertarik karena lowongannya dekat rumah dan jam kerjanya sesuai dengan jadwal saya.",
            "Alasan kenyamanan pribadi tidak menunjukkan ketertarikan pada pekerjaan analyst.",
            30,
            "Perekrut meragukan motivasi dan komitmenmu."
          ],
          [
            "d",
            "Bisa saya kirimkan saja penjelasannya lewat surel nanti? Sekarang saya sedang sibuk.",
            "Menolak menjawab saat perekrut sudah menyediakan waktu bisa membuat peluangmu hilang, padahal bisa dijawab singkat.",
            20,
            "Perekrut mungkin beralih ke kandidat lain yang lebih responsif."
          ]
        ],
        explanation:
          "Screening telepon menuntut jawaban singkat yang langsung menghubungkan ketertarikan pada posisi dengan bukti pengalaman. Manfaatkan kesempatan berbicara meski waktunya terbatas."
      }),
      independentPractice({
        key: "w10-l02-a3",
        instruction: "Simulasikan wawancara HR singkat dan tulis jawabanmu untuk tiga pertanyaan utama.",
        scenario:
          "Minta teman atau kerabat berperan sebagai HR dan mengajukan pertanyaan berikut. Jawab secara lisan tanpa membaca, rekam bila memungkinkan, lalu tulis versi ringkas jawabanmu.",
        guide: [
          "Pertanyaan 1: Ceritakan tentang diri Anda (60–90 detik, tiga blok).",
          "Pertanyaan 2: Mengapa Anda tertarik dengan posisi ini (30–60 detik, minat dan bukti).",
          "Pertanyaan 3: Apa kekuatan dan kelemahan Anda (masing-masing satu, dengan bukti dan perbaikan).",
          "Minta teman mencatat apakah jawabanmu saling mendukung satu benang merah.",
          "Tandai satu hal yang ingin diperbaiki dari segi isi dan satu dari segi penyampaian."
        ],
        rubric: [
          ["Ringkas", "Setiap jawaban sesuai panjang ideal dan tidak berputar."],
          ["Bukti relevan", "Ada contoh nyata yang mendukung klaim."],
          ["Konsisten", "Ketiga jawaban mendukung identitas profesional yang sama."],
          ["Refleksi perbaikan", "Ada catatan perbaikan isi dan penyampaian."]
        ],
        modelAnswer:
          "Perkenalan: Saya lulusan baru administrasi yang pernah magang di operasional. Saat magang saya merapikan pencatatan persediaan dan pengecekan mingguan menjadi lebih cepat. Saya tertarik posisi staf operasional karena suka bekerja dengan data dan koordinasi. Alasan melamar: posisi ini banyak melibatkan koordinasi pemasok dan pencatatan yang teliti, dan saya sudah pernah mengerjakan bagian serupa saat magang. Kekuatan: ketelitian saat memeriksa data; saya menemukan enam nama ganda sebelum rekap dikirim. Kelemahan: saya masih kurang percaya diri menelepon pihak luar, tetapi sekarang saya menyiapkan poin pembicaraan sebelum menelepon. Setelah rekaman pertama, saya menyadari perkenalan saya terlalu panjang di bagian latar, jadi saya memangkasnya dan menambah bukti di bagian kekuatan.",
        minChars: 220
      })
    ],
    summaryPoints: [
      "Jawaban HR yang efektif ringkas, relevan, dan didukung bukti.",
      "Jaga satu benang merah antara perkenalan, kekuatan, dan alasan melamar.",
      "Ikuti alur pertanyaan pewawancara dan manfaatkan kesempatan walau waktu singkat."
    ],
    application: {
      challenge:
        "Lakukan simulasi wawancara HR 15 menit dengan teman menggunakan lima pertanyaan umum dan minta penilaian singkat.",
      reflection:
        "Pertanyaan mana yang paling sulit kamu jawab dengan ringkas? Apa satu perubahan yang akan kamu lakukan pada jawaban itu?"
    }
  },

  {
    title: "Simulasi behavioral dan situasional",
    summary:
      "Gabungkan STAR, kerangka situasional, dan pengelolaan tekanan. Simulasikan wawancara dengan pertanyaan lanjutan untuk menguji kekuatan cerita dan cara berpikirmu.",
    estimatedMinutes: 15,
    objectives: [
      "Menjawab pertanyaan behavioral dengan cerita STAR yang relevan dan ringkas.",
      "Menjawab pertanyaan situasional dengan kerangka pahami, prioritaskan, bertindak.",
      "Menangani pertanyaan lanjutan yang menggali detail tanpa kehilangan fokus."
    ],
    materi: [
      p(
        "Wawancara behavioral dan situasional biasanya menjadi bagian tersulit. Kamu harus bercerita tentang pengalaman nyata sekaligus menunjukkan cara berpikir saat menghadapi situasi baru. Simulasi membantu keduanya terasa lebih alami."
      ),
      p(
        "Sebelum memulai, ingat kembali tiga cerita inti: hambatan, kerja sama atau kepemimpinan, dan adaptasi atau belajar. Untuk pertanyaan situasional, gunakan kerangka pahami, prioritaskan, bertindak."
      ),
      h("Menghadapi pertanyaan lanjutan"),
      ul(
        "Saat diminta lebih spesifik, gali satu momen dari cerita: peranmu, keputusanmu, hasilnya.",
        "Saat ditanya 'apa yang akan kamu lakukan berbeda', tunjukkan pembelajaran yang konkret, bukan jawaban normatif.",
        "Saat ditanya 'siapa yang memutuskan', jawab jujur tentang peranmu dan kontribusimu.",
        "Saat pertanyaan berubah menjadi situasional, jangan bercerita pengalaman lama; jawab dengan kerangka rencana."
      ),
      note(
        "Jangan terpaku pada satu cerita",
        "Pewawancara sering bertanya dari beberapa sudut untuk menguji konsistensi. Siapkan tiga cerita inti, tetapi jangan memaksakan satu cerita untuk semua pertanyaan; pilih yang paling dekat dengan kemampuan yang ditanyakan.",
        "tip"
      ),
      p(
        "Perhatikan durasi. Jawaban behavioral yang terlalu panjang membuat pewawancara tidak sempat menggali. Jawaban yang terlalu pendek tanpa hasil membuat cerita terasa kosong. Sasaran wajar adalah 60 sampai 120 detik dengan porsi terbesar pada tindakan dan hasil."
      ),
      p(
        "Dalam simulasi, minta teman memberikan pertanyaan lanjutan seperti 'Apa hasilnya?' 'Apa peranmu sendiri?' dan 'Apa yang akan kamu lakukan berbeda?' Ini melatih keluwesanmu."
      ),
      tbl(
        ["Jenis pertanyaan", "Pemicu", "Kerangka", "Kesalahan umum"],
        [
          ["Behavioral", "\"Ceritakan pengalaman saat...\"", "STAR", "Terlalu banyak situasi, sedikit tindakan"],
          ["Situasional", "\"Apa yang akan kamu lakukan jika...\"", "Pahami, prioritaskan, bertindak", "Langsung bertindak tanpa pertimbangan"],
          ["Pertanyaan lanjutan", "\"Lebih spesifik?\"", "Gali satu momen", "Mengulang cerita tanpa detail baru"],
          ["Kegagalan", "\"Ceritakan kegagalan...\"", "STAR + pembelajaran", "Menyalahkan orang lain atau memilih kegagalan palsu"]
        ]
      )
    ],
    concepts: [
      {
        title: "Cerita inti yang fleksibel",
        body: "Gunakan tiga cerita inti sebagai bahan, lalu pilih dan tekankan bagian yang paling sesuai dengan pertanyaan."
      },
      {
        title: "Pertanyaan lanjutan adalah kesempatan",
        body: "Gali satu momen secara spesifik: peran, keputusan, dan hasil. Jangan mengulang cerita yang sama."
      },
      {
        title: "Bedakan cerita dan rencana",
        body: "Pertanyaan behavioral meminta pengalaman nyata; situasional meminta rencana tindakan."
      }
    ],
    examples: [
      {
        situation: "Pertanyaan: 'Ceritakan saat Anda harus bekerja sama dengan rekan yang sulit diajak sepakat.'",
        answer:
          "Waktu proyek kelompok, satu rekan selalu menolak ide saya. Saya sudah menjelaskan berkali-kali tapi dia tetap tidak setuju. Akhirnya saya mengalah dan mengerjakan bagian saya sendiri saja supaya tidak berdebat.",
        verdict: "lemah",
        analysis:
          "Tidak menunjukkan usaha memahami perbedaan, tidak ada hasil bersama, dan berakhir dengan menghindar. Pewawancara tidak melihat kemampuan kolaborasi."
      },
      {
        situation: "Pertanyaan: 'Ceritakan saat Anda harus bekerja sama dengan rekan yang sulit diajak sepakat.'",
        answer:
          "Saat proyek penelitian pasar, saya dan satu rekan berbeda pendapat soal metode survei. Saya meminta kami masing-masing menuliskan kelebihan dan risiko pilihannya, lalu membahasnya dengan tenggat proyek sebagai patokan. Kami memilih metode yang lebih cepat dikerjakan dan membagi tugas verifikasi. Proyek selesai dua hari lebih awal dan metode itu kami pakai lagi untuk proyek berikutnya.",
        verdict: "kuat",
        analysis:
          "Konflik digambarkan sebagai perbedaan pendekatan, ada tindakan kolaboratif yang spesifik, dan hasil bersama yang jelas."
      }
    ],
    commonMistakes: [
      {
        mistake: "Mengulang cerita yang sama saat diminta lebih spesifik.",
        impact: "Pewawancara tidak mendapat bukti baru dan menilai jawabanmu kosong.",
        fix: "Pilih satu momen dari cerita lalu jelaskan peran, keputusan, dan hasilnya."
      },
      {
        mistake: "Menjawab pertanyaan situasional dengan cerita pengalaman lama.",
        impact: "Tidak menjawab pertanyaan hipotetis yang diajukan.",
        fix: "Kenali kata 'akan' atau 'jika' dan gunakan kerangka pahami, prioritaskan, bertindak."
      },
      {
        mistake: "Mengambil seluruh kredit dalam cerita tim.",
        impact: "Pewawancara meragukan kejujuranmu dan menggali lebih dalam.",
        fix: "Nyatakan peranmu dengan jujur dan tunjukkan kontribusi nyata."
      }
    ],
    activities: [
      compareAnswers({
        key: "w10-l03-a1",
        instruction: "Bandingkan dua jawaban atas pertanyaan behavioral, lalu pilih yang lebih kuat.",
        question: "Ceritakan pengalaman saat Anda harus beradaptasi dengan perubahan yang mendadak.",
        criteria: [
          "Latar singkat",
          "Tindakan pribadi yang spesifik",
          "Hasil dan pembelajaran yang jelas"
        ],
        answers: [
          [
            "a",
            "Waktu magang, sistem pencatatan kami berganti dalam tiga hari. Awalnya saya bingung, tetapi saya berusaha cepat beradaptasi dan bertanya kepada rekan. Akhirnya saya bisa memakai sistem baru dan pekerjaan selesai.",
            "Analisis: cukup, tetapi tindakan masih umum ('berusaha cepat beradaptasi') dan hasil tidak spesifik. Belum menunjukkan cara kerjamu."
          ],
          [
            "b",
            "Tiga hari sebelum akhir magang, sistem pencatatan kami diganti dan saya ditugaskan memasukkan ulang data dua bulan terakhir. Saya mencicil entri satu jam setiap pagi, menandai data yang meragukan untuk diverifikasi, dan meminta rekan memeriksa hasil akhir. Data selesai sebelum tenggat dan saya belajar bahwa perubahan lebih mudah dihadapi jika dipecah menjadi langkah kecil.",
            "Analisis: kuat. Latar ringkas, tindakan pribadi spesifik, hasil jelas, dan pembelajaran konkret."
          ],
          [
            "c",
            "Saya belum pernah mengalami perubahan mendadak yang berarti. Semua pekerjaan saya berjalan sesuai rencana.",
            "Analisis: lemah. Menghindari pertanyaan dan tidak memberi bukti kemampuan beradaptasi."
          ]
        ],
        better: "b",
        explanation:
          "Jawaban terkuat memuat latar singkat, tindakan pribadi yang konkret, hasil yang terlihat, dan pembelajaran. Jawaban yang umum atau menghindar tidak memberi bukti."
      }),
      scenarioChallenge({
        key: "w10-l03-a2",
        instruction: "Pilih respons paling tepat saat pertanyaan lanjutan menantang ceritamu.",
        scenario:
          "Kamu baru bercerita tentang proyek tim yang selesai lebih awal. Pewawancara bertanya: 'Anda bilang tim selesai lebih awal. Sebenarnya apa bagian yang benar-benar Anda kerjakan sendiri?'",
        options: [
          [
            "a",
            "Mengulang cerita dari awal dengan kata-kata yang lebih meyakinkan agar pewawancara percaya.",
            "Mengulang tanpa detail baru tidak menjawab pertanyaan dan bisa terdengar defensif.",
            20,
            "Pewawancara tetap tidak tahu kontribusi pribadimu."
          ],
          [
            "b",
            "Menjelaskan satu bagian spesifik yang kamu kerjakan, keputusan yang kamu ambil, dan bagaimana bagian itu membantu pekerjaan tim.",
            "Tepat: langsung menjawab dengan detail pribadi yang konkret tanpa meremehkan kontribusi tim.",
            100,
            "Pewawancara mendapat gambaran jelas dan menilai kejujuran serta kepemilikanmu."
          ],
          [
            "c",
            "Mengatakan bahwa semua dikerjakan bersama-sama sehingga sulit memisahkan bagian pribadi.",
            "Terlalu samar dan tidak menunjukkan kontribusi yang bisa dinilai.",
            30,
            "Pewawancara mencatat kontribusi pribadimu tidak jelas."
          ],
          [
            "d",
            "Menyalahkan pewawancara karena dianggap meragukan ceritamu.",
            "Defensif dan menyerang mengurangi kesan profesional.",
            0,
            "Suasana wawancara memanas dan peluangmu menurun."
          ]
        ],
        explanation:
          "Pertanyaan lanjutan tentang kontribusi pribadi adalah kesempatan menunjukkan detail nyata. Sebut satu bagian spesifik, keputusan, dan dampaknya bagi tim, tanpa mengulang cerita atau bersikap defensif."
      }),
      independentPractice({
        key: "w10-l03-a3",
        instruction: "Tulis satu jawaban behavioral dan satu jawaban situasional, lalu uji dengan pertanyaan lanjutan.",
        scenario:
          "Pilih pertanyaan behavioral dan situasional yang mungkin muncul di posisi incaranmu. Minta teman mengajukan satu pertanyaan lanjutan untuk masing-masing.",
        guide: [
          "Jawaban behavioral: tulis kerangka STAR untuk satu pengalaman nyata (maksimal 150 kata).",
          "Jawaban situasional: tulis kerangka pahami, prioritaskan, bertindak untuk satu skenario (maksimal 120 kata).",
          "Tulis pertanyaan lanjutan yang mungkin diajukan, misalnya 'apa hasilnya?' atau 'apa peranmu sendiri?'.",
          "Tulis jawaban singkat untuk pertanyaan lanjutan itu.",
          "Sebutkan satu hal yang perlu diperbaiki dari latihan ini."
        ],
        rubric: [
          ["Jawaban behavioral lengkap", "Ada situasi, tugas, tindakan pribadi, dan hasil."],
          ["Jawaban situasional lengkap", "Ada pemahaman, prioritas, tindakan, dan komunikasi."],
          ["Siap dengan pertanyaan lanjutan", "Ada detail spesifik untuk menggali satu momen."],
          ["Ada refleksi perbaikan", "Menyebut satu perbaikan yang konkret."]
        ],
        modelAnswer:
          "Behavioral: Saat proyek akhir semester, data tim kami tidak cocok sehingga laporan tertunda. Saya ditugaskan memeriksa selisih angka. Saya membandingkan dua versi data, menemukan sumber selisih di pencatatan retur, lalu mengusulkan daftar periksa lima poin sebelum laporan dikirim. Laporan selesai tepat waktu dan daftar periksa dipakai di proyek berikutnya. Jika ditanya bagian pribadi saya, saya jelaskan bahwa saya yang memeriksa ulang data dan menemukan sumber selisih, sementara teman saya membantu verifikasi. Situasional: Jika rekan tidak hadir saat tenggat, saya akan memeriksa bagian yang belum selesai, mengabari atasan, memprioritaskan bagian yang paling dibutuhkan, lalu membagi sisa pekerjaan atau mengusulkan penyesuaian tenggat. Setelah latihan, saya perlu mengurangi bagian situasi di jawaban behavioral karena masih terlalu panjang.",
        minChars: 240
      })
    ],
    summaryPoints: [
      "Gunakan tiga cerita inti dan pilih yang paling sesuai dengan pertanyaan.",
      "Bedakan pertanyaan behavioral (cerita STAR) dan situasional (rencana pahami, prioritaskan, bertindak).",
      "Manfaatkan pertanyaan lanjutan untuk menunjukkan detail pribadi yang konkret."
    ],
    application: {
      challenge:
        "Lakukan simulasi behavioral dan situasional 20 menit dengan teman, termasuk minimal tiga pertanyaan lanjutan.",
      reflection:
        "Pada pertanyaan mana kamu paling mudah kehilangan fokus? Apa yang akan kamu lakukan agar tetap menjawab pertanyaan yang sedang diajukan?"
    }
  },

  {
    title: "Menutup simulasi dan menilai kesiapan dengan rubrik",
    summary:
      "Simulasi bukan akhir pembelajaran. Pelajari cara menilai kesiapanmu dengan rubrik yang jujur, menentukan prioritas perbaikan, dan mempertahankan kebiasaan baik sampai wawancara nyata.",
    estimatedMinutes: 12,
    objectives: [
      "Menilai kesiapan wawancara menggunakan rubrik yang jelas.",
      "Membedakan kelemahan isi dan kelemahan penyampaian.",
      "Menyusun rencana perbaikan yang realistis setelah simulasi."
    ],
    materi: [
      p(
        "Setelah menjalani simulasi, banyak kandidat hanya merasa 'sudah lumayan' atau 'masih buruk' tanpa tahu apa yang harus diperbaiki. Rubrik membantu mengubah kesan samar menjadi penilaian yang konkret."
      ),
      p(
        "Nilai dirimu atau minta teman menilaimu pada lima dimensi berikut dengan skala 1 sampai 5, lalu pilih satu atau dua dimensi terendah sebagai fokus latihan berikutnya."
      ),
      tbl(
        ["Dimensi", "Pertanyaan penilaian", "Tanda kuat"],
        [
          ["Relevansi", "Apakah jawabanmu menjawab pertanyaan dan terhubung ke posisi?", "Jawaban langsung mengarah ke kebutuhan posisi"],
          ["Bukti", "Apakah ada contoh, angka, atau hasil yang bisa diverifikasi?", "Cerita memuat tindakan dan hasil yang jelas"],
          ["Struktur", "Apakah jawaban mudah diikuti?", "Ada pembuka, poin, bukti, dan penutup"],
          ["Kejelasan", "Apakah tempo, suara, dan bahasa tubuh mendukung?", "Tempo terkendali dan lawan bicara nyaman"],
          ["Kejujuran dan kesadaran diri", "Apakah kamu jujur tentang batas, peran, dan pembelajaran?", "Mengakui celah dan menunjukkan perbaikan"]
        ]
      ),
      note(
        "Satu fokus per latihan",
        "Memperbaiki semua dimensi sekaligus membuat latihan kacau. Pilih satu dimensi terendah, latih selama satu sesi, lalu ukur lagi. Perbaikan kecil yang konsisten lebih efektif daripada perbaikan besar yang tidak diulang.",
        "tip"
      ),
      h("Membedakan isi dan penyampaian"),
      p(
        "Jika jawabanmu tidak menjawab pertanyaan atau tidak punya bukti, masalahnya di isi. Perbaikannya adalah menyiapkan cerita dan kerangka. Jika isinya sudah bagus tetapi sulit diikuti karena terlalu cepat, terlalu panjang, atau tidak fokus, masalahnya di penyampaian. Perbaikannya adalah latihan tempo, struktur kalimat, dan rekaman."
      ),
      h("Setelah simulasi"),
      ul(
        "Tulis tiga hal yang sudah berjalan baik agar tidak hilang.",
        "Tulis satu kekuatan dan satu kelemahan utama dari rubrik.",
        "Tentukan satu latihan spesifik sebelum wawancara berikutnya.",
        "Simpan catatan hasil simulasi untuk dibandingkan pada latihan berikutnya."
      ),
      p(
        "Ingat bahwa tujuan akhir bukan tampil sempurna, melainkan menjadi kandidat yang mampu menunjukkan kemampuan secara jujur, jelas, dan profesional. Kesiapan tumbuh dari latihan yang terarah dan keberanian mencoba."
      )
    ],
    concepts: [
      {
        title: "Rubrik lima dimensi",
        body: "Relevansi, bukti, struktur, kejelasan, serta kejujuran dan kesadaran diri membantu menilai kesiapan secara konkret."
      },
      {
        title: "Isi dan penyampaian berbeda",
        body: "Perbaiki isi dengan menyiapkan cerita dan bukti; perbaiki penyampaian dengan latihan tempo, jeda, dan struktur kalimat."
      },
      {
        title: "Satu fokus per latihan",
        body: "Pilih satu dimensi terendah, latih secara spesifik, lalu ukur kemajuannya."
      }
    ],
    examples: [
      {
        situation: "Setelah simulasi, kandidat menilai dirinya.",
        answer:
          "Semua jawaban saya kurang bagus. Saya tidak cocok jadi orang yang pandai wawancara. Besok saya coba latihan semuanya sekaligus sampai sempurna.",
        verdict: "lemah",
        analysis:
          "Penilaian terlalu umum dan merendahkan diri, tanpa arah perbaikan. Melatih semuanya sekaligus tidak realistis dan menambah kecemasan."
      },
      {
        situation: "Setelah simulasi, kandidat menilai dirinya.",
        answer:
          "Dari rubrik, kekuatan saya ada di bukti dan kejujuran. Yang terendah adalah kejelasan karena saya bicara terlalu cepat saat gugup. Sebelum sesi berikutnya, saya akan berlatih menjawab tiga pertanyaan inti dengan jeda setelah pertanyaan dan tempo lebih lambat, lalu merekamnya untuk mengecek kemajuan.",
        verdict: "kuat",
        analysis:
          "Menggunakan rubrik, mengenali kekuatan, memilih satu fokus yang spesifik, dan menyusun latihan yang bisa diukur."
      }
    ],
    commonMistakes: [
      {
        mistake: "Menilai diri hanya dengan kesan 'bagus' atau 'buruk'.",
        impact: "Tidak tahu aspek mana yang perlu diperbaiki.",
        fix: "Gunakan rubrik lima dimensi dan beri skor yang jujur."
      },
      {
        mistake: "Melatih semua aspek sekaligus.",
        impact: "Fokus terpecah dan tidak ada kemajuan yang terukur.",
        fix: "Pilih satu dimensi terendah, latih dalam satu sesi, lalu ukur ulang."
      },
      {
        mistake: "Hanya melatih penyampaian padahal isinya belum relevan.",
        impact: "Jawaban terdengar lancar tetapi tidak menjawab kebutuhan posisi.",
        fix: "Perbaiki isi terlebih dulu jika relevansi atau bukti masih lemah."
      }
    ],
    activities: [
      spotMistake({
        key: "w10-l04-a1",
        instruction: "Tandai semua kesalahan dalam cara kandidat mengevaluasi simulasi wawancaranya.",
        scenario:
          "Kandidat berkata: 'Simulasi saya tadi buruk sekali. Saya rasa saya tidak berbakat wawancara. Saya akan melatih semuanya sekaligus besok, terutama menghafal semua jawaban, supaya tidak ada lagi yang salah. Saya tidak perlu mencatat apa yang sudah bagus karena itu tidak penting.'",
        options: [
          ["a", "Penilaian terlalu umum dan merendahkan diri.", "Benar. 'Buruk sekali' dan 'tidak berbakat' tidak menunjukkan aspek spesifik yang perlu diperbaiki."],
          ["b", "Ingin melatih semuanya sekaligus.", "Benar. Fokus terpecah dan kemajuan sulit diukur."],
          ["c", "Ingin menghafal semua jawaban.", "Benar. Hafalan membuat jawaban kaku dan tidak melatih kemampuan beradaptasi."],
          ["d", "Tidak mencatat hal yang sudah baik.", "Benar. Kekuatan perlu dipertahankan agar tidak hilang saat memperbaiki hal lain."],
          ["e", "Melakukan simulasi wawancara.", "Salah. Simulasi adalah tindakan yang tepat; yang bermasalah adalah cara mengevaluasinya."]
        ],
        correct: ["a", "b", "c", "d"]
      }),
      chooseBest({
        key: "w10-l04-a2",
        instruction: "Pilih langkah paling tepat setelah menyelesaikan simulasi wawancara.",
        question:
          "Berdasarkan rubrik, skormu: relevansi 4, bukti 3, struktur 3, kejelasan 2, kejujuran 5. Apa langkah terbaik?",
        options: [
          ["a", "Melatih semua dimensi setiap hari sampai semua bernilai 5 sebelum wawancara berikutnya.", "Terlalu ambisius dan tidak fokus; bisa kelelahan dan tidak menyelesaikan satu pun dengan baik."],
          ["b", "Fokus pada kejelasan dulu: berlatih tempo dan jeda saat menjawab tiga pertanyaan inti, lalu menilai ulang kejelasan pada rekaman berikutnya.", "Tepat: memilih skor terendah, membuat latihan spesifik, dan mengukur ulang."],
          ["c", "Mengabaikan kejelasan karena isi jawaban sudah cukup bagus.", "Kejelasan rendah membuat isi bagus sulit diterima pendengar."],
          ["d", "Menghafal jawaban agar tidak gugup dan tidak perlu memikirkan tempo.", "Hafalan tidak mengatasi kecepatan bicara dan membuat jawaban kaku."]
        ],
        correct: "b"
      }),
      reflection({
        key: "w10-l04-a3",
        instruction: "Nilai kesiapanmu sendiri menggunakan rubrik lima dimensi, lalu tulis rencana perbaikan.",
        questions: [
          ["q1", "Beri skor 1–5 untuk relevansi, bukti, struktur, kejelasan, dan kejujuran. Dimensi mana yang paling kuat dan paling lemah?"],
          ["q2", "Apa satu latihan spesifik yang akan kamu lakukan sebelum wawancara berikutnya untuk memperbaiki dimensi terlemah?"],
          ["q3", "Satu kebiasaan baik apa yang sudah kamu lihat dari dirimu selama belajar di jalur ini dan ingin kamu pertahankan?"]
        ]
      })
    ],
    summaryPoints: [
      "Gunakan rubrik relevansi, bukti, struktur, kejelasan, serta kejujuran untuk menilai kesiapan secara konkret.",
      "Bedakan perbaikan isi dan penyampaian sebelum memilih latihan.",
      "Pilih satu fokus per latihan dan pertahankan kekuatan yang sudah ada."
    ],
    application: {
      challenge:
        "Lakukan satu simulasi akhir lengkap dan minta teman menilaimu dengan rubrik lima dimensi. Bandingkan hasilnya dengan simulasi pertamamu.",
      reflection:
        "Dimensi mana yang paling berkembang? Satu langkah apa yang akan kamu lakukan sebelum wawancara nyata berikutnya?"
    }
  }
]);
