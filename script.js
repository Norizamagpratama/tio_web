// ===== 1. Pengaturan Supabase =====
// URL proyek TANPA "/rest/v1/" di belakang (library Supabase menambahkannya sendiri).
// Publishable key aman dipakai di browser, JANGAN pakai secret / service_role key.
const SUPABASE_URL = "https://iahjumjkpxufgtqhkcaq.supabase.co";
const SUPABASE_KEY = "sb_publishable_bwVSLGP3CdL4j01D8b1L9Q_z4lJmzWg";

// Koneksi hanya dibuat kalau URL dan key sudah diisi
const db = SUPABASE_URL && SUPABASE_KEY
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
  : null;

// ===== 2. Data produk =====
// Untuk memakai foto asli: simpan foto di folder "images",
// lalu isi bagian gambar, contoh: gambar: "images/kaos-biru.jpg"
const daftarProduk = [
  { nama: "Long Sleeve Sensors Air-Flex white", harga: 335000, warna: "#f4f4f2", model: "panjang", gambar: "",
    deskripsi: "Kaos lengan panjang berwarna putih dengan bahan yang ringan." },
  { nama: "Heavyweight Tshirt Kaos Riot Benhur 16s", harga: 199000, warna: "#1f3fb5", model: "kaos", gambar: "",
    deskripsi: "Kaos katun tebal 16s warna biru benhur dengan sablon di bagian depan." },
  { nama: "Heavyweight Tshirt Kaos Polos Pocket Boxy Fit White", harga: 149000, warna: "#ffffff", model: "kaos", gambar: "",
    deskripsi: "Kaos polos putih potongan boxy dengan saku di dada." },
  { nama: "Flannel Plaid 9 Light Grey", harga: 349000, warna: "#b9b9c2", model: "flanel", gambar: "",
    deskripsi: "Kemeja flanel motif kotak-kotak abu muda." },
  { nama: "Anorak Jacket Thread Trap Black", harga: 449000, warna: "#1d1d1f", model: "jaket", gambar: "",
    deskripsi: "Jaket anorak hitam dengan beberapa saku depan." },
  { nama: "Tshirt Kaos Stairway Black", harga: 239000, warna: "#141414", model: "kaos", gambar: "",
    deskripsi: "Kaos hitam dengan sablon di bagian depan." }
];

// Gambar sementara (SVG sederhana) kalau foto asli belum ada
function buatGambar(produk) {
  const panjang = produk.model !== "kaos";
  const bentuk = panjang
    ? "M38 25 L52 20 Q60 28 68 20 L82 25 L106 118 L92 122 L84 70 L86 135 L34 135 L36 70 L28 122 L14 118 Z"
    : "M38 25 L52 20 Q60 30 68 20 L82 25 L108 50 L94 68 L86 60 L86 135 L34 135 L34 60 L26 68 L12 50 Z";

  let hiasan = "";
  if (produk.model === "flanel") {
    hiasan = '<path d="M60 26V135M46 62V135M74 62V135M34 65H86M34 90H86M34 115H86" stroke="#44444f" stroke-width="1.5" fill="none"/>';
  } else if (produk.model === "jaket") {
    hiasan = '<path d="M60 26V135M40 80h15v18H40zM65 80h15v18H65z" stroke="#777" fill="none"/>';
  }

  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 160">' +
    '<path d="' + bentuk + '" fill="' + produk.warna + '" stroke="#bbb"/>' + hiasan + '</svg>';
  return "data:image/svg+xml," + encodeURIComponent(svg);
}

function formatRupiah(angka) {
  return "Rp" + angka.toLocaleString("id-ID");
}

// ===== 3. Mengambil elemen HTML =====
const wadahProduk = document.getElementById("daftar-produk");
const status = document.getElementById("status");
const isiPesanan = document.getElementById("isi-pesanan");
const jendela = document.getElementById("jendela-detail");
const form = document.getElementById("form-beli");
const inputJumlah = document.getElementById("jumlah");
const teksTotal = document.getElementById("total");
const pesanForm = document.getElementById("pesan-form");
const tombolBeli = document.getElementById("tombol-beli");

