/**
 * Data akun demo (semua fiktif). Email memakai yopmail.com supaya email undangan
 * bisa dibuka siapa pun di https://yopmail.com/?<nama-inbox> saat demo.
 */
import { DEMO_CANDIDATE_EMAIL, DEMO_RECRUITER_EMAIL } from '../../config/env.js';

export type DemoCompany = { key: string; name: string; industry: string };

export type DemoJob = {
  key: string;
  company: string;
  title: string;
  department: string;
  employmentType: string;
  description: string;
  requirements: string[];
  weights: Record<string, number>;
  priority: 'high' | 'standard';
  persona: 'Technical Advisor' | 'Peer Engineer' | 'Product Leader';
  minutes: number;
  questions: string[];
};

export type DemoUser = {
  key: string;
  email: string;
  name: string;
  role: 'recruiter' | 'applicant';
  cv?: string[];
};

export type DemoTurn = ['assistant' | 'user', string];

export type DemoApplication = {
  key: string;
  user: string;
  job: string;
  /** Jam sebelum "sekarang" saat lamaran dibuat. */
  appliedHoursAgo: number;
  session?: {
    status: 'invited' | 'in_progress' | 'completed';
    /** Jam sebelum "sekarang" saat undangan dikirim. */
    invitedHoursAgo: number;
    /** Jam setelah "sekarang" undangan kedaluwarsa. */
    expiresInHours: number;
    score?: number;
    summary?: string;
    strengths?: string[];
    redFlags?: string;
    transcript?: DemoTurn[];
  };
};

export const DEMO_COMPANIES: DemoCompany[] = [
  { key: 'lumbung', name: 'PT Lumbung Digital Nusantara', industry: 'Technology' },
  { key: 'sentosa', name: 'PT Sentosa Ritel Indonesia', industry: 'Retail' },
];

export const DEMO_JOBS: DemoJob[] = [
  {
    key: 'backend',
    company: 'lumbung',
    title: 'Backend Engineer (Node.js)',
    department: 'Engineering',
    employmentType: 'full-time',
    description:
      'Membangun dan merawat API pembayaran dan katalog untuk 2 juta pengguna aktif. Bekerja dengan PostgreSQL, Redis, dan antrean pesan.',
    requirements: ['Node.js / TypeScript', 'PostgreSQL', 'Desain REST API', 'Redis', 'Unit & integration test'],
    weights: { technical: 0.5, communication: 0.25, culture: 0.25 },
    priority: 'high',
    persona: 'Technical Advisor',
    minutes: 25,
    questions: [
      'Ceritakan API yang paling kompleks yang pernah Anda bangun. Apa tantangan terbesarnya?',
      'Bagaimana Anda menemukan dan memperbaiki query PostgreSQL yang lambat?',
      'Kapan Anda memilih memakai cache Redis, dan bagaimana menjaga datanya tetap konsisten?',
    ],
  },
  {
    key: 'uiux',
    company: 'lumbung',
    title: 'UI/UX Designer',
    department: 'Design',
    employmentType: 'full-time',
    description:
      'Merancang alur aplikasi mobile dan web untuk UMKM, dari riset pengguna sampai prototipe siap dikembangkan.',
    requirements: ['Figma', 'Riset pengguna', 'Design system', 'Prototyping', 'Usability testing'],
    weights: { technical: 0.4, communication: 0.35, culture: 0.25 },
    priority: 'standard',
    persona: 'Product Leader',
    minutes: 20,
    questions: [
      'Ceritakan proyek desain yang Anda banggakan, dari masalah sampai hasil akhirnya.',
      'Bagaimana Anda memvalidasi desain sebelum diserahkan ke engineer?',
      'Bagaimana Anda menanggapi masukan stakeholder yang bertentangan dengan temuan riset?',
    ],
  },
  {
    key: 'cs',
    company: 'sentosa',
    title: 'Customer Success Specialist',
    department: 'Customer Experience',
    employmentType: 'full-time',
    description:
      'Mendampingi mitra toko agar sukses memakai sistem kasir dan inventori, menangani eskalasi, serta menjaga retensi.',
    requirements: ['Komunikasi pelanggan', 'Penanganan komplain', 'CRM', 'Analisis churn sederhana'],
    weights: { technical: 0.2, communication: 0.5, culture: 0.3 },
    priority: 'standard',
    persona: 'Peer Engineer',
    minutes: 20,
    questions: [
      'Ceritakan saat Anda menenangkan pelanggan yang sangat kecewa. Apa yang Anda lakukan?',
      'Bagaimana Anda tahu seorang pelanggan berisiko berhenti berlangganan?',
      'Bagaimana Anda membagi waktu saat banyak tiket mendesak masuk bersamaan?',
    ],
  },
  {
    key: 'data',
    company: 'lumbung',
    title: 'Data Analyst',
    department: 'Data',
    employmentType: 'full-time',
    description:
      'Menyusun dashboard dan analisis untuk tim produk dan bisnis: funnel, retensi, dan eksperimen A/B.',
    requirements: ['SQL', 'Python / pandas', 'Looker Studio atau Tableau', 'Statistik dasar', 'A/B testing'],
    weights: { technical: 0.45, communication: 0.3, culture: 0.25 },
    priority: 'high',
    persona: 'Technical Advisor',
    minutes: 25,
    questions: [
      'Ceritakan analisis data yang mengubah keputusan bisnis. Bagaimana prosesnya?',
      'Bagaimana Anda memastikan angka di dashboard bisa dipercaya?',
      'Bagaimana Anda menjelaskan hasil A/B test yang tidak signifikan kepada tim produk?',
    ],
  },
  {
    key: 'bi',
    company: 'sentosa',
    title: 'Business Intelligence Analyst',
    department: 'Business Intelligence',
    employmentType: 'full-time',
    description: 'Mengelola laporan penjualan 120 toko dan membantu tim merchandising membaca tren permintaan.',
    requirements: ['SQL', 'Data modeling', 'Power BI', 'Forecasting dasar', 'Komunikasi data'],
    weights: { technical: 0.45, communication: 0.35, culture: 0.2 },
    priority: 'standard',
    persona: 'Product Leader',
    minutes: 20,
    questions: [
      'Ceritakan laporan atau dashboard yang paling sering dipakai tim Anda. Kenapa berguna?',
      'Bagaimana Anda menangani data penjualan yang tidak lengkap atau ganda?',
      'Bagaimana Anda memprioritaskan permintaan laporan dari banyak tim?',
    ],
  },
];

