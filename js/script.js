/* Daily Dashboard - plain JavaScript, data saved in Local Storage */
(function () {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const simpan = {
    ambil(kunci, cadangan) {
      try { const v = JSON.parse(localStorage.getItem(kunci)); return v ?? cadangan; }
      catch (e) { return cadangan; }
    },
    tulis(kunci, nilai) {
      try { localStorage.setItem(kunci, JSON.stringify(nilai)); } catch (e) { /* storage full or blocked */ }
    }
  };
  const nol = (n) => String(n).padStart(2, '0');
  function buat(tag, props, ...anak) {
    const node = document.createElement(tag);
    Object.assign(node, props || {});
    anak.forEach((a) => node.append(a));
    return node;
  }
  function isiAngka(el, teks) {
    el.replaceChildren(...String(teks).split(/(\d+)/).filter(Boolean).map((bagian) =>
      /^\d+$/.test(bagian) ? buat('span', { className: 'angka', textContent: bagian }) : document.createTextNode(bagian)));
  }

  /* ---------- Light / dark theme ---------- */
  const akar = document.documentElement;
  const tombolTema = $('#tombolTema');
  function terapkanTema(tema) {
    akar.setAttribute('data-tema', tema);
    $('#labelTema').textContent = tema === 'gelap' ? 'Light' : 'Dark';
    tombolTema.setAttribute('aria-label', 'Switch to ' + (tema === 'gelap' ? 'light' : 'dark') + ' mode');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = tema === 'gelap' ? '#0B0A1F' : '#FFD35C';
  }
  terapkanTema(simpan.ambil('dasbor.tema', 'terang'));
  tombolTema.addEventListener('click', () => {
    const berikut = akar.getAttribute('data-tema') === 'gelap' ? 'terang' : 'gelap';
    terapkanTema(berikut);
    simpan.tulis('dasbor.tema', berikut);
  });

  /* ---------- Splash screen and start screen ---------- */
  const badan = document.body, splash = $('#splash'), layarMulai = $('#mulai'), tombolApp = $('#tombolMulaiApp');
  setTimeout(() => {
    splash.classList.add('keluar');
    setTimeout(() => {
      splash.hidden = true;
      layarMulai.hidden = false;
      badan.dataset.tahap = 'mulai';
      tombolApp.focus();
    }, 350);
  }, 1900);
  tombolApp.addEventListener('click', () => {
    badan.dataset.tahap = 'app';
    layarMulai.hidden = true;
    window.scrollTo(0, 0);
  });

  /* ---------- Greeting, clock, date, sun or moon ---------- */
  let namaPengguna = simpan.ambil('dasbor.nama', '');
  let tanggalTerakhir = '';
  function sapaanUntuk(jam) {
    if (jam >= 5 && jam < 12) return 'Good morning';
    if (jam >= 12 && jam < 17) return 'Good afternoon';
    if (jam >= 17 && jam < 21) return 'Good evening';
    return 'Good night';
  }
  function perbaruiJam() {
    const sekarang = new Date();
    const jam = sekarang.getHours();
    $('#jam').textContent = nol(jam) + ':' + nol(sekarang.getMinutes());
    $('#detik').textContent = nol(sekarang.getSeconds());
    $('#sapaan').textContent = sapaanUntuk(jam) + (namaPengguna ? ', ' + namaPengguna : '');
    $('#sampul').dataset.fase = (jam >= 5 && jam < 18) ? 'siang' : 'malam';
    const tanggal = sekarang.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    if (tanggal !== tanggalTerakhir) { tanggalTerakhir = tanggal; isiAngka($('#tanggal'), tanggal); }
  }
  perbaruiJam();
  setInterval(perbaruiJam, 1000);

  /* ---------- Name in the greeting ---------- */
  const tombolNama = $('#tombolNama'), formNama = $('#formNama'), inputNama = $('#inputNama');
  function tampilkanTombolNama() {
    tombolNama.textContent = namaPengguna ? 'Change name' : 'Add your name';
    tombolNama.hidden = false;
    formNama.hidden = true;
  }
  tombolNama.addEventListener('click', () => {
    tombolNama.hidden = true;
    formNama.hidden = false;
    inputNama.value = namaPengguna;
    inputNama.focus();
  });
  formNama.addEventListener('submit', (e) => {
    e.preventDefault();
    namaPengguna = inputNama.value.trim();
    simpan.tulis('dasbor.nama', namaPengguna);
    tampilkanTombolNama();
    perbaruiJam();
  });
  inputNama.addEventListener('keydown', (e) => { if (e.key === 'Escape') tampilkanTombolNama(); });
  tampilkanTombolNama();

  /* ---------- Task list ---------- */
  let tugas = simpan.ambil('dasbor.tugas', []);
  const daftarTugas = $('#daftarTugas');
  const simpanTugas = () => simpan.tulis('dasbor.tugas', tugas);

  let modeUrut = simpan.ambil('dasbor.urutan', 'baru');
  const pilihUrutan = $('#pilihUrutan');
  pilihUrutan.value = modeUrut;
  pilihUrutan.addEventListener('change', () => { modeUrut = pilihUrutan.value; simpan.tulis('dasbor.urutan', modeUrut); gambarTugas(); });
  function tugasTerurut() {
    const salinan = tugas.slice();
    if (modeUrut === 'lama') return salinan.sort((a, b) => a.id - b.id);
    if (modeUrut === 'abjad') return salinan.sort((a, b) => a.teks.localeCompare(b.teks, 'en', { sensitivity: 'base' }));
    if (modeUrut === 'belum') return salinan.sort((a, b) => (a.selesai - b.selesai) || (b.id - a.id));
    return salinan.sort((a, b) => b.id - a.id);
  }

  function gambarTugas() {
    daftarTugas.replaceChildren();
    tugasTerurut().forEach((t) => {
      const li = buat('li', { className: t.selesai ? 'selesai' : '' });
      const centang = buat('button', { className: 'centang', type: 'button' });
      centang.setAttribute('aria-label', (t.selesai ? 'Mark as not done: ' : 'Mark as done: ') + t.teks);
      centang.setAttribute('aria-pressed', String(t.selesai));
      centang.addEventListener('click', () => { t.selesai = !t.selesai; simpanTugas(); gambarTugas(); });

      const teks = buat('span', { className: 'teks-tugas', textContent: t.teks });
      const ubah = buat('button', { className: 'tombol-kecil', type: 'button', textContent: 'Edit' });
      ubah.addEventListener('click', () => mulaiUbah(li, t, teks, ubah));
      const hapus = buat('button', { className: 'tombol-kecil hapus', type: 'button', textContent: 'Delete' });
      hapus.setAttribute('aria-label', 'Delete task: ' + t.teks);
      hapus.addEventListener('click', () => { tugas = tugas.filter((x) => x.id !== t.id); simpanTugas(); gambarTugas(); });

      li.append(centang, teks, ubah, hapus);
      daftarTugas.append(li);
    });
    isiAngka($('#jumlahTugas'), tugas.filter((t) => !t.selesai).length + ' left');
    $('#tugasKosong').hidden = tugas.length > 0;
  }

  function mulaiUbah(li, tugasIni, elTeks, tombolUbah) {
    const isian = buat('input', { type: 'text', className: 'input-ubah', value: tugasIni.teks, maxLength: 120 });
    isian.setAttribute('aria-label', 'Edit task');
    li.replaceChild(isian, elTeks);
    tombolUbah.textContent = 'Save';
    isian.focus();
    isian.select();
    let tuntas = false;
    const akhiri = (simpanPerubahan) => {
      if (tuntas) return;
      tuntas = true;
      const nilai = isian.value.trim();
      if (simpanPerubahan && nilai) { tugasIni.teks = nilai; simpanTugas(); }
      gambarTugas();
    };
    isian.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') akhiri(true);
      if (e.key === 'Escape') akhiri(false);
    });
    isian.addEventListener('blur', () => akhiri(true));
  }

  $('#formTugas').addEventListener('submit', (e) => {
    e.preventDefault();
    const isian = $('#inputTugas');
    const nilai = isian.value.trim();
    if (!nilai) return;
    tugas.unshift({ id: Date.now(), teks: nilai, selesai: false });
    simpanTugas();
    gambarTugas();
    isian.value = '';
    isian.focus();
  });
  gambarTugas();

  /* ---------- Goals ---------- */
  let goal = simpan.ambil('dasbor.goal', []);
  const daftarGoal = $('#daftarGoal');
  const simpanGoal = () => simpan.tulis('dasbor.goal', goal);

  function teksTenggat(g) {
    if (!g.tenggat) return { teks: g.progres >= 100 ? 'Achieved' : 'No target date', lewat: false };
    const [y, m, d] = g.tenggat.split('-').map(Number);
    const hariIni = new Date(); hariIni.setHours(0, 0, 0, 0);
    const selisih = Math.round((new Date(y, m - 1, d) - hariIni) / 864e5);
    const tgl = new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    if (g.progres >= 100) return { teks: 'Achieved · target ' + tgl, lewat: false };
    if (selisih < 0) return { teks: 'Overdue by ' + (-selisih) + (selisih === -1 ? ' day' : ' days') + ' · ' + tgl, lewat: true };
    if (selisih === 0) return { teks: 'Due today · ' + tgl, lewat: false };
    if (selisih === 1) return { teks: 'Due tomorrow · ' + tgl, lewat: false };
    return { teks: selisih + ' days left · ' + tgl, lewat: false };
  }

  function gambarGoal() {
    daftarGoal.replaceChildren();
    goal.forEach((g) => {
      const tercapai = g.progres >= 100;
      const info = teksTenggat(g);
      const tenggat = buat('p', { className: 'tenggat-goal' + (info.lewat ? ' lewat' : '') });
      isiAngka(tenggat, info.teks);

      const hapus = buat('button', { className: 'tombol-kecil hapus', type: 'button', textContent: 'Delete' });
      hapus.setAttribute('aria-label', 'Delete goal: ' + g.nama);
      hapus.addEventListener('click', () => { goal = goal.filter((x) => x.id !== g.id); simpanGoal(); gambarGoal(); });

      const persen = buat('span', { className: 'persen' });
      isiAngka(persen, g.progres + '%');
      const geser = buat('input', { type: 'range', min: 0, max: 100, step: 5, value: g.progres });
      geser.setAttribute('aria-label', 'Progress for ' + g.nama);
      geser.addEventListener('input', () => { g.progres = Number(geser.value); isiAngka(persen, g.progres + '%'); simpanGoal(); });
      geser.addEventListener('change', gambarGoal);

      daftarGoal.append(buat('li', { className: tercapai ? 'goal-tercapai' : '' },
        buat('div', { className: 'baris-goal' }, buat('span', { className: 'nama-goal', textContent: g.nama }), hapus),
        tenggat,
        buat('div', { className: 'baris-progres' }, geser, persen)));
    });
    isiAngka($('#jumlahGoal'), goal.filter((g) => g.progres >= 100).length + ' achieved');
    $('#goalKosong').hidden = goal.length > 0;
  }

  $('#formGoal').addEventListener('submit', (e) => {
    e.preventDefault();
    const nama = $('#namaGoal').value.trim();
    if (!nama) return;
    goal.unshift({ id: Date.now(), nama, tenggat: $('#tenggatGoal').value, progres: 0 });
    simpanGoal();
    gambarGoal();
    e.target.reset();
    $('#namaGoal').focus();
  });
  gambarGoal();

  /* ---------- Quick links ---------- */
  const tautanAwal = [
    { id: 1, nama: 'Google', url: 'https://www.google.com' },
    { id: 2, nama: 'YouTube', url: 'https://www.youtube.com' },
    { id: 3, nama: 'GitHub', url: 'https://github.com' }
  ];
  let tautan = simpan.ambil('dasbor.tautan', tautanAwal);
  const daftarTautan = $('#daftarTautan');
  const simpanTautan = () => simpan.tulis('dasbor.tautan', tautan);

  function rapikanUrl(mentah) {
    const nilai = mentah.trim();
    const denganSkema = /^https?:\/\//i.test(nilai) ? nilai : 'https://' + nilai;
    try { return new URL(denganSkema).href; } catch (e) { return null; }
  }

  function gambarTautan() {
    daftarTautan.replaceChildren();
    tautan.forEach((t) => {
      const a = buat('a', { href: t.url, target: '_blank', rel: 'noopener noreferrer' },
        buat('span', { className: 'inisial', textContent: t.nama.charAt(0).toUpperCase() }),
        t.nama);
      const hapus = buat('button', { className: 'tombol-kecil hapus', type: 'button', textContent: '✕' });
      hapus.setAttribute('aria-label', 'Delete link: ' + t.nama);
      hapus.addEventListener('click', () => { tautan = tautan.filter((x) => x.id !== t.id); simpanTautan(); gambarTautan(); });
      daftarTautan.append(buat('li', { className: 'chip-tautan' }, a, hapus));
    });
  }

  $('#formTautan').addEventListener('submit', (e) => {
    e.preventDefault();
    const nama = $('#namaTautan').value.trim();
    const url = rapikanUrl($('#urlTautan').value);
    if (!nama) return;
    if (!url) { $('#urlTautan').setCustomValidity('Enter a valid address, for example: example.com'); $('#urlTautan').reportValidity(); return; }
    tautan.push({ id: Date.now(), nama, url });
    simpanTautan();
    gambarTautan();
    e.target.reset();
  });
  $('#urlTautan').addEventListener('input', (e) => e.target.setCustomValidity(''));
  gambarTautan();

  /* ---------- Install as an app (PWA) ---------- */
  let promptInstal = null;
  const tombolInstal = $('#tombolInstal');
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); promptInstal = e; tombolInstal.hidden = false; });
  tombolInstal.addEventListener('click', async () => {
    if (!promptInstal) return;
    promptInstal.prompt();
    await promptInstal.userChoice;
    promptInstal = null;
    tombolInstal.hidden = true;
  });
  window.addEventListener('appinstalled', () => { tombolInstal.hidden = true; });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();