const jendelaLogin = document.getElementById("jendela-login");
const formLogin = document.getElementById("form-login");
const pesanLogin = document.getElementById("pesan-login");
const tombolLogin = document.getElementById("tombol-login");
const tombolMasuk = document.getElementById("tombol-masuk");
const tombolKeluar = document.getElementById("tombol-keluar");
const infoAkun = document.getElementById("info-akun");

let produkDipilih = null;
let pengguna = null;      // data user yang sedang login (null = belum login)
let modeDaftar = false;   // false = mode Masuk, true = mode Daftar

// ===== 4. Menampilkan produk di rel =====
daftarProduk.forEach(function (produk) {
  const tombol = document.createElement("button");
  tombol.type = "button";
  tombol.className = "produk";

  const gambar = document.createElement("img");
  gambar.src = produk.gambar || buatGambar(produk);
  gambar.alt = produk.nama;

  const nama = document.createElement("span");
  nama.className = "nama";
  nama.textContent = produk.nama;

  const harga = document.createElement("span");
  harga.className = "harga";
  harga.textContent = formatRupiah(produk.harga);

  tombol.append(gambar, nama, harga);
  tombol.addEventListener("click", function () {
    bukaDetail(produk);
  });
  wadahProduk.appendChild(tombol);
});

// ===== 5. Jendela detail =====
function bukaDetail(produk) {
  // Harus login dulu sebelum bisa membeli
  if (!pengguna) {
    bukaLogin("Masuk dulu untuk membeli " + produk.nama + ".");
    return;
  }

  produkDipilih = produk;
  form.reset();
  pesanForm.textContent = "";

  const gambar = document.getElementById("detail-gambar");
  gambar.src = produk.gambar || buatGambar(produk);
  gambar.alt = produk.nama;
  document.getElementById("detail-nama").textContent = produk.nama;
  document.getElementById("detail-harga").textContent = formatRupiah(produk.harga);
  document.getElementById("detail-deskripsi").textContent = produk.deskripsi;

  hitungTotal();
  jendela.showModal();
}

function hitungTotal() {
  teksTotal.textContent = formatRupiah(produkDipilih.harga * Number(inputJumlah.value));
}

inputJumlah.addEventListener("input", hitungTotal);

document.getElementById("tombol-tutup").addEventListener("click", function () {
  jendela.close();
});

