
const API_URL = "https://small-salad-8282.usernastargaming123.workers.dev/api/generate";

let daftarSoal = [];
let nomorAktif = 0;
let jawabanUser = [];
let waktu = 0;
let intervalTimer = null;

const beranda = document.getElementById("beranda");
const halamanUjian = document.getElementById("halamanUjian");
const halamanHasil = document.getElementById("halamanHasil");

const tombolBuat = document.getElementById("buatSoal");
const statusTeks = document.getElementById("status");

tombolBuat.addEventListener("click", buatSoalAI);

async function buatSoalAI() {
  const mapel = document.getElementById("mataPelajaran").value.trim();
  const kelas = document.getElementById("kelas").value;
  const jumlah = Number(document.getElementById("jumlahSoal").value);
  const materi = document.getElementById("kisiKisi").value.trim();

  if (!mapel || !materi) {
    statusTeks.textContent = "Isi mata pelajaran dan kisi-kisi terlebih dahulu.";
    return;
  }

  tombolBuat.disabled = true;
  tombolBuat.textContent = "SEDANG MEMBUAT SOAL...";
  statusTeks.textContent = "AI sedang menyusun soal. Mohon tunggu.";

  try {
    const respons = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        mapel,
        kelas,
        jumlah,
        materi
      })
    });

    const data = await respons.json();

    if (!respons.ok) {
      throw new Error(data.error || data.message || "Gagal membuat soal.");
    }

    daftarSoal = ambilSoal(data);

    if (daftarSoal.length === 0) {
      throw new Error("AI belum memberikan daftar soal yang bisa dibaca.");
    }

    jawabanUser = Array(daftarSoal.length).fill(null);
    nomorAktif = 0;

    beranda.hidden = true;
    halamanHasil.hidden = true;
    halamanUjian.hidden = false;

    document.getElementById("judulUjian").textContent =
      mapel + " - Kelas " + kelas;

    mulaiTimer();
    tampilkanSoal();

  } catch (error) {
    statusTeks.textContent = "Gagal: " + error.message;
  } finally {
    tombolBuat.disabled = false;
    tombolBuat.textContent = "BUAT SOAL DENGAN AI";
  }
}

function ambilSoal(data) {
  let hasil = data;

  if (typeof hasil === "string") {
    try {
      hasil = JSON.parse(hasil);
    } catch {
      const awal = hasil.indexOf("[");
      const akhir = hasil.lastIndexOf("]");
      if (awal !== -1 && akhir > awal) {
        hasil = JSON.parse(hasil.slice(awal, akhir + 1));
      }
    }
  }

  if (hasil && hasil.questions) hasil = hasil.questions;
  if (hasil && hasil.soal) hasil = hasil.soal;
  if (hasil && hasil.data) hasil = hasil.data;

  if (typeof hasil === "string") {
    try {
      hasil = JSON.parse(hasil);
    } catch {
      return [];
    }
  }

  return Array.isArray(hasil) ? hasil : [];
}

function tampilkanSoal() {
  const soal = daftarSoal[nomorAktif];
  if (!soal) return;

  document.getElementById("nomorSoal").textContent =
    "Soal " + (nomorAktif + 1) + " dari " + daftarSoal.length;

  document.getElementById("pertanyaan").textContent =
    soal.pertanyaan || soal.question || soal.soal || "Pertanyaan tidak tersedia.";

  const pilihan = document.getElementById("pilihan");
  pilihan.innerHTML = "";

  let opsi = soal.pilihan || soal.options || soal.opsi;

  if (!Array.isArray(opsi) && soal.A) {
    opsi = [soal.A, soal.B, soal.C, soal.D];
  }

  if (!Array.isArray(opsi)) opsi = [];

  opsi.forEach((teks, index) => {
    const tombol = document.createElement("button");
    tombol.type = "button";
    tombol.textContent =
      typeof teks === "object"
        ? (teks.teks || teks.text || teks.jawaban || "")
        : teks;

    if (jawabanUser[nomorAktif] === index) {
      tombol.classList.add("terpilih");
    }

    tombol.addEventListener("click", () => {
      jawabanUser[nomorAktif] = index;
      tampilkanSoal();
    });

    pilihan.appendChild(tombol);
  });

  document.getElementById("sebelumnya").disabled = nomorAktif === 0;
  document.getElementById("berikutnya").disabled =
    nomorAktif === daftarSoal.length - 1;

  tampilkanNomor();
}

