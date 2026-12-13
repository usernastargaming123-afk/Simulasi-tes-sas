
document.addEventListener("DOMContentLoaded", function () {

  // ==================================
  // KONFIGURASI
  // ==================================

  const API_URL =
    "https://small-salad-8282.usernastargaming123.workers.dev/api/generate";

  const $ = id => document.getElementById(id);

  // ==================================
  // ELEMEN HTML
  // ==================================

  const persiapan = $("persiapan");
  const ujian = $("ujian");
  const hasilPanel = $("hasilPanel");

  const jenjang = $("jenjang");
  const kelas = $("kelas");
  const mapel = $("mapel");
  const jumlah = $("jumlah");
  const kisiKisi = $("kisiKisi");

  const generateBtn = $("generateBtn");
  const status = $("status");

  const judulUjian = $("judulUjian");
  const infoSoal = $("infoSoal");
  const timer = $("timer");
  const progressBar = $("progressBar");

  const pertanyaan = $("pertanyaan");
  const pilihan = $("pilihan");

  const nomorSoal = $("nomorSoal");
  const menuNomorBtn = $("menuNomorBtn");
  const panelNomor = $("panelNomor");

  const sebelumnya = $("sebelumnya");
  const berikutnya = $("berikutnya");
  const ulangBtn = $("ulangBtn");

  // ==================================
  // PEMERIKSAAN ELEMEN
  // ==================================

  const elemenWajib = {
    persiapan, ujian, hasilPanel, jenjang, kelas,
    mapel, jumlah, kisiKisi, generateBtn, status,
    judulUjian, infoSoal, timer, progressBar,
    pertanyaan, pilihan, nomorSoal, menuNomorBtn,
    panelNomor, sebelumnya, berikutnya, ulangBtn
  };

  for (const [nama, elemen] of Object.entries(elemenWajib)) {
    if (!elemen) {
      alert("Elemen HTML tidak ditemukan: " + nama);
      return;
    }
  }

  // ==================================
  // DATA UJIAN
  // ==================================

  let daftarSoal = [];
  let jawaban = {};
  let indeks = 0;
  let waktuTersisa = 0;
  let intervalTimer = null;

  // ==================================
  // PILIHAN KELAS
  // ==================================

  function isiKelas() {
    const lama = kelas.value;
    kelas.innerHTML = "";

    let awal = 1;
    let akhir = 6;

    if (jenjang.value !== "SD/MI") {
      awal = 7;
      akhir = 9;
    }

    if (
      jenjang.value === "SMA/MA" ||
      jenjang.value === "SMK"
    ) {
      awal = 10;
      akhir = 12;
    }

    for (let i = awal; i <= akhir; i++) {
      const opsi = document.createElement("option");
      opsi.value = i;
      opsi.textContent = "Kelas " + i;
      kelas.appendChild(opsi);
    }

    if ([...kelas.options].some(o => o.value === lama)) {
      kelas.value = lama;
    }
  }

  jenjang.addEventListener("change", isiKelas);
  isiKelas();

  // ==================================
  // ACAK SOAL
  // ==================================

  function acak(array) {
    const hasil = [...array];

    for (let i = hasil.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));

      [hasil[i], hasil[j]] =
        [hasil[j], hasil[i]];
    }

    return hasil;
  }

  // ==================================
  // MEMBACA SOAL DARI WORKER
  // ==================================

  function normalisasi(data) {
    let soal = data.questions;

    if (!Array.isArray(soal)) {
      throw new Error(
        "Daftar soal tidak ditemukan dari Worker."
      );
    }

    return soal.map(item => {
      let opsi = item.options || {};

      if (Array.isArray(opsi)) {
        opsi = {
          A: opsi[0],
          B: opsi[1],
          C: opsi[2],
          D: opsi[3]
        };
      }

      return {
        question: item.question || "",
        options: {
          A: opsi.A || "",
          B: opsi.B || "",
          C: opsi.C || "",
          D: opsi.D || ""
        },
        answer: String(
          item.answer || ""
        ).toUpperCase().trim(),
        explanation: item.explanation || ""
      };
    }).filter(s =>
      s.question &&
      s.options.A &&
      s.options.B &&
      s.options.C &&
      s.options.D &&
      ["A", "B", "C", "D"].includes(s.answer)
    );
  }

  // ==================================
  // MEMBUAT SOAL DENGAN AI
  // ==================================

  async function buatSoal() {
    const namaMapel = mapel.value.trim();
    const materi = kisiKisi.value.trim();

    if (!namaMapel || !materi) {
      status.textContent =
        "Isi mata pelajaran dan materi terlebih dahulu.";
      return;
    }

    generateBtn.disabled = true;
    status.textContent =
      "AI sedang membuat soal. Mohon tunggu...";

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          jenjang: jenjang.value,
          kelas: kelas.value,
          mapel: namaMapel,
          jumlah: Number(jumlah.value),
          kisiKisi: materi
        })
      });

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(
          data.error || "Worker gagal membuat soal."
        );
      }

      daftarSoal = acak(normalisasi(data));

      if (daftarSoal.length === 0) {
        throw new Error("Tidak ada soal yang valid.");
      }

      jawaban = {};
      indeks = 0;

      judulUjian.textContent = namaMapel;

      panelNomor.hidden = true;
      persiapan.hidden = true;
      hasilPanel.hidden = true;
      ujian.hidden = false;

      mulaiTimer();
      tampilkanSoal();

      status.textContent = "";

    } catch (error) {
      status.textContent = "Gagal: " + error.message;

    } finally {
      generateBtn.disabled = false;
    }
  }

  // ==================================
  // MENAMPILKAN SOAL
  // ==================================

  function tampilkanSoal() {
    const soal = daftarSoal[indeks];

    if (!soal) return;

    infoSoal.textContent =
      "Soal " + (indeks + 1) +
      " dari " + daftarSoal.length;

    pertanyaan.textContent = soal.question;
    pilihan.innerHTML = "";

    ["A", "B", "C", "D"].forEach(huruf => {
      const label = document.createElement("label");
      label.className = "pilihan";

      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "jawaban";
      radio.value = huruf;
      radio.checked = jawaban[indeks] === huruf;

      radio.addEventListener("change", function () {
        jawaban[indeks] = huruf;
        tampilkanNomor();
      });

      const teks = document.createElement("span");
      teks.textContent =
        huruf + ". " + soal.options[huruf];

      label.appendChild(radio);
      label.appendChild(teks);

      pilihan.appendChild(label);
    });

    sebelumnya.disabled = indeks === 0;

    berikutnya.textContent =
      indeks === daftarSoal.length - 1
        ? "Selesaikan Ujian"
        : "Berikutnya →";

    progressBar.style.width =
      ((indeks + 1) / daftarSoal.length * 100) + "%";

    tampilkanNomor();
  }

  // ==================================
  // NOMOR SOAL DI DALAM MENU ☰
  // ==================================

  function tampilkanNomor() {
    nomorSoal.innerHTML = "";

    daftarSoal.forEach((soal, i) => {
      const tombol = document.createElement("button");

      tombol.type = "button";
      tombol.className = "nomor-tombol";
      tombol.textContent = i + 1;

      if (i === indeks) {
        tombol.classList.add("aktif");
      }

      if (jawaban[i]) {
        tombol.classList.add("terjawab");
      }

      tombol.addEventListener("click", function () {
        indeks = i;

        // Tutup menu setelah nomor dipilih
        panelNomor.hidden = true;

        tampilkanSoal();
      });

      nomorSoal.appendChild(tombol);
    });
  }

  // ==================================
  // BUKA DAN TUTUP MENU ☰
  // ==================================

  menuNomorBtn.addEventListener("click", function () {
    panelNomor.hidden = !panelNomor.hidden;
  });

  // ==================================
  // TIMER
  // ==================================

  function mulaiTimer() {
    clearInterval(intervalTimer);

    waktuTersisa = daftarSoal.length * 60;

    perbaruiTimer();

    intervalTimer = setInterval(function () {
      waktuTersisa--;

      perbaruiTimer();

      if (waktuTersisa <= 0) {
        selesaiUjian();
      }
    }, 1000);
  }

  function perbaruiTimer() {
    const menit = Math.floor(waktuTersisa / 60);
    const detik = waktuTersisa % 60;

    timer.textContent =
      String(menit).padStart(2, "0") +
      ":" +
      String(detik).padStart(2, "0");
  }

  // ==================================
  // NAVIGASI SEBELUMNYA
  // ==================================

  sebelumnya.addEventListener("click", function () {
    if (indeks > 0) {
      indeks--;
      tampilkanSoal();
    }
  });

  // ==================================
  // NAVIGASI BERIKUTNYA
  // ==================================

  berikutnya.addEventListener("click", function () {
    if (indeks < daftarSoal.length - 1) {
      indeks++;
      tampilkanSoal();
    } else {
      selesaiUjian();
    }
  });

  // ==================================
  // SELESAIKAN UJIAN
  // ==================================

  function selesaiUjian() {
    clearInterval(intervalTimer);

    panelNomor.hidden = true;
    ujian.hidden = true;
    hasilPanel.hidden = false;

    let benar = 0;

    const daftarPembahasan =
      document.createElement("div");

    daftarSoal.forEach((soal, i) => {
      const pilihanUser = jawaban[i] || "-";
      const betul = pilihanUser === soal.answer;

      if (betul) benar++;

      const kotak = document.createElement("div");
      kotak.style.borderBottom = "1px solid #ddd";
      kotak.style.padding = "12px 0";

      const judul = document.createElement("b");
      judul.textContent = "Soal " + (i + 1);

      const isi = document.createElement("p");
      isi.textContent = soal.question;

      const jawabanUser = document.createElement("p");
      jawabanUser.textContent =
        "Jawaban kamu: " + pilihanUser;

      const jawabanBenar = document.createElement("p");
      jawabanBenar.textContent =
        "Jawaban benar: " + soal.answer;

      const hasil = document.createElement("b");
      hasil.textContent =
        betul ? "Benar" : "Belum tepat";

      const pembahasan = document.createElement("p");
      pembahasan.textContent =
        "Pembahasan: " + soal.explanation;

      kotak.append(
        judul,
        isi,
        jawabanUser,
        jawabanBenar,
        hasil,
        pembahasan
      );

      daftarPembahasan.appendChild(kotak);
    });

    const nilai = Math.round(
      benar / daftarSoal.length * 100
    );

    $("hasilNilai").textContent =
      nilai + " / 100 (" +
      benar + " benar dari " +
      daftarSoal.length + " soal)";

    $("pembahasan").innerHTML = "";
    $("pembahasan").appendChild(daftarPembahasan);
  }

  // ==================================
  // KEMBALI KE PERSIAPAN
  // ==================================

  ulangBtn.addEventListener("click", function () {
    clearInterval(intervalTimer);

    daftarSoal = [];
    jawaban = {};
    indeks = 0;

    hasilPanel.hidden = true;
    ujian.hidden = true;
    persiapan.hidden = false;

    status.textContent = "";
  });

  // ==================================
  // TOMBOL BUAT SOAL
  // ==================================

  generateBtn.addEventListener("click", buatSoal);

  });