// ===== 6. Tambah data (INSERT) =====
form.addEventListener("submit", async function (event) {
  event.preventDefault(); // supaya halaman tidak reload

  if (!db) {
    pesanForm.textContent = "Database belum terhubung. Isi URL dan key di script.js.";
    return;
  }
  if (!pengguna) {
    jendela.close();
    bukaLogin("Sesi login berakhir. Masuk lagi untuk membeli.");
    return;
  }

  tombolBeli.disabled = true;
  pesanForm.textContent = "Menyimpan...";

  const { error } = await db.from("pesanan").insert({
    nama: document.getElementById("nama").value.trim(),
    wa: document.getElementById("wa").value.trim(),
    produk: produkDipilih.nama,
    ukuran: document.getElementById("ukuran").value,
    jumlah: Number(inputJumlah.value),
    user_id: pengguna.id   // pesanan dicatat atas nama akun yang login
  });

  tombolBeli.disabled = false;

  if (error) {
    pesanForm.textContent = "Gagal menyimpan: " + error.message;
    return;
  }

  form.reset();
  hitungTotal();
  pesanForm.textContent = "Pesanan berhasil dikirim!";
  function tampilBarisKosong(teks) {
  isiPesanan.textContent = "";
  const baris = document.createElement("tr");
  const sel = document.createElement("td");
  sel.colSpan = 4;
  sel.textContent = teks;
  baris.appendChild(sel);
  isiPesanan.appendChild(baris);
}

// ===== 8. Login email & password (Supabase Auth) =====
function bukaLogin(pesan) {
  formLogin.reset();
  aturMode(false);
  pesanLogin.textContent = pesan || "";
  jendelaLogin.showModal();
}

function aturMode(daftar) {
  modeDaftar = daftar;
  document.getElementById("judul-login").textContent = daftar ? "Daftar akun" : "Masuk";
  document.getElementById("sub-login").textContent = daftar
    ? "Buat akun dengan email dan password (minimal 6 karakter)."
    : "Masuk dengan email dan password untuk membeli.";
  tombolLogin.textContent = daftar ? "Daftar" : "Masuk";
  document.getElementById("teks-ganti").textContent = daftar ? "Sudah punya akun?" : "Belum punya akun?";
  document.getElementById("tombol-ganti").textContent = daftar ? "Masuk" : "Daftar";
  document.getElementById("password").autocomplete = daftar ? "new-password" : "current-password";
  pesanLogin.textContent = "";
}

document.getElementById("tombol-ganti").addEventListener("click", function () {
  aturMode(!modeDaftar);
});

document.getElementById("tutup-login").addEventListener("click", function () {
  jendelaLogin.close();
});

tombolMasuk.addEventListener("click", function () {
  bukaLogin();
});

tombolKeluar.addEventListener("click", async function () {
  if (db) await db.auth.signOut();
});

formLogin.addEventListener("submit", async function (event) {
  event.preventDefault();

  if (!db) {
    pesanLogin.textContent = "Database belum terhubung.";
    return;
  }

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  tombolLogin.disabled = true;
  pesanLogin.textContent = modeDaftar ? "Mendaftarkan..." : "Memeriksa...";

  let hasil;
  if (modeDaftar) {
    hasil = await db.auth.signUp({ email: email, password: password });
  } else {
    hasil = await db.auth.signInWithPassword({ email: email, password: password });
  }

  tombolLogin.disabled = false;

  if (hasil.error) {
    pesanLogin.textContent = terjemahError(hasil.error.message);
    return;
  }

  // Kalau konfirmasi email aktif di Supabase, daftar belum langsung login
  if (modeDaftar && !hasil.data.session) {
    aturMode(false);
    pesanLogin.textContent = "Akun dibuat. Buka email Anda dan klik link konfirmasi, lalu masuk di sini.";
    return;
  }

  jendelaLogin.close();
});

function terjemahError(pesan) {
  if (pesan.includes("Invalid login credentials")) return "Email atau password salah.";
  if (pesan.includes("Email not confirmed")) return "Email belum dikonfirmasi. Cek kotak masuk email Anda.";
  if (pesan.includes("already registered")) return "Email ini sudah terdaftar. Silakan masuk.";
  if (pesan.includes("Password should be")) return "Password minimal 6 karakter.";
  return "Gagal: " + pesan;
}

// Tampilan berubah otomatis setiap status login berubah
function aturTampilanAkun(session) {
  pengguna = session ? session.user : null;
  infoAkun.textContent = pengguna ? pengguna.email : "";
  tombolMasuk.hidden = !!pengguna;
  tombolKeluar.hidden = !pengguna;
  if (!pengguna && jendela.open) jendela.close();
  ambilPesanan();
}

if (db) {
  db.auth.onAuthStateChange(function (_event, session) {
    // setTimeout supaya query database tidak berjalan di dalam callback auth
    setTimeout(function () { aturTampilanAkun(session); }, 0);
  });
} else {
  ambilPesanan();
}
});

// ===== 7. Ambil data (SELECT) =====
async function ambilPesanan() {
  if (!db) {
    status.textContent = "Database belum terhubung.";
    return;
  }

  if (!pengguna) {
    tampilBarisKosong("Masuk untuk melihat pesanan Anda.");
    return;
  }

  // Hanya pesanan milik akun ini (dijaga juga oleh RLS di Supabase)
  const { data, error } = await db
    .from("pesanan")
    .select("nama, produk, ukuran, jumlah")
    .eq("user_id", pengguna.id)
    .order("id", { ascending: false })
    .limit(10);

  if (error) {
    status.textContent = "Gagal mengambil data: " + error.message;
    return;
  }

  status.textContent = "";
  if (data.length === 0) {
    tampilBarisKosong("Belum ada pesanan.");
    return;
  }

  isiPesanan.textContent = "";
  data.forEach(function (pesanan) {
    const baris = document.createElement("tr");
    [pesanan.nama, pesanan.produk, pesanan.ukuran, pesanan.jumlah].forEach(function (nilai) {
      const sel = document.createElement("td");
      sel.textContent = nilai;
      baris.appendChild(sel);
    });
    isiPesanan.appendChild(baris);
  });
}

