import type { WorldContent } from "./types.js";

/**
 * Sepuluh dunia Universal Interview Learning Path.
 * Berlaku untuk posisi dan perusahaan apa pun; bukan kursus profesi.
 */
export const WORLDS: WorldContent[] = [
  {
    key: "interview-basics",
    order: 1,
    title: "Interview Basics",
    subtitle: "Dasar wawancara kerja",
    description:
      "Pahami apa yang sebenarnya dinilai, siapa yang duduk di seberangmu, dan bagaimana wawancara disusun sebelum kamu menjawab satu pertanyaan pun.",
    objective:
      "Menjelaskan tujuan dan alur wawancara, membedakan jenis pertanyaan, serta menyiapkan diri secara etis dan terorganisir.",
    estimatedMinutes: 55,
    accent: "#1F6F5C",
    icon: "materi",
    stage: "Fondasi"
  },
  {
    key: "first-impression",
    order: 2,
    title: "First Impression",
    subtitle: "Membuka wawancara dengan kuat",
    description:
      "Detik-detik pertama menentukan bagaimana pewawancara mendengarkan sisa jawabanmu. Latih perkenalan, sapaan, dan kehadiran profesional.",
    objective:
      "Membuka wawancara dengan percaya diri, memperkenalkan diri secara relevan, dan membangun kesan profesional secara konsisten.",
    estimatedMinutes: 48,
    accent: "#C2410C",
    icon: "bendera",
    stage: "Fondasi"
  },
  {
    key: "master-the-questions",
    order: 3,
    title: "Master the Questions",
    subtitle: "Menguasai pertanyaan umum HRD",
    description:
      "Tell me about yourself, kelebihan dan kekurangan, alasan melamar, hingga motivasi. Kuasai kerangka jawaban yang relevan untuk posisi apa pun.",
    objective:
      "Menjawab pertanyaan umum HRD dengan struktur jelas, bukti nyata, dan relevansi terhadap posisi yang dilamar.",
    estimatedMinutes: 62,
    accent: "#1D4ED8",
    icon: "kamera",
    stage: "Pertanyaan inti"
  },
  {
    key: "build-your-story",
    order: 4,
    title: "Build Your Story",
    subtitle: "Menyusun cerita pengalaman dengan STAR",
    description:
      "STAR bukan hafalan singkatan. Pelajari kapan memakainya, bagaimana memilih bukti, dan cara membuat cerita pengalaman terasa nyata dan terukur.",
    objective:
      "Menyusun jawaban pengalaman dengan struktur STAR yang spesifik, ringkas, dan didukung bukti yang dapat diverifikasi.",
    estimatedMinutes: 60,
    accent: "#7C3AED",
    icon: "rapor",
    stage: "Metode"
  },
  {
    key: "behavioral-arena",
    order: 5,
    title: "Behavioral Arena",
    subtitle: "Latihan pertanyaan perilaku",
    description:
      "Konflik, kegagalan, kerja sama, kritik, tekanan, dan inisiatif. Latih cara bercerita tentang pengalaman nyata tanpa terdengar menyalahkan atau mengklaim berlebihan.",
    objective:
      "Menjawab pertanyaan perilaku dengan contoh nyata, menggambarkan kontribusi pribadi secara jujur, dan menarik pembelajaran yang relevan.",
    estimatedMinutes: 65,
    accent: "#B91C1C",
    icon: "piala",
    stage: "Praktik"
  },
  {
    key: "think-on-your-feet",
    order: 6,
    title: "Think on Your Feet",
    subtitle: "Pertanyaan situasional dan keputusan cepat",
    description:
      "Berlatih menghadapi situasi hipotetis, prioritas yang bertabrakan, masalah mendadak, dan menjelaskan alasan di balik setiap keputusan.",
    objective:
      "Menjawab pertanyaan situasional dengan kerangka berpikir yang runtut, mempertimbangkan trade-off, dan mengomunikasikan keputusan dengan jelas.",
    estimatedMinutes: 52,
    accent: "#0E7490",
    icon: "info",
    stage: "Situasional"
  },
  {
    key: "speak-with-confidence",
    order: 7,
    title: "Speak with Confidence",
    subtitle: "Kejelasan, suara, dan kehadiran",
    description:
      "Struktur jawaban yang mudah diikuti, intonasi dan tempo, bahasa tubuh, mengendalikan gugup, hingga wawancara daring.",
    objective:
      "Menyampaikan jawaban secara runtut dan mudah dipahami, mengelola nada dan tempo, serta menjaga kehadiran profesional saat gugup.",
    estimatedMinutes: 50,
    accent: "#4D7C0F",
    icon: "mic",
    stage: "Komunikasi"
  },
  {
    key: "tough-questions",
    order: 8,
    title: "Tough Questions",
    subtitle: "Menghadapi pertanyaan sulit",
    description:
      "Minim pengalaman, tidak tahu jawaban, ekspektasi gaji, jeda karier, pindah bidang, dan pertanyaan tak terduga. Latih menjawab dengan tenang dan jujur.",
    objective:
      "Menangani pertanyaan sulit tanpa defensif, tetap jujur terhadap batasan diri, dan mengarahkan jawaban kembali pada nilai yang relevan.",
    estimatedMinutes: 60,
    accent: "#9A3412",
    icon: "notifikasi",
    stage: "Tantangan"
  },
  {
    key: "interview-closing",
    order: 9,
    title: "Interview Closing",
    subtitle: "Menutup wawancara secara profesional",
    description:
      "Pertanyaan yang layak diajukan ke HRD, cara menunjukkan ketertarikan, menutup wawancara, follow-up, hingga percakapan awal penawaran.",
    objective:
      "Mengajukan pertanyaan yang relevan, menutup wawancara dengan kesan profesional, dan melakukan tindak lanjut yang tepat.",
    estimatedMinutes: 46,
    accent: "#334155",
    icon: "bagikan",
    stage: "Penutup"
  },
  {
    key: "the-interview-arena",
    order: 10,
    title: "The Interview Arena",
    subtitle: "Simulasi wawancara terpadu",
    description:
      "Gabungkan semua yang telah dipelajari: HR screening, behavioral, situasional, pertanyaan sulit, dan simulasi wawancara lengkap dengan rubrik penilaian diri.",
    objective:
      "Menjalani rangkaian wawancara tersimulasi secara utuh dan menilai kesiapan sendiri dengan rubrik yang objektif.",
    estimatedMinutes: 70,
    accent: "#6D28D9",
    icon: "mulai",
    stage: "Simulasi"
  }
];

export const WORLD_BY_KEY = new Map(WORLDS.map((w) => [w.key, w]));