export const DEMO_USERS: DemoUser[] = [
  { key: 'recruiter', email: DEMO_RECRUITER_EMAIL, name: 'Rina Kusuma', role: 'recruiter' },
  {
    key: 'candidate',
    email: DEMO_CANDIDATE_EMAIL,
    name: 'Dimas Pratama',
    role: 'applicant',
    cv: [
      'Dimas Pratama - Data Analyst',
      'Email: kuantum-candidate-demo@yopmail.com | Bandung',
      'Ringkasan: 3 tahun di analitik produk e-commerce dan ritel.',
      'Pengalaman:',
      '- PT Kopi Kita Digital (2023-sekarang), Data Analyst: dashboard funnel di Looker Studio,',
      '  query SQL PostgreSQL & BigQuery, analisis retensi kohort, A/B test halaman checkout.',
      '- CV Maju Bersama (2021-2023), Junior BI Analyst: laporan penjualan Power BI untuk 40 toko,',
      '  pembersihan data penjualan dengan Python pandas.',
      'Keahlian: SQL, Python (pandas), Looker Studio, Power BI, statistik dasar, Node.js dasar.',
      'Pendidikan: S1 Statistika, Universitas Padjadjaran (2021).',
    ],
  },
  {
    key: 'ayu',
    email: 'kuantum-demo-ayu@yopmail.com',
    name: 'Ayu Lestari',
    role: 'applicant',
    cv: [
      'Ayu Lestari - Backend Engineer',
      'Jakarta | 5 tahun pengalaman',
      '- PT Bayar Cepat (2022-sekarang): Node.js/TypeScript, PostgreSQL, Redis, BullMQ.',
      '  Memimpin migrasi monolit ke layanan pembayaran terpisah, latency p95 turun 40%.',
      '- PT Toko Daring (2019-2022): REST API katalog, Jest, integration test, CI GitHub Actions.',
      'Keahlian: Node.js, TypeScript, PostgreSQL, Redis, Docker, desain API.',
    ],
  },
  {
    key: 'bima',
    email: 'kuantum-demo-bima@yopmail.com',
    name: 'Bima Saputra',
    role: 'applicant',
    cv: [
      'Bima Saputra - Software Engineer',
      'Surabaya | 2 tahun pengalaman',
      '- Startup logistik (2023-sekarang): Express.js, MySQL, integrasi API pihak ketiga.',
      '- Magang PT Sinar Teknologi (2022): PHP Laravel, maintenance website.',
      'Keahlian: JavaScript, Express.js, MySQL, Git. Belajar PostgreSQL dan Redis.',
    ],
  },
  {
    key: 'citra',
    email: 'kuantum-demo-citra@yopmail.com',
    name: 'Citra Maharani',
    role: 'applicant',
    cv: [
      'Citra Maharani - Product Designer',
      'Yogyakarta | 4 tahun pengalaman',
      '- PT Kasir Pintar (2022-sekarang): merancang ulang onboarding UMKM, aktivasi naik 23%.',
      '  Membangun design system di Figma yang dipakai 3 tim produk.',
      '- Agensi Kreatif Nusa (2020-2022): riset pengguna, wireframe, usability testing.',
      'Keahlian: Figma, riset pengguna, prototyping, design system, usability testing.',
    ],
  },
  {
    key: 'dani',
    email: 'kuantum-demo-dani@yopmail.com',
    name: 'Dani Wijaya',
    role: 'applicant',
    cv: [
      'Dani Wijaya - Customer Support Lead',
      'Medan | 4 tahun pengalaman',
      '- PT Langganan Mudah (2021-sekarang): memimpin 6 agen, CSAT 92%, Freshdesk & HubSpot.',
      '- Call center bank (2019-2021): penanganan komplain dan eskalasi.',
      'Keahlian: komunikasi pelanggan, CRM, coaching tim, laporan churn bulanan.',
    ],
  },
  {
    key: 'eka',
    email: 'kuantum-demo-eka@yopmail.com',
    name: 'Eka Putri',
    role: 'applicant',
    cv: [
      'Eka Putri - Customer Success Associate',
      'Bandung | 1 tahun pengalaman',
      '- SaaS akuntansi (2024-sekarang): onboarding pelanggan baru, webinar produk.',
      'Keahlian: komunikasi, Zendesk, Google Sheets.',
    ],
  },
  {
    key: 'fikri',
    email: 'kuantum-demo-fikri@yopmail.com',
    name: 'Fikri Ramadhan',
    role: 'applicant',
    cv: [
      'Fikri Ramadhan - Data Analyst',
      'Depok | 2 tahun pengalaman',
      '- Fintech pinjaman (2023-sekarang): SQL, Python, dashboard risiko kredit di Tableau.',
      'Keahlian: SQL, Python, Tableau, statistik, A/B testing.',
    ],
  },
  {
    key: 'gita',
    email: 'kuantum-demo-gita@yopmail.com',
    name: 'Gita Anjani',
    role: 'applicant',
    cv: [
      'Gita Anjani - UI Designer',
      'Malang | 1 tahun pengalaman',
      '- Freelance (2024-sekarang): desain landing page dan aplikasi mobile untuk 8 klien.',
      'Keahlian: Figma, ilustrasi, prototyping dasar.',
    ],
  },
  {
    key: 'hendra',
    email: 'kuantum-demo-hendra@yopmail.com',
    name: 'Hendra Gunawan',
    role: 'applicant',
    cv: [
      'Hendra Gunawan - Business Analyst',
      'Semarang | 3 tahun pengalaman',
      '- Distributor FMCG (2022-sekarang): laporan penjualan Excel & Power BI, SQL Server.',
      'Keahlian: SQL, Power BI, Excel lanjutan, presentasi bisnis.',
    ],
  },
];