function tampilBarisKosong(teks) {
  isiPesanan.textContent = "";
  const baris = document.createElement("tr");
  const sel = document.createElement("td");
  sel.colSpan = 4;
  sel.textContent = teks;
  baris.appendChild(sel);
  isiPesanan.appendChild(baris);
}

// ===== 8. Login email & password (Supabase Auth) =====
function bukaLogin(pesan) {
  formLogin.reset();
  aturMode(false);
  pesanLogin.textContent = pesan || "";
  jendelaLogin.showModal();
}

function aturMode(daftar) {
  modeDaftar = daftar;
  document.getElementById("judul-login").textContent = daftar ? "Daftar akun" : "Masuk";
  document.getElementById("sub-login").textContent = daftar
    ? "Buat akun dengan email dan password (minimal 6 karakter)."
    : "Masuk dengan email dan password untuk membeli.";
  tombolLogin.textContent = daftar ? "Daftar" : "Masuk";
  document.getElementById("teks-ganti").textContent = daftar ? "Sudah punya akun?" : "Belum punya akun?";
  document.getElementById("tombol-ganti").textContent = daftar ? "Masuk" : "Daftar";
  document.getElementById("password").autocomplete = daftar ? "new-password" : "current-password";
  pesanLogin.textContent = "";
}

document.getElementById("tombol-ganti").addEventListener("click", function () {
  aturMode(!modeDaftar);
});

document.getElementById("tutup-login").addEventListener("click", function () {
  jendelaLogin.close();
});

tombolMasuk.addEventListener("click", function () {
  bukaLogin();
});

tombolKeluar.addEventListener("click", async function () {
  if (db) await db.auth.signOut();
});

formLogin.addEventListener("submit", async function (event) {
  event.preventDefault();

  if (!db) {
    pesanLogin.textContent = "Database belum terhubung.";
    return;
  }

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  tombolLogin.disabled = true;
  pesanLogin.textContent = modeDaftar ? "Mendaftarkan..." : "Memeriksa...";

  let hasil;
  if (modeDaftar) {
    hasil = await db.auth.signUp({ email: email, password: password });
  } else {
    hasil = await db.auth.signInWithPassword({ email: email, password: password });
  }

  tombolLogin.disabled = false;

  if (hasil.error) {
    pesanLogin.textContent = terjemahError(hasil.error.message);
    return;
  }

  // Kalau konfirmasi email aktif di Supabase, daftar belum langsung login
  if (modeDaftar && !hasil.data.session) {
    aturMode(false);
    pesanLogin.textContent = "Akun dibuat. Buka email Anda dan klik link konfirmasi, lalu masuk di sini.";
    return;
  }

  jendelaLogin.close();
});

function terjemahError(pesan) {
  if (pesan.includes("Invalid login credentials")) return "Email atau password salah.";
  if (pesan.includes("Email not confirmed")) return "Email belum dikonfirmasi. Cek kotak masuk email Anda.";
  if (pesan.includes("already registered")) return "Email ini sudah terdaftar. Silakan masuk.";
  if (pesan.includes("Password should be")) return "Password minimal 6 karakter.";
  return "Gagal: " + pesan;
}

// Tampilan berubah otomatis setiap status login berubah
function aturTampilanAkun(session) {
  pengguna = session ? session.user : null;
  infoAkun.textContent = pengguna ? pengguna.email : "";
  tombolMasuk.hidden = !!pengguna;
  tombolKeluar.hidden = !pengguna;
  if (!pengguna && jendela.open) jendela.close();
  ambilPesanan();
}

if (db) {
  db.auth.onAuthStateChange(function (_event, session) {
    // setTimeout supaya query database tidak berjalan di dalam callback auth
    setTimeout(function () { aturTampilanAkun(session); }, 0);
  });
} else {
  ambilPesanan();
}