function tampilkanNomor() {
  const daftar = document.getElementById("daftarNomor");
  daftar.innerHTML = "";

  daftarSoal.forEach((soal, index) => {
    const tombol = document.createElement("button");
    tombol.type = "button";
    tombol.textContent = index + 1;

    if (jawabanUser[index] !== null) {
      tombol.style.background = "#16a34a";
    }

    if (index === nomorAktif) {
      tombol.style.outline = "3px solid #f59e0b";
    }

    tombol.addEventListener("click", () => {
      nomorAktif = index;
      tampilkanSoal();
      daftar.hidden = true;
    });

    daftar.appendChild(tombol);
  });
}

document.getElementById("tombolNomor").addEventListener("click", () => {
  const daftar = document.getElementById("daftarNomor");
  daftar.hidden = !daftar.hidden;
});

document.getElementById("sebelumnya").addEventListener("click", () => {
  if (nomorAktif > 0) {
    nomorAktif--;
    tampilkanSoal();
  }
});

document.getElementById("berikutnya").addEventListener("click", () => {
  if (nomorAktif < daftarSoal.length - 1) {
    nomorAktif++;
    tampilkanSoal();
  }
});

document.getElementById("selesaiUjian").addEventListener("click", selesaiUjian);

function mulaiTimer() {
  clearInterval(intervalTimer);
  waktu = daftarSoal.length * 60;
  perbaruiTimer();

  intervalTimer = setInterval(() => {
    waktu--;
    perbaruiTimer();

    if (waktu <= 0) {
      selesaiUjian();
    }
  }, 1000);
}

function perbaruiTimer() {
  const menit = Math.floor(waktu / 60);
  const detik = waktu % 60;

  document.getElementById("timer").textContent =
    "Waktu: " +
    String(menit).padStart(2, "0") + ":" +
    String(detik).padStart(2, "0");
}

function selesaiUjian() {
  clearInterval(intervalTimer);

  let benar = 0;
  const pembahasan = document.getElementById("pembahasan");
  pembahasan.innerHTML = "";

  daftarSoal.forEach((soal, index) => {
    const kunci = soal.kunci || soal.jawaban || soal.answer;
    const opsi = soal.pilihan || soal.options || soal.opsi || [];

    let indeksBenar = -1;

    if (typeof kunci === "number") {
      indeksBenar = kunci;
    } else if (typeof kunci === "string") {
      const huruf = kunci.trim().toUpperCase();
      if (/^[A-D]$/.test(huruf)) {
        indeksBenar = huruf.charCodeAt(0) - 65;
      } else {
        indeksBenar = opsi.findIndex(item =>
          String(typeof item === "object" ? item.teks || item.text : item)
            .toLowerCase() === huruf.toLowerCase()
        );
      }
    }

    const betul = jawabanUser[index] === indeksBenar;
    if (betul) benar++;

    const bagian = document.createElement("div");
    bagian.style.padding = "12px";
    bagian.style.borderBottom = "1px solid #ddd";

    const judul = document.createElement("strong");
    judul.textContent = (index + 1) + ". " +
      (soal.pertanyaan || soal.question || soal.soal || "");
    bagian.appendChild(judul);

    const hasil = document.createElement("p");
    hasil.textContent = betul ? "Benar" : "Belum tepat";
    hasil.style.color = betul ? "green" : "red";
    bagian.appendChild(hasil);

    const keterangan = document.createElement("p");
    keterangan.textContent = "Kunci jawaban: " +
      (typeof kunci === "string" || typeof kunci === "number" ? kunci : "-");
    bagian.appendChild(keterangan);

    if (soal.pembahasan || soal.explanation) {
      const alasan = document.createElement("p");
      alasan.textContent = soal.pembahasan || soal.explanation;
      bagian.appendChild(alasan);
    }

    pembahasan.appendChild(bagian);
  });

  const nilai = Math.round((benar / daftarSoal.length) * 100);

  document.getElementById("nilaiAkhir").textContent =
    "Nilai: " + nilai + " (" + benar + "/" + daftarSoal.length + " benar)";

  halamanUjian.hidden = true;
  halamanHasil.hidden = false;
}

document.getElementById("ulangUjian").addEventListener("click", () => {
  clearInterval(intervalTimer);
  halamanHasil.hidden = true;
  halamanUjian.hidden = true;
  beranda.hidden = false;
  statusTeks.textContent = "";
});