const T = (q: string, a: string): DemoTurn[] => [
  ['assistant', q],
  ['user', a],
];

export const DEMO_APPLICATIONS: DemoApplication[] = [
  // --- Kandidat demo: undangan terbaru selalu relatif terhadap hari ini ---
  {
    key: 'candidate-data',
    user: 'candidate',
    job: 'data',
    appliedHoursAgo: 30,
    session: { status: 'invited', invitedHoursAgo: 2, expiresInHours: 72 },
  },
  {
    key: 'candidate-backend',
    user: 'candidate',
    job: 'backend',
    appliedHoursAgo: 52,
    session: { status: 'invited', invitedHoursAgo: 26, expiresInHours: 46 },
  },
  {
    key: 'candidate-bi',
    user: 'candidate',
    job: 'bi',
    appliedHoursAgo: 220,
    session: {
      status: 'completed',
      invitedHoursAgo: 170,
      expiresInHours: 720,
      score: 82,
      summary:
        'Analitis dan terstruktur. Kuat di SQL dan pembersihan data penjualan, komunikasi ke tim bisnis jelas. Perlu pendalaman forecasting.',
      strengths: ['Pembersihan data penjualan', 'SQL dan Power BI', 'Menjelaskan angka ke non-teknis'],
      redFlags: 'Pengalaman forecasting masih terbatas pada rata-rata bergerak sederhana.',
      transcript: [
        ['assistant', 'Halo Dimas, terima kasih sudah hadir. Saya akan menanyakan beberapa hal tentang pengalaman BI Anda. Siap?'],
        ['user', 'Siap, terima kasih atas kesempatannya.'],
        ...T(
          'Ceritakan laporan atau dashboard yang paling sering dipakai tim Anda. Kenapa berguna?',
          'Dashboard penjualan harian per toko di Power BI. Area manager membukanya tiap pagi untuk melihat toko yang penjualannya turun lebih dari 15 persen dibanding minggu lalu, jadi mereka bisa langsung telepon kepala tokonya.',
        ),
        ...T(
          'Bagaimana Anda menangani data penjualan yang tidak lengkap atau ganda?',
          'Saya buat aturan deduplikasi berdasarkan nomor struk dan waktu transaksi, lalu tandai toko yang datanya telat masuk. Di laporan, toko itu diberi label supaya tidak dianggap penjualannya turun.',
        ),
        ...T(
          'Bagaimana Anda memprioritaskan permintaan laporan dari banyak tim?',
          'Saya kumpulkan di satu papan, lalu urutkan berdasarkan keputusan apa yang bergantung pada laporan itu dan tenggatnya. Yang sifatnya sekali pakai saya arahkan ke template yang sudah ada.',
        ),
        ...T(
          'Pernah membuat proyeksi permintaan? Metodenya apa?',
          'Baru sederhana, pakai rata-rata bergerak 4 minggu dan penyesuaian musim Lebaran. Saya ingin belajar metode yang lebih baik seperti Prophet.',
        ),
        ['assistant', 'Terima kasih Dimas. Wawancara selesai, tim rekrutmen akan menghubungi Anda.'],
      ],
    },
  },

  // --- Pelamar untuk recruiter demo ---
  {
    key: 'ayu-backend',
    user: 'ayu',
    job: 'backend',
    appliedHoursAgo: 150,
    session: {
      status: 'completed',
      invitedHoursAgo: 130,
      expiresInHours: 720,
      score: 88,
      summary:
        'Sangat kuat secara teknis. Menjelaskan migrasi layanan pembayaran dengan angka konkret dan trade-off yang matang. Rekomendasi lanjut ke interview user.',
      strengths: ['Desain API dan migrasi bertahap', 'Optimasi PostgreSQL', 'Strategi cache Redis'],
      redFlags: 'Belum banyak pengalaman memimpin tim lebih dari 3 orang.',
      transcript: [
        ['assistant', 'Halo Ayu, selamat datang. Kita mulai dengan pengalaman backend Anda ya.'],
        ['user', 'Baik, siap.'],
        ...T(
          'Ceritakan API yang paling kompleks yang pernah Anda bangun. Apa tantangan terbesarnya?',
          'API pembayaran di PT Bayar Cepat. Tantangannya memecah monolit tanpa downtime. Kami pakai strangler pattern, endpoint dipindah satu per satu di balik feature flag, dan idempotency key supaya transaksi tidak dobel.',
        ),
        ...T(
          'Bagaimana Anda menemukan dan memperbaiki query PostgreSQL yang lambat?',
          'Mulai dari pg_stat_statements untuk cari query paling mahal, lalu EXPLAIN ANALYZE. Kasus terakhir ternyata sequential scan karena index komposit urutannya salah. Setelah diperbaiki, p95 turun dari 900 ke 120 milidetik.',
        ),
        ...T(
          'Kapan Anda memilih memakai cache Redis, dan bagaimana menjaga datanya tetap konsisten?',
          'Untuk data yang sering dibaca dan jarang berubah, seperti katalog. Saya pakai cache-aside dengan TTL pendek dan invalidasi lewat event saat data berubah. Untuk saldo, saya tidak pakai cache.',
        ),
        ['assistant', 'Jawaban yang jelas, terima kasih Ayu. Wawancara kita selesai.'],
      ],
    },
  },
  {
    key: 'bima-backend',
    user: 'bima',
    job: 'backend',
    appliedHoursAgo: 120,
    session: {
      status: 'completed',
      invitedHoursAgo: 100,
      expiresInHours: 720,
      score: 67,
      summary:
        'Antusias dan mau belajar, namun pengalaman PostgreSQL dan Redis masih terbatas. Jawaban teknis cenderung umum tanpa angka.',
      strengths: ['Integrasi API pihak ketiga', 'Motivasi belajar tinggi'],
      redFlags: 'Belum pernah menangani optimasi query atau cache di produksi.',
      transcript: [
        ['assistant', 'Halo Bima, terima kasih sudah bergabung. Kita mulai ya.'],
        ['user', 'Halo, siap.'],
        ...T(
          'Ceritakan API yang paling kompleks yang pernah Anda bangun. Apa tantangan terbesarnya?',
          'API pelacakan paket di startup logistik. Tantangannya integrasi dengan beberapa API kurir yang formatnya berbeda-beda, jadi saya buat adapter untuk tiap kurir.',
        ),
        ...T(
          'Bagaimana Anda menemukan dan memperbaiki query PostgreSQL yang lambat?',
          'Di kantor kami pakai MySQL. Biasanya saya tambahkan index kalau query lambat, tapi untuk PostgreSQL saya masih belajar.',
        ),
        ...T(
          'Kapan Anda memilih memakai cache Redis, dan bagaimana menjaga datanya tetap konsisten?',
          'Saya belum pernah pakai Redis di produksi, tapi saya tahu dipakai untuk mempercepat data yang sering diakses.',
        ),
        ['assistant', 'Terima kasih Bima, wawancara selesai.'],
      ],
    },
  },
  {
    key: 'citra-uiux',
    user: 'citra',
    job: 'uiux',
    appliedHoursAgo: 96,
    session: {
      status: 'completed',
      invitedHoursAgo: 80,
      expiresInHours: 720,
      score: 91,
      summary:
        'Kandidat terkuat untuk posisi desain. Proses berbasis riset, mengukur dampak, dan mampu bernegosiasi dengan stakeholder memakai data.',
      strengths: ['Riset pengguna dan validasi', 'Design system lintas tim', 'Komunikasi dengan stakeholder'],
      redFlags: 'Tidak ada red flag berarti.',
      transcript: [
        ['assistant', 'Halo Citra, senang bertemu. Mari kita bahas pengalaman desain Anda.'],
        ['user', 'Halo, terima kasih.'],
        ...T(
          'Ceritakan proyek desain yang Anda banggakan, dari masalah sampai hasil akhirnya.',
          'Onboarding UMKM di Kasir Pintar. Banyak pengguna berhenti di langkah input produk. Dari 12 wawancara, kami pecah jadi impor dari foto katalog dan langkah opsional. Aktivasi naik 23 persen dalam sebulan.',
        ),
        ...T(
          'Bagaimana Anda memvalidasi desain sebelum diserahkan ke engineer?',
          'Prototipe Figma diuji ke 5 pengguna dengan tugas spesifik, lalu saya catat titik bingungnya. Setelah itu review bersama engineer supaya komponen yang dipakai sudah ada di design system.',
        ),
        ...T(
          'Bagaimana Anda menanggapi masukan stakeholder yang bertentangan dengan temuan riset?',
          'Saya tunjukkan rekaman sesi pengguna dan angkanya, lalu tawarkan eksperimen kecil kalau masih ragu. Biasanya diskusinya jadi soal data, bukan selera.',
        ),
        ['assistant', 'Luar biasa, terima kasih Citra. Wawancara selesai.'],
      ],
    },
  },
  {
    key: 'dani-cs',
    user: 'dani',
    job: 'cs',
    appliedHoursAgo: 40,
    session: { status: 'in_progress', invitedHoursAgo: 20, expiresInHours: 52 },
  },
  {
    key: 'eka-cs',
    user: 'eka',
    job: 'cs',
    appliedHoursAgo: 30,
    session: { status: 'invited', invitedHoursAgo: 10, expiresInHours: 62 },
  },
  {
    key: 'fikri-data',
    user: 'fikri',
    job: 'data',
    appliedHoursAgo: 20,
    session: { status: 'invited', invitedHoursAgo: 5, expiresInHours: 67 },
  },
  // Lamaran tanpa sesi: recruiter bisa membuat sesi + mengirim email undangan saat demo.
  { key: 'gita-uiux', user: 'gita', job: 'uiux', appliedHoursAgo: 46 },
  { key: 'hendra-bi', user: 'hendra', job: 'bi', appliedHoursAgo: 18 },
];
