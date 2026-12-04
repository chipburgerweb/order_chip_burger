export interface BandaAcehPlace {
  title: string;
  subtitle: string;
  category: string;
  lat: number;
  lng: number;
  keywords: string[];
}

export interface AddressSuggestion {
  title: string;
  subtitle: string;
  category: string;
  displayName: string;
  lat: number;
  lng: number;
  source: 'local' | 'osm';
}

/**
 * Curated instant local index for Banda Aceh & surrounding Aceh Besar areas.
 * Provides 0ms search-as-you-type autocomplete (100% free, zero API keys).
 */
export const BANDA_ACEH_PLACES: BandaAcehPlace[] = [
  // Kecamatan Jaya Baru (Area Dapur Chip Burger)
  {
    title: 'Gampong Lamjamee',
    subtitle: 'Kec. Jaya Baru, Banda Aceh 23234',
    category: 'Gampong',
    lat: 5.5396,
    lng: 95.3015,
    keywords: ['lamjamee', 'lamjame', 'jaya baru', 'dapur chip burger'],
  },
  {
    title: 'Gampong Bitai',
    subtitle: 'Kec. Jaya Baru, Banda Aceh 23234',
    category: 'Gampong',
    lat: 5.5458,
    lng: 95.3032,
    keywords: ['bitai', 'jaya baru'],
  },
  {
    title: 'Gampong Ulee Pata',
    subtitle: 'Kec. Jaya Baru, Banda Aceh 23233',
    category: 'Gampong',
    lat: 5.5364,
    lng: 95.2948,
    keywords: ['ulee pata', 'ule pata', 'jaya baru'],
  },
  {
    title: 'Gampong Punge Blang Cut',
    subtitle: 'Kec. Jaya Baru, Banda Aceh 23234',
    category: 'Gampong',
    lat: 5.5481,
    lng: 95.3076,
    keywords: ['punge blang cut', 'punge', 'pltd apung', 'kapal apung', 'jaya baru'],
  },
  {
    title: 'Museum PLTD Apung',
    subtitle: 'Punge Blang Cut, Kec. Jaya Baru, Banda Aceh',
    category: 'Landmark',
    lat: 5.5469,
    lng: 95.3069,
    keywords: ['pltd apung', 'kapal apung', 'punge', 'jaya baru'],
  },
  {
    title: 'Gampong Lampoh Daya',
    subtitle: 'Kec. Jaya Baru, Banda Aceh 23234',
    category: 'Gampong',
    lat: 5.5435,
    lng: 95.2981,
    keywords: ['lampoh daya', 'lampoh', 'jaya baru'],
  },
  {
    title: 'Gampong Lamtemen Timur',
    subtitle: 'Kec. Jaya Baru, Banda Aceh 23232',
    category: 'Gampong',
    lat: 5.5392,
    lng: 95.3095,
    keywords: ['lamtemen timur', 'lamtemen', 'jaya baru'],
  },
  {
    title: 'Gampong Lamtemen Barat',
    subtitle: 'Kec. Jaya Baru, Banda Aceh 23232',
    category: 'Gampong',
    lat: 5.5382,
    lng: 95.3052,
    keywords: ['lamtemen barat', 'lamtemen', 'jaya baru'],
  },
  {
    title: 'Gampong Emperom',
    subtitle: 'Kec. Jaya Baru, Banda Aceh 23235',
    category: 'Gampong',
    lat: 5.5446,
    lng: 95.3019,
    keywords: ['emperom', 'jaya baru'],
  },
  {
    title: 'Gampong Geuceu Meunara',
    subtitle: 'Kec. Jaya Baru, Banda Aceh 23239',
    category: 'Gampong',
    lat: 5.5335,
    lng: 95.3082,
    keywords: ['geuceu meunara', 'geuceu', 'jaya baru'],
  },

  // Kecamatan Baiturrahman
  {
    title: 'Masjid Raya Baiturrahman',
    subtitle: 'Jl. Moh. Jam, Kampung Baru, Kec. Baiturrahman, Banda Aceh',
    category: 'Masjid',
    lat: 5.5536,
    lng: 95.3172,
    keywords: ['masjid raya', 'baiturrahman', 'kampung baru', 'pusat kota'],
  },
  {
    title: 'Lapangan Blang Padang',
    subtitle: 'Jl. Iskandar Muda, Kampung Baru, Kec. Baiturrahman, Banda Aceh',
    category: 'Landmark',
    lat: 5.5503,
    lng: 95.3133,
    keywords: ['blang padang', 'lapangan', 'iskandar muda', 'museum tsunami'],
  },
  {
    title: 'Museum Tsunami Aceh',
    subtitle: 'Jl. Sultan Iskandar Muda, Sukaramai, Kec. Baiturrahman, Banda Aceh',
    category: 'Landmark',
    lat: 5.5477,
    lng: 95.3125,
    keywords: ['museum tsunami', 'sukaramai', 'blower', 'iskandar muda'],
  },
  {
    title: 'Jalan Teuku Umar',
    subtitle: 'Setui – Sukaramai, Kec. Baiturrahman, Banda Aceh',
    category: 'Jalan',
    lat: 5.5445,
    lng: 95.3156,
    keywords: ['teuku umar', 't umar', 'setui', 'seutui', 'sukaramai', 'suzuya'],
  },
  {
    title: 'Suzuya Mall Banda Aceh',
    subtitle: 'Jl. Teuku Umar, Lamtemen Timur / Setui, Banda Aceh',
    category: 'Mall',
    lat: 5.5419,
    lng: 95.3134,
    keywords: ['suzuya', 'mall', 'teuku umar', 'setui', 'seutui'],
  },
  {
    title: 'Gampong Setui (Seutui)',
    subtitle: 'Kec. Baiturrahman, Banda Aceh 23243',
    category: 'Gampong',
    lat: 5.5441,
    lng: 95.3154,
    keywords: ['setui', 'seutui', 'baiturrahman'],
  },
  {
    title: 'Gampong Sukaramai (Blower)',
    subtitle: 'Kec. Baiturrahman, Banda Aceh 23243',
    category: 'Gampong',
    lat: 5.5469,
    lng: 95.3151,
    keywords: ['sukaramai', 'blower', 'baiturrahman'],
  },
  {
    title: 'Gampong Neusu Jaya',
    subtitle: 'Kec. Baiturrahman, Banda Aceh 23244',
    category: 'Gampong',
    lat: 5.5426,
    lng: 95.3212,
    keywords: ['neusu jaya', 'neusu', 'baiturrahman', 'pasar neusu'],
  },
  {
    title: 'Gampong Neusu Aceh',
    subtitle: 'Kec. Baiturrahman, Banda Aceh 23244',
    category: 'Gampong',
    lat: 5.5453,
    lng: 95.3218,
    keywords: ['neusu aceh', 'neusu', 'baiturrahman'],
  },
  {
    title: 'Gampong Peuniti',
    subtitle: 'Kec. Baiturrahman, Banda Aceh 23241',
    category: 'Gampong',
    lat: 5.5489,
    lng: 95.3204,
    keywords: ['peuniti', 'baiturrahman', 'taman sari', 'simpang jam'],
  },
  {
    title: 'Simpang Jam Banda Aceh',
    subtitle: 'Jl. Teuku Umar / Jl. Sultan Iskandar Muda, Baiturrahman',
    category: 'Simpang',
    lat: 5.5483,
    lng: 95.3168,
    keywords: ['simpang jam', 'simp jam', 'baiturrahman', 'peuniti'],
  },
  {
    title: 'Gampong Kampung Baru',
    subtitle: 'Kec. Baiturrahman, Banda Aceh 23242',
    category: 'Gampong',
    lat: 5.5531,
    lng: 95.3166,
    keywords: ['kampung baru', 'kp baru', 'baiturrahman', 'pasar aceh'],
  },
  {
    title: 'Pasar Aceh',
    subtitle: 'Jl. Diponegoro, Kampung Baru, Kec. Baiturrahman, Banda Aceh',
    category: 'Pasar',
    lat: 5.5546,
    lng: 95.3186,
    keywords: ['pasar aceh', 'diponegoro', 'kampung baru'],
  },
  {
    title: 'Gampong Ateuk Pahlawan',
    subtitle: 'Kec. Baiturrahman, Banda Aceh 23241',
    category: 'Gampong',
    lat: 5.5458,
    lng: 95.3256,
    keywords: ['ateuk pahlawan', 'ateuk', 'baiturrahman'],
  },
  {
    title: 'Gampong Ateuk Munjeng',
    subtitle: 'Kec. Baiturrahman, Banda Aceh 23244',
    category: 'Gampong',
    lat: 5.5408,
    lng: 95.3251,
    keywords: ['ateuk munjeng', 'ateuk', 'baiturrahman'],
  },

  // Kecamatan Meuraxa & Kuta Raja
  {
    title: 'Gampong Punge Jurong',
    subtitle: 'Kec. Meuraxa, Banda Aceh 23234',
    category: 'Gampong',
    lat: 5.5517,
    lng: 95.3065,
    keywords: ['punge jurong', 'punge', 'meuraxa'],
  },
  {
    title: 'Pelabuhan Ulee Lheue',
    subtitle: 'Jl. Sultan Iskandar Muda, Ulee Lheue, Kec. Meuraxa, Banda Aceh',
    category: 'Landmark',
    lat: 5.5621,
    lng: 95.2869,
    keywords: ['ulee lheue', 'ule lheu', 'pelabuhan', 'pantai', 'meuraxa'],
  },
  {
    title: 'Gampong Blang Oi',
    subtitle: 'Kec. Meuraxa, Banda Aceh 23233',
    category: 'Gampong',
    lat: 5.5542,
    lng: 95.2989,
    keywords: ['blang oi', 'blangoi', 'meuraxa'],
  },
  {
    title: 'Gampong Lambung',
    subtitle: 'Kec. Meuraxa, Banda Aceh 23233',
    category: 'Gampong',
    lat: 5.5558,
    lng: 95.2947,
    keywords: ['lambung', 'meuraxa'],
  },
  {
    title: 'Gampong Merduati',
    subtitle: 'Kec. Kuta Raja, Banda Aceh 23128',
    category: 'Gampong',
    lat: 5.5567,
    lng: 95.3145,
    keywords: ['merduati', 'kuta raja'],
  },
  {
    title: 'Gampong Keudah',
    subtitle: 'Kec. Kuta Raja, Banda Aceh 23128',
    category: 'Gampong',
    lat: 5.5579,
    lng: 95.3175,
    keywords: ['keudah', 'kuta raja'],
  },
  {
    title: 'Gampong Lampaseh Kota',
    subtitle: 'Kec. Kuta Raja, Banda Aceh 23129',
    category: 'Gampong',
    lat: 5.5577,
    lng: 95.3106,
    keywords: ['lampaseh kota', 'lampaseh', 'kuta raja'],
  },
  {
    title: 'Gampong Gampong Jawa',
    subtitle: 'Kec. Kuta Raja, Banda Aceh 23129',
    category: 'Gampong',
    lat: 5.5665,
    lng: 95.3136,
    keywords: ['gampong jawa', 'gp jawa', 'kuta raja'],
  },

  // Kecamatan Banda Raya & Lueng Bata
  {
    title: 'Gampong Geuceu Komplek',
    subtitle: 'Kec. Banda Raya, Banda Aceh 23239',
    category: 'Gampong',
    lat: 5.5297,
    lng: 95.3108,
    keywords: ['geuceu komplek', 'geuceu', 'banda raya'],
  },
  {
    title: 'Gampong Geuceu Iniem',
    subtitle: 'Kec. Banda Raya, Banda Aceh 23239',
    category: 'Gampong',
    lat: 5.5256,
    lng: 95.3135,
    keywords: ['geuceu iniem', 'geuceu', 'banda raya'],
  },
  {
    title: 'RSUD Meuraxa Banda Aceh',
    subtitle: 'Jl. Soekarno-Hatta, Mibo, Kec. Banda Raya, Banda Aceh',
    category: 'Rumah Sakit',
    lat: 5.5228,
    lng: 95.3189,
    keywords: ['rsud meuraxa', 'rsu meuraxa', 'rumah sakit meuraxa', 'mibo', 'soekarno hatta'],
  },
  {
    title: 'Gampong Lhong Raya',
    subtitle: 'Kec. Banda Raya, Banda Aceh 23238',
    category: 'Gampong',
    lat: 5.5349,
    lng: 95.3185,
    keywords: ['lhong raya', 'stadion harapan bangsa', 'banda raya'],
  },
  {
    title: 'Stadion Harapan Bangsa',
    subtitle: 'Lhong Raya, Kec. Banda Raya, Banda Aceh',
    category: 'Landmark',
    lat: 5.5326,
    lng: 95.3197,
    keywords: ['stadion harapan bangsa', 'shb', 'lhong raya', 'banda raya'],
  },
  {
    title: 'Gampong Lampeuot',
    subtitle: 'Kec. Banda Raya, Banda Aceh 23238',
    category: 'Gampong',
    lat: 5.5293,
    lng: 95.3204,
    keywords: ['lampeuot', 'lampeot', 'banda raya'],
  },
  {
    title: 'Gampong Mibo',
    subtitle: 'Kec. Banda Raya, Banda Aceh 23238',
    category: 'Gampong',
    lat: 5.5236,
    lng: 95.3168,
    keywords: ['mibo', 'banda raya', 'soekarno hatta'],
  },
  {
    title: 'Terminal Batoh',
    subtitle: 'Jl. Dr. Mr. Mohd Hasan, Batoh, Kec. Lueng Bata, Banda Aceh',
    category: 'Landmark',
    lat: 5.5269,
    lng: 95.3318,
    keywords: ['terminal batoh', 'batoh', 'lueng bata', 'mohd hasan'],
  },
  {
    title: 'Gampong Batoh',
    subtitle: 'Kec. Lueng Bata, Banda Aceh 23245',
    category: 'Gampong',
    lat: 5.5307,
    lng: 95.3324,
    keywords: ['batoh', 'lueng bata', 'mohd hasan'],
  },
  {
    title: 'Gampong Lueng Bata',
    subtitle: 'Kec. Lueng Bata, Banda Aceh 23247',
    category: 'Gampong',
    lat: 5.5356,
    lng: 95.3338,
    keywords: ['lueng bata', 'leung bata'],
  },
  {
    title: 'Simpang Surabaya',
    subtitle: 'Jl. T. Imum Lueng Bata, Kec. Lueng Bata, Banda Aceh',
    category: 'Simpang',
    lat: 5.5419,
    lng: 95.3301,
    keywords: ['simpang surabaya', 'simp surabaya', 'flyover', 'lueng bata'],
  },
  {
    title: 'Gampong Lamdom',
    subtitle: 'Kec. Lueng Bata, Banda Aceh 23246',
    category: 'Gampong',
    lat: 5.5245,
    lng: 95.3372,
    keywords: ['lamdom', 'lueng bata'],
  },
  {
    title: 'Gampong Lamseupeung',
    subtitle: 'Kec. Lueng Bata, Banda Aceh 23247',
    category: 'Gampong',
    lat: 5.5403,
    lng: 95.3328,
    keywords: ['lamseupeung', 'lamseupeng', 'lueng bata'],
  },
  {
    title: 'Jalan Dr. Mr. Mohd Hasan (Batoh)',
    subtitle: 'Kec. Lueng Bata, Banda Aceh',
    category: 'Jalan',
    lat: 5.5318,
    lng: 95.3292,
    keywords: ['mohd hasan', 'mr hasan', 'batoh', 'lueng bata'],
  },

  // Kecamatan Kuta Alam
  {
    title: 'Peunayong',
    subtitle: 'Kec. Kuta Alam, Banda Aceh 23122',
    category: 'Gampong',
    lat: 5.5582,
    lng: 95.3219,
    keywords: ['peunayong', 'penayong', 'kuta alam', 'rex peunayong'],
  },
  {
    title: 'Simpang Lima Banda Aceh',
    subtitle: 'Jl. Tgk. Daud Beureueh, Kuta Alam, Banda Aceh',
    category: 'Simpang',
    lat: 5.5541,
    lng: 95.3257,
    keywords: ['simpang lima', 'simp 5', 'daud beureueh', 'kuta alam'],
  },
  {
    title: 'Jalan Tgk. Daud Beureueh',
    subtitle: 'Simpang Lima – Lampineung, Kec. Kuta Alam, Banda Aceh',
    category: 'Jalan',
    lat: 5.5588,
    lng: 95.3341,
    keywords: ['daud beureueh', 'beureuh', 'kuta alam', 'lampineung', 'beurawe'],
  },
  {
    title: 'RSUD dr. Zainoel Abidin (RSUDZA)',
    subtitle: 'Jl. Tgk. Daud Beureueh No. 108, Bandar Baru, Kec. Kuta Alam',
    category: 'Rumah Sakit',
    lat: 5.5637,
    lng: 95.3376,
    keywords: ['rsudza', 'rsza', 'zainoel abidin', 'rumah sakit umum', 'lampineung', 'bandar baru'],
  },
  {
    title: 'Gampong Lampineung / Bandar Baru',
    subtitle: 'Kec. Kuta Alam, Banda Aceh 23126',
    category: 'Gampong',
    lat: 5.5625,
    lng: 95.3361,
    keywords: ['lampineung', 'lampineng', 'bandar baru', 'kuta alam', 'kantor gubernur'],
  },
  {
    title: 'Gampong Beurawe',
    subtitle: 'Kec. Kuta Alam, Banda Aceh 23124',
    category: 'Gampong',
    lat: 5.5553,
    lng: 95.3324,
    keywords: ['beurawe', 'berawe', 'kuta alam'],
  },
  {
    title: 'Gampong Laksana',
    subtitle: 'Kec. Kuta Alam, Banda Aceh 23122',
    category: 'Gampong',
    lat: 5.5559,
    lng: 95.3249,
    keywords: ['laksana', 'kuta alam'],
  },
  {
    title: 'Gampong Kuta Alam',
    subtitle: 'Kec. Kuta Alam, Banda Aceh 23121',
    category: 'Gampong',
    lat: 5.5612,
    lng: 95.3278,
    keywords: ['kuta alam', 'kutalam'],
  },
  {
    title: 'Gampong Lambaro Skep',
    subtitle: 'Kec. Kuta Alam, Banda Aceh 23126',
    category: 'Gampong',
    lat: 5.5665,
    lng: 95.3327,
    keywords: ['lambaro skep', 'skep', 'kuta alam'],
  },
  {
    title: 'Hermes Palace Hotel Banda Aceh',
    subtitle: 'Jl. T. Panglima Nyak Makam, Lambhuk, Kec. Ulee Kareng',
    category: 'Hotel',
    lat: 5.5551,
    lng: 95.3444,
    keywords: ['hermes', 'hermes palace', 'lambhuk', 'nyak makam'],
  },
  {
    title: 'Jalan T. Panglima Nyak Makam',
    subtitle: 'Lampineung – Lambhuk, Banda Aceh',
    category: 'Jalan',
    lat: 5.5567,
    lng: 95.3422,
    keywords: ['nyak makam', 'panglima nyak makam', 'lambhuk', 'lampineung', 'bpkp'],
  },

  // Kecamatan Ulee Kareng
  {
    title: 'Simpang Tujuh Ulee Kareng',
    subtitle: 'Jl. T. Iskandar, Kec. Ulee Kareng, Banda Aceh',
    category: 'Simpang',
    lat: 5.5515,
    lng: 95.3519,
    keywords: ['ulee kareng', 'ule kareng', 'simpang tujuh', 'solong', 'kopi'],
  },
  {
    title: 'Gampong Lambhuk',
    subtitle: 'Kec. Ulee Kareng, Banda Aceh 23118',
    category: 'Gampong',
    lat: 5.5535,
    lng: 95.3446,
    keywords: ['lambhuk', 'lambuk', 'ulee kareng'],
  },
  {
    title: 'Gampong Ie Masen Ulee Kareng',
    subtitle: 'Kec. Ulee Kareng, Banda Aceh 23117',
    category: 'Gampong',
    lat: 5.5542,
    lng: 95.3526,
    keywords: ['ie masen', 'iemasen', 'ulee kareng'],
  },
  {
    title: 'Gampong Pango Raya',
    subtitle: 'Kec. Ulee Kareng, Banda Aceh 23119',
    category: 'Gampong',
    lat: 5.5419,
    lng: 95.3525,
    keywords: ['pango raya', 'pango', 'ulee kareng'],
  },
  {
    title: 'Gampong Lamglumpang',
    subtitle: 'Kec. Ulee Kareng, Banda Aceh 23116',
    category: 'Gampong',
    lat: 5.5508,
    lng: 95.3596,
    keywords: ['lamglumpang', 'ulee kareng'],
  },
  {
    title: 'Gampong Ceurih',
    subtitle: 'Kec. Ulee Kareng, Banda Aceh 23117',
    category: 'Gampong',
    lat: 5.5494,
    lng: 95.3547,
    keywords: ['ceurih', 'ulee kareng'],
  },

  // Kecamatan Syiah Kuala & Darussalam
  {
    title: 'Universitas Syiah Kuala (USK / Unsyiah)',
    subtitle: 'Kopelma Darussalam, Kec. Syiah Kuala, Banda Aceh 23111',
    category: 'Kampus',
    lat: 5.5714,
    lng: 95.3694,
    keywords: ['usk', 'unsyiah', 'syiah kuala', 'darussalam', 'kopelma', 'kampus'],
  },
  {
    title: 'UIN Ar-Raniry Banda Aceh',
    subtitle: 'Kopelma Darussalam, Kec. Syiah Kuala, Banda Aceh 23111',
    category: 'Kampus',
    lat: 5.5762,
    lng: 95.3679,
    keywords: ['uin', 'ar raniry', 'arraniry', 'iain', 'darussalam', 'kopelma', 'kampus'],
  },
  {
    title: 'Gampong Kopelma Darussalam',
    subtitle: 'Kec. Syiah Kuala, Banda Aceh 23111',
    category: 'Gampong',
    lat: 5.5734,
    lng: 95.3672,
    keywords: ['kopelma', 'darussalam', 'syiah kuala'],
  },
  {
    title: 'Gampong Lamnyong (Ie Masen Kayee Adang)',
    subtitle: 'Jl. T. Nyak Arief, Kec. Syiah Kuala, Banda Aceh',
    category: 'Gampong',
    lat: 5.5681,
    lng: 95.3543,
    keywords: ['lamnyong', 'kayee adang', 'nyak arief', 'syiah kuala'],
  },
  {
    title: 'Gampong Pineung',
    subtitle: 'Kec. Syiah Kuala, Banda Aceh 23116',
    category: 'Gampong',
    lat: 5.5664,
    lng: 95.3442,
    keywords: ['pineung', 'pineng', 'syiah kuala'],
  },
  {
    title: 'Gampong Prada (Lamgugob)',
    subtitle: 'Kec. Syiah Kuala, Banda Aceh 23115',
    category: 'Gampong',
    lat: 5.5692,
    lng: 95.3474,
    keywords: ['prada', 'lamgugob', 'syiah kuala'],
  },
  {
    title: 'Gampong Rukoh',
    subtitle: 'Kec. Syiah Kuala, Banda Aceh 23112',
    category: 'Gampong',
    lat: 5.5778,
    lng: 95.3578,
    keywords: ['rukoh', 'syiah kuala', 'darussalam'],
  },
  {
    title: 'Gampong Jeulingke',
    subtitle: 'Kec. Syiah Kuala, Banda Aceh 23114',
    category: 'Gampong',
    lat: 5.5754,
    lng: 95.3461,
    keywords: ['jeulingke', 'jelingke', 'syiah kuala'],
  },
  {
    title: 'Gampong Tibang',
    subtitle: 'Kec. Syiah Kuala, Banda Aceh 23114',
    category: 'Gampong',
    lat: 5.5825,
    lng: 95.3447,
    keywords: ['tibang', 'syiah kuala'],
  },
  {
    title: 'Gampong Alue Naga',
    subtitle: 'Kec. Syiah Kuala, Banda Aceh 23113',
    category: 'Gampong',
    lat: 5.5912,
    lng: 95.3539,
    keywords: ['alue naga', 'alunaga', 'syiah kuala'],
  },

  // Perbatasan Aceh Besar yang dekat Banda Aceh
  {
    title: 'Ajun Jeumpet (Peukan Bada)',
    subtitle: 'Jl. Cut Nyak Dhien, Peukan Bada, Aceh Besar',
    category: 'Area',
    lat: 5.5292,
    lng: 95.2916,
    keywords: ['ajun', 'jeumpet', 'peukan bada', 'cut nyak dhien'],
  },
  {
    title: 'Ketapang Dua (Darul Imarah)',
    subtitle: 'Kec. Darul Imarah, Aceh Besar',
    category: 'Area',
    lat: 5.5189,
    lng: 95.3082,
    keywords: ['ketapang', 'keutapang', 'darul imarah', 'mata ie'],
  },
  {
    title: 'Lampeuneurut (Darul Imarah)',
    subtitle: 'Jl. Soekarno-Hatta, Darul Imarah, Aceh Besar',
    category: 'Area',
    lat: 5.5128,
    lng: 95.3189,
    keywords: ['lampeuneurut', 'lampeunerut', 'darul imarah'],
  },
  {
    title: 'Pasar Lambaro (Ingin Jaya)',
    subtitle: 'Jl. Banda Aceh – Medan, Ingin Jaya, Aceh Besar',
    category: 'Pasar',
    lat: 5.5038,
    lng: 95.3466,
    keywords: ['lambaro', 'pasar lambaro', 'ingin jaya'],
  },
  {
    title: 'Tungkop (Darussalam)',
    subtitle: 'Kec. Darussalam, Aceh Besar',
    category: 'Area',
    lat: 5.5655,
    lng: 95.3834,
    keywords: ['tungkop', 'darussalam', 'aceh besar'],
  },
];

