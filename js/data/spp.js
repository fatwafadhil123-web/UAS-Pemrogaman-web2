/* data/spp.js - data biaya kuliah (SPP) dummy: mahasiswa, cicilan per semester, dan kode tagihan.
   Cicilan yang dibayar lewat aplikasi dicatat di state.sppPaid (key = id cicilan). */
(function (BK) {
  'use strict';

  /**
   * Buat daftar cicilan untuk satu mahasiswa.
   * amounts: jumlah tiap cicilan, paidNos: nomor cicilan yang sudah lunas.
   */
  function installments(nim, semesterLabel, amounts, paidNos) {
    return amounts.map((amount, i) => {
      const no = i + 1;
      return {
        id: `${nim}-${no}`,
        no,
        description: `SPP Semester ${semesterLabel} - Cicilan ke-${no}`,
        amount,
        status: paidNos.includes(no) ? 'lunas' : 'belum',
      };
    });
  }

  const students = {
    // NIM wajib sesuai spesifikasi: 7 cicilan, 3 lunas 4 belum
    '231011401061': {
      nim: '231011401061', name: 'Fatwa Fadhil Ramadhani', prodi: 'Teknik Informatika', semester: 'Ganjil 2026/2027',
      installments: installments('231011401061', 'Ganjil 2026/2027',
        [1500000, 750000, 750000, 750000, 750000, 750000, 750000], [1, 2, 3]),
      bills: [
        { code: '986248962486438', name: 'Tagihan UTS', semester: '20252', status: 'belum' },
        { code: '986248962486521', name: 'Tagihan UAS', semester: '20252', status: 'belum' },
        { code: '986248962486604', name: 'Tagihan Praktikum', semester: '20251', status: 'lunas' },
      ],
    },
    // 6 cicilan, 2 lunas 4 belum
    '231011401072': {
      nim: '231011401072', name: 'Rina Amelia', prodi: 'Sistem Informasi', semester: 'Ganjil 2026/2027',
      installments: installments('231011401072', 'Ganjil 2026/2027',
        [1200000, 600000, 600000, 600000, 600000, 600000], [1, 2]),
      bills: [
        { code: '986248962487115', name: 'Tagihan UTS', semester: '20252', status: 'lunas' },
        { code: '986248962487298', name: 'Tagihan UAS', semester: '20252', status: 'belum' },
      ],
    },
    // 8 cicilan, semuanya sudah lunas (untuk menguji kasus "semua cicilan lunas")
    '231011401085': {
      nim: '231011401085', name: 'Dimas Pratama', prodi: 'Teknik Informatika', semester: 'Ganjil 2026/2027',
      installments: installments('231011401085', 'Ganjil 2026/2027',
        [1000000, 500000, 500000, 500000, 500000, 500000, 500000, 500000], [1, 2, 3, 4, 5, 6, 7, 8]),
      bills: [
        { code: '986248962488347', name: 'Tagihan UTS', semester: '20252', status: 'lunas' },
        { code: '986248962488452', name: 'Tagihan Skripsi', semester: '20261', status: 'belum' },
      ],
    },
  };

  const STATUS_LABEL = { lunas: 'Lunas', belum: 'Belum Lunas' };

  /** Cari mahasiswa dari NIM. Tidak terdaftar -> null */
  const findStudent = (nim) => students[String(nim ?? '').trim()] || null;

  /** Cari kode tagihan (15 digit) di semua mahasiswa. Hasil: { ...tagihan, nim, studentName } atau null */
  function findBill(code) {
    const key = String(code ?? '').trim();
    for (const s of Object.values(students)) {
      const hit = s.bills.find((b) => b.code === key);
      if (hit) return { ...hit, nim: s.nim, studentName: s.name };
    }
    return null;
  }

  /** Cicilan sudah lunas? (dari data awal atau sudah dibayar lewat aplikasi) */
  const isPaid = (item, sppPaid = {}) => item.status === 'lunas' || Boolean(sppPaid[item.id]);

  BK.data.spp = { students, STATUS_LABEL, findStudent, findBill, isPaid };
})(window.BK);