/**
 * Normalizes Indonesian address abbreviations and strips house numbers/patokan filler
 * so keywords match reliably even when users type full street + house number.
 */
export function normalizeAddressQuery(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\b(jln|jl)\.?\s+/g, 'jalan ')
    .replace(/\b(gp|gamp)\.?\s+/g, 'gampong ')
    .replace(/\b(lr|lrg)\.?\s+/g, 'lorong ')
    .replace(/\b(gg)\.?\s+/g, 'gang ')
    .replace(/\b(simp)\.?\s+/g, 'simpang ')
    .replace(/\b(kec)\.?\s+/g, 'kecamatan ')
    .replace(/\b(komp)\.?\s+/g, 'komplek ')
    .replace(/\b(rsza|rsudza)\b/g, 'rsudza zainoel abidin')
    .replace(/\b(unsyiah|usk)\b/g, 'usk universitas syiah kuala')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extracts core location keywords by stripping house numbers ("no 12", "rt 01", "depan ...")
 * so external geocoders still hit the right street/gampong when user writes a full address.
 */
export function extractSearchableLocationQuery(raw: string): string {
  const cleaned = raw
    .replace(/\b(no|nomor|nmr)\.?\s*[a-z0-9/-]+/gi, ' ')
    .replace(/\b(rt|rw)\.?\s*\d+/gi, ' ')
    .replace(/\b(blok|blk)\.?\s*[a-z0-9-]+/gi, ' ')
    .replace(/\b(depan|dekat|samping|belakang|seberang|pagar|rumah|warna)\b.*$/i, ' ')
    .replace(/\b(jln|jl)\.?\s+/gi, 'Jalan ')
    .replace(/\b(gp)\.?\s+/gi, 'Gampong ')
    .replace(/\b(lr|lrg)\.?\s+/gi, 'Lorong ')
    .replace(/\b(simp)\.?\s+/gi, 'Simpang ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length >= 2 ? cleaned : raw.trim();
}

/**
 * Instant 0ms local fuzzy/token search across Banda Aceh places.
 */
export function searchLocalBandaAcehPlaces(rawQuery: string, limit = 6): AddressSuggestion[] {
  const norm = normalizeAddressQuery(rawQuery);
  if (norm.length < 2) return [];

  const tokens = norm
    .split(' ')
    .filter(
      (t) =>
        t.length >= 2 &&
        ![
          'jalan',
          'gampong',
          'lorong',
          'gang',
          'banda',
          'aceh',
          'kecamatan',
          'nomor',
          'no',
          'depan',
          'dekat',
          'samping',
        ].includes(t),
    );

  const effectiveTokens = tokens.length > 0 ? tokens : norm.split(' ').filter((t) => t.length >= 2);
  if (effectiveTokens.length === 0) return [];

  const scored: Array<{ place: BandaAcehPlace; score: number }> = [];

  for (const place of BANDA_ACEH_PLACES) {
    const titleNorm = place.title.toLowerCase();
    const subNorm = place.subtitle.toLowerCase();
    const kwJoined = place.keywords.join(' ').toLowerCase();
    const haystack = `${titleNorm} ${subNorm} ${kwJoined}`;

    let score = 0;
    let matchedTokens = 0;

    if (titleNorm.startsWith(norm)) score += 120;
    else if (titleNorm.includes(norm)) score += 90;
    else if (place.keywords.some((k) => k.startsWith(norm))) score += 85;
    else if (haystack.includes(norm)) score += 60;

    for (const tok of effectiveTokens) {
      if (titleNorm.startsWith(tok)) {
        score += 40;
        matchedTokens++;
      } else if (titleNorm.includes(tok)) {
        score += 30;
        matchedTokens++;
      } else if (place.keywords.some((k) => k.startsWith(tok))) {
        score += 28;
        matchedTokens++;
      } else if (haystack.includes(tok)) {
        score += 18;
        matchedTokens++;
      }
    }

    if (score > 0 && matchedTokens > 0) {
      // Bonus when all query tokens match
      if (matchedTokens === effectiveTokens.length) {
        score += 35;
      }
      scored.push({ place, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map(({ place }) => ({
    title: place.title,
    subtitle: place.subtitle,
    category: place.category,
    displayName: `${place.title}, ${place.subtitle}`,
    lat: place.lat,
    lng: place.lng,
    source: 'local',
  }));
}
