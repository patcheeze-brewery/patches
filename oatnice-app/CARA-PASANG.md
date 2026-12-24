# Cara pasang app Oatnice (sync di HP, iPad & laptop)

Waktu: sekitar 15 menit, cukup sekali. Semuanya gratis.

Isi folder ini:
- `index.html`: app-nya
- `manifest.webmanifest`, `sw.js`, `icon-*.png`, `apple-touch-icon.png`: biar bisa dipasang di home screen dan tetap kebuka pas offline
- `firestore.rules`: aturan keamanan database

---

## 1. Bikin database di Firebase

1. Buka **console.firebase.google.com**, login pakai akun Google.
2. Klik **Create a project** dan kasih nama `oatnice`. Google Analytics boleh dimatiin.
3. Bikin akun login buat app-nya:
   - Menu kiri **Build → Authentication → Get started**.
   - Tab **Sign-in method**: aktifkan **Email/Password**, lalu Save.
   - Tab **Users**: klik **Add user**, isi email dan password. **Ulangi 3 kali**,
     satu akun buat tiap orang. Email-nya boleh email asli atau bikinan sendiri,
     misalnya `kawi@oatnice.app`, `admin1@oatnice.app`, `admin2@oatnice.app`.
     Email nggak perlu bisa nerima pesan, cuma dipakai buat login.
4. Bikin databasenya:
   - Menu kiri **Build → Firestore Database → Create database**.
   - Lokasi: pilih **asia-southeast2 (Jakarta)**, lalu **Start in production mode**.
   - Buka tab **Rules**. Hapus semua isinya, ganti dengan isi file `firestore.rules`.
     **Ganti ketiga `GANTI_EMAIL_...` dengan 3 email dari langkah 3**, lalu klik **Publish**.
5. Ambil kode config:
   - Klik ikon gerigi ⚙ → **Project settings**.
   - Di bagian **Your apps**, klik ikon **</>** (Web). Kasih nama `oatnice`, klik Register.
     Hosting nggak usah dicentang.
   - Copy kode `const firebaseConfig = { ... }` yang muncul.
     Kode ini bukan password, aman dipakai di app.

## 2. Upload app-nya biar punya link

1. Buka **app.netlify.com** dan daftar gratis (bisa pakai akun Google).
2. Pilih **Add new site → Deploy manually**.
3. **Drag folder `oatnice-app` ini** ke kotak upload-nya.
4. Kamu dapet link, misalnya `https://nama-acak.netlify.app`.
   Kalau mau, ganti nama di **Site configuration → Change site name**, misalnya `oatnice-stok.netlify.app`.
5. Balik ke Firebase: **Authentication → Settings → Authorized domains → Add domain**,
   lalu masukin domain Netlify-nya (misalnya `oatnice-stok.netlify.app`).

## 3. Pasang di tiap device (HP, iPad, laptop)

1. Buka link Netlify-nya:
   - **iPhone/iPad**: pakai **Safari**.
   - **Android**: pakai **Chrome**.
2. Login pakai **akun masing-masing** dari langkah 1.3.
   (Kode `firebaseConfig` udah dimasukin ke dalam app, jadi nggak perlu ditempel lagi.)
3. Pasang ke home screen:
   - **iPhone/iPad**: tombol **Share (kotak dengan panah ke atas) → Add to Home Screen**.
   - **Android**: menu **⋮ → Install app / Add to Home screen**.
   - **Laptop (Chrome)**: ikon install di ujung kanan address bar.

Selesai. Ketiga akun bisa input dan edit bareng-bareng di waktu yang sama.
Di riwayat stok, batch, dan penjualan tercatat **"oleh siapa"** (nama depan email-nya).
Satu akun juga boleh dipakai di beberapa device sekaligus.

Input dari device mana pun langsung muncul di device lain dalam 1–2 detik.
Kalau lagi nggak ada sinyal, tetap bisa input. Datanya otomatis terkirim pas online lagi.
Statusnya kelihatan di pojok atas: **Synced** = tersinkron, **Offline** = lagi nggak ada sinyal.

---

## Mindahin data dari file HTML yang lama

1. Buka file `oatnice-stok.html` yang lama, lalu klik **Backup** di panel Data.
2. Di app baru (setelah login), buka menu **Settings & data** → klik **Restore** dan pilih file backup tadi.
   Data langsung masuk ke cloud dan muncul di semua device.

## Update app di kemudian hari

Kalau ada versi baru, buka Netlify → site kamu → tab **Deploys**,
lalu drag folder yang baru ke kotak **Drop**. Tutup app di HP/iPad lalu buka lagi, otomatis pakai versi terbaru.
Data di database nggak ikut berubah.

## Catatan

- Firebase gratis (paket Spark) lebih dari cukup buat pemakaian ini.
- Tetap rajin klik **Backup** sebulan sekali buat jaga-jaga.
- Mau nambah orang lagi? Bikin user baru di Authentication, lalu tambahin emailnya di Firestore Rules.
- Ada yang keluar? Hapus user-nya di Authentication dan emailnya di Rules. Aksesnya langsung putus.
- Lupa password? Di Authentication → Users, klik ⋮ di user-nya → Reset password
  (cuma bisa kalau email-nya asli), atau hapus terus bikin ulang dengan email yang sama.

---

## Import dari Excel / foto

- **Stock → Products** → tombol **Import Excel / photo**. Pilih dulu angka di file artinya apa:
  barang masuk (ditambah), hasil hitung stok (diganti), atau barang keluar (dikurangi).
- **Stock → Ingredients** → tombol **Import receipt / Excel**. Bisa langsung foto nota belanja,
  nanti nama bahan, jumlah, satuan, dan harganya kebaca jadi pembelian bahan.
- Semua hasil muncul dulu di daftar yang bisa dicek dan diedit. Nggak ada yang tersimpan sebelum kamu klik **Save**.
- Nama yang mirip dengan produk/bahan yang udah ada otomatis dicocokkan. Kalau salah, ganti aja di pilihan **Goes to**.
- Pakai fitur ini pertama kali butuh internet (buat download pembaca Excel/foto, ±10 MB). Setelah itu lebih cepat.
- Tips foto: lurus, terang, dan dekat. Tulisan cetak (nota printer) kebaca paling bagus. Tulisan tangan sering meleset, jadi cek lagi angkanya.

---

## Resep, produksi & kalender

**Resep** (menu **Recipes**)
- Simpan resep tiap produk sekali aja, misalnya Granola Yogurt atau Cookies:
  bahan apa aja dan takarannya, hasilnya berapa pcs, biaya lain (kemasan, gas),
  plus **Method / notes** (langkah-langkah, suhu oven, tips).
- **View measurements**: buat dibaca pas lagi masak. Pilih porsinya **¼, ⅓, ½, ¾, 1, 1½, 2, 3**
  (atau ketik sendiri, misalnya 0,6). Semua takaran langsung dihitung ulang.
  Di sini stok belum dikurangi.
- **Make**: pilih porsinya, lalu simpan.
  - Semua bahan otomatis dikurangi dari stok bahan (ngambil dari pembelian paling lama dulu).
  - Hasilnya masuk ke stok produk, misalnya ½ resep dari 20 pcs = 10 pcs.
  - Batch-nya kecatat lengkap dengan modalnya.
- Kalau ada bahan yang kurang, app ngasih tahu bahan apa yang kurang dan berapa. Nggak ada yang terpotong sebelum bahannya cukup.
- Bisa dicari lewat kotak **Search recipes**.

**Catatan per batch** (menu **Batches & Profit**)
- Tiap batch punya tombol **+ Notes** / **Edit notes**, misalnya "oven agak panas, kurangi 5 menit" atau "2 pcs gosong".
- Catatan juga bisa langsung diisi pas bikin dari resep.
- Catatannya kelihatan di kartu batch, lengkap dengan nama yang terakhir nulis.

**Kalender** (ada di **Home**)
- Tiap tanggal kelihatan uang masuk (hijau) dan uang keluar (merah). Di HP ditampilkan sebagai titik warna.
- Tap tanggal buat lihat rinciannya: jual apa, beli bahan apa, bayar apa, dan oleh siapa.
- **+ Production**: pilih resep.
  - Tanggal hari ini atau yang udah lewat: bahan **langsung dikurangi**.
  - Tanggal nanti: jadi **jadwal** (warna kuning). Pas harinya, muncul pengingat di atas kalender.
    Tinggal tap **Made it**, bahan baru dikurangi.
- **+ Attach to this day**: tempel **foto, catatan, info, lokasi, dan kontak** (nama + no. HP, bisa langsung telepon/WhatsApp) ke tanggal itu. Misalnya "Bazar CFD, booth 12, kontak Bu Ani".
- **+ Expense**: biaya di luar bahan, misalnya listrik, ongkir, gaji, atau iklan.
- **+ Income**: uang masuk selain jualan, misalnya modal tambahan.

---

## Pengingat

**Home** → tap tanggal → **+ Reminder**. Ada 3 jenis:
- **Make / production**: pilih resep (misalnya Granola) atau tulis bebas (misalnya Cookie coklat).
  Kalau pakai resep, pas kamu tap **Made it**, semua bahannya otomatis dikurangi.
- **Buy ingredients**: daftar belanja (misalnya Oat 2 kg, Choco chips 500 gr). Pas kamu tap **Bought it**,
  tinggal isi harganya, nanti otomatis masuk ke stok bahan.
- **Other**: bebas, misalnya bayar sewa atau kirim ke reseller.

Bisa diatur jamnya dan **diulang** tiap hari, minggu, atau bulan (misalnya "tiap Senin bikin granola").

**Biar HP bunyi walaupun app ditutup**, masukin ke kalender HP:
- Per pengingat: tap tanggalnya di kalender → **Phone calendar** → pilih Google Calendar (Android)
  atau file .ics (iPhone/iPad).
- Semua sekaligus: panel **Phone reminders** → **Export all to phone calendar**.
- Bunyinya 30 menit sebelum jam yang diatur, atau jam 08.00 kalau jamnya nggak diisi.

Di dalam app:
- Pengingat hari ini dan yang terlewat muncul di atas semua tab.
- **Turn on notifications**: notifikasi muncul sekali sehari pas app dibuka, plus angka di ikon app.
  iPhone/iPad harus dipasang ke Home Screen dulu.

---

## Foto struk, link & catatan pembelian

- Tiap pembelian bahan (**+ Buy more**, **Bought it** dari pengingat, atau tombol **Detail** di pembelian lama)
  bisa dikasih **foto struk** (boleh lebih dari 1), **link pembelian** (Shopee/Tokopedia/dll), dan **catatan**.
- Di HP, tombol **+ Receipt photo** bisa langsung buka kamera.
- Foto otomatis dikecilin (biasanya 50–300 KB), terus disimpan di database. Dengan Firebase gratis, muatnya
  sekitar ribuan foto. Foto langsung bisa dilihat dari semua device.
- Import nota dari foto: foto notanya otomatis disimpan sebagai struk di pembelian yang ke-import.
- Catatan: file **Backup** nggak ikut nyimpen foto. Fotonya tetap aman di Firebase.

## Lokasi & jam di pengingat

- Di **+ Reminder** ada **Time** dan **Location**. Lokasi yang pernah dipakai muncul lagi sebagai pilihan.
- Lokasi bisa ditap buat buka **Google Maps**.
- Jam dan lokasi ikut masuk waktu di-export ke kalender HP (Google Calendar / Kalender iPhone).

---

## Pin (selalu kelihatan di atas)

- Di paling atas ada bagian **📌 Pinned**. Isinya muncul di **semua halaman** dan di **semua device**.
- Tap **+ Pin** buat nulis apa aja, misalnya "Order Bu Ani 50 pcs, kirim Jumat" atau "Promo 12.12 sampai tgl 15".
  Pilih warna: kuning, hijau, atau merah (buat yang penting). Jumlah pin nggak dibatasi.
- Pengingat di kalender, resep di **Recipes**, dan catatan di **Notes & Ideas** juga bisa di-pin pakai tombol **Pin**.
  Tap pin-nya buat langsung buka tanggal pengingat itu atau lihat takaran resepnya.
- Kalau pin-nya lebih dari 3, yang kelihatan cuma 3 paling baru. Tap **Show all** buat buka sisanya.
- Tap **×** buat lepas pin. Salah pencet? Tap **Undo** di notif bawah.

---

## Tampilan baru (Ghibli)

- Semua tulisan sekarang **bahasa Inggris**, warnanya navy, teal, sage, dan krem (dari palet *When Marnie Was There*).
- **Menu ada di kiri**: Home, Stock (Products & Ingredients), Batches & Profit, Recipes, Settings & data.
  - Laptop/iPad: tombol **☰** di kiri atas atau **Hide menu** buat nyembunyiin menu biar halaman lebih lebar. Tap **☰** lagi buat buka.
  - HP: tap **☰** buat buka menu, tap di luar menu buat nutup.
- **Home** isinya: Pinned → kalender (pilih bulan & tahun langsung dari judulnya) → **Notes & Ideas**.
- **Notes & Ideas**: tulis catatan atau ide (rasa baru, kemasan, nama supplier). Pilih **Note** atau **Idea**, lalu **Add**.
  Bisa difilter, diedit, dan di-pin. Ikut sync ke semua device.
- **Stock**: angka produk (jumlah produk, total stok, stok menipis) dan bahan (jenis bahan, nilai sisa bahan, bahan habis) ada di atas.
  Pindah antara **Products** dan **Ingredients** lewat tombol di kanan atas atau sub-menu di kiri.
- Data lama tetap aman, nggak ada yang hilang.

---

## Alur harian: resep → produksi → jualan → rekap

1. **Simpan resep sekali** (menu **Recipes** → **Import recipe (Excel / photo)**).
   Kirim Excel atau foto resepnya: nama bahan, takaran, satuan, dan hasil per batch (misalnya `Yield 40 pcs`).
   Tombol **Download sample Excel** kasih contoh formatnya. Nama resep & hasilnya otomatis kebaca,
   bahan yang namanya mirip otomatis dicocokkan ke stok bahan, yang belum ada dibuat baru.
2. **Pas bikin**: **Home** → tap tanggalnya → **+ Made** → pilih resep & porsinya.
   Stok produk otomatis **nambah**, bahan otomatis **berkurang**.
   Kalau ada bahan yang stoknya belum dicatat, centang **Make anyway**.
   Tanggal nanti = jadi jadwal, tinggal tap **Made it** pas harinya.
3. **Pas jualan**: tap tanggalnya → **+ Sold** → pilih produk, isi jumlah (misalnya cookies 5).
   Bisa beberapa produk sekaligus (**+ Another product**). Stok produk otomatis **berkurang**.
   Salah input? Tap **×** di baris "Sold …" di tanggal itu, stoknya balik lagi.
4. **Bahan menipis**: muncul kotak merah **Ingredients running low** di Home dan tulisan "Low: …" di halaman lain.
   Otomatis muncul kalau sisa bahan kurang dari takaran 1 resep. Mau atur sendiri batasnya?
   **Stock → Ingredients → Edit → Alert me when below**.
5. **Rekap**: di Home ada panel **Report**, pilih **Week** atau **Month**, geser pakai ‹ ›. Isinya:
   jumlah terjual per produk, restock (produk yang dibuat & bahan yang dibeli), total pemasukan,
   pengeluaran, dan **net income** (pemasukan − pengeluaran). Ada juga rincian per hari / per minggu.

**Resep yang hasilnya bahan (misalnya granola buat yogurt):**
Di resep, pilih **Makes → Ingredient (used in other recipes)**. Contoh: resep **Granola** bikin 38 porsi bahan "Granola".
Resep **Yogurt Berry Granola** pakai "Granola 11 pcs". Jadi pas granola dibikin, stok bahan granola nambah 38;
pas yogurt dibikin (11 cup), granola berkurang 11 dan modalnya ikut kehitung. Di Excel, tambahin baris `Output | Ingredient`.

## Bikin produk dari bahan setengah jadi (Granola + Yogurt → Yogurt Berry Granola)

1. Upload resep dulu: **Granola** (38 serving), **Yogurt** (11 serving), terus **Yogurt Berry Granola** (1 cup = 1 Granola + 1 Yogurt + 1 Spoon + 1 Yogurt cup).
2. Hari bikin granola/yogurt → kalender → **+ Made** → pilih Granola / Yogurt. Bahan mentah langsung kepotong, hasilnya masuk ke Stock → Ingredients.
3. Hari bikin cup → **+ Made → Yogurt Berry Granola** → isi **How many to make** (misal 10 cup).
4. Buat Granola & Yogurt ada 2 pilihan:
   - **Use what's already made** — ambil dari yang udah dibikin sebelumnya. Kelihatan sisa per tanggal bikin dan sisa setelahnya.
   - **Make a new batch now** — isi mau berapa resep. Kelihatan biaya + sisa batch barunya. Ini juga otomatis bikin catatan produksi Granola/Yogurt di kalender.
5. Biaya per cup dihitung dari biaya granola/yogurt yang beneran kepake (bukan dihitung ulang dari awal).

**Electricity / listrik / gas** di Excel sekarang dibaca sebagai biaya per batch (Rp), bukan bahan. Kalau dulu ke-import jadi bahan "kg", app otomatis benerin sendiri pas dibuka.

## Expense / Income: pilih dari mana, langsung masuk stok

Kalender → **+ Expense**:
- **What kind of expense** → pilih **Ingredients / packaging → stock** (default), terus pilih bahannya. Kalau belum ada, pilih **+ New ingredient**.
- **Quantity bought** + **Unit**: bisa gr / kg / ml / L, atau kemasan kayak **bottle, pack, box, sachet, can, jar, bag, tub, tray, carton**, atau **Other…** (ketik sendiri). Kalau pilih kemasan, isi **Size of each** (misal 1 L per bottle).
- Langsung keliatan **harga per bottle/pack**, total, harga per kg/L, dan harga terakhir. Stok bahan langsung nambah, jadi nggak perlu bolak-balik ke Stock.
- Kategori lain (Electricity, Gas, Shipping, Wages, Rent, Ads, Equipment, Other) cuma nyatet uang keluar. Bisa isi jumlah item, nanti keliatan harga per itemnya.

Kalender → **+ Income**: pilih sumbernya. **Product sales** langsung buka form **+ Sold** (stok produk berkurang). Sisanya Extra capital / Consignment / Other.

Stock → Ingredients → **Edit** sekarang bisa ganti **Measured by** dari berat ke volume (misal Milk jadi L). Angkanya tetap (1 gr ≈ 1 ml).
Riwayat harga tiap bahan ada di kartunya: harga terakhir, ▲/▼ % dibanding sebelumnya, range harga, dan tabel Purchases ("12 bottle × 1 L · Rp 18.417/bottle").

## Flavor (Milk, Yogurt, Yogurt Berry Granola)

**Bikin flavor bahan:** Stock → Ingredients → **Edit** di Milk:
- **Flavor of this one**: misal `Plain`.
- **Add flavors**: misal `Strawberry, Chocolate`. Hasilnya muncul Milk · Plain, Milk · Strawberry, Milk · Chocolate, masing-masing punya stok sendiri.
- Lakuin hal yang sama di **Yogurt** (ingredient hasil resep Yogurt).

**Bikin flavor produk:** Stock → Products → **Edit** di Yogurt Berry Granola → **Flavor / variant** `Plain` + **Add flavors** `Strawberry, …`.

**Pas produksi** (+ Made):
- Pilih resep, misal Yogurt Berry Granola, terus pilih **Flavor**.
- Bahan yang punya flavor otomatis ikut flavor yang sama (YBG Strawberry → Yogurt Strawberry). Kalau Yogurt Strawberry harus dibikin baru, otomatis pakai Milk Strawberry.
- Mau dicampur? Ganti manual di kolom "**Yogurt flavor**" / "**Milk flavor**".
- Pastikan nama flavornya sama persis di semua bahan (misal `Strawberry` di Milk, Yogurt, dan YBG) biar bisa otomatis nyambung.

## Cari bahan / produk / resep dengan ngetik

Kolom pilih Ingredient, Product, Recipe, dan "Goes to" pas import sekarang bisa diketik. Tap kolomnya, ketik sebagian nama (misal `milk str`), terus pilih dari daftar. Di keyboard bisa juga pakai ↑ ↓ terus Enter.

## Supplies & tools (baking paper, baking tray, sarung tangan…)

- Kalender → **+ Expense** → **Supplies & tools → stock**. Pilih barangnya, atau **+ New supply** (misal Baking paper, Count (pcs), 2 pack × 100 pcs).
- Stoknya kecatat terpisah dari bahan. Di Stock → Ingredients, pakai filter **All / Ingredients / Supplies & tools**. Supply ada label "Supply".
- Barang yang kepakai tiap batch (misal baking paper 2 lembar) bisa dimasukin ke resep, nanti kepotong otomatis dan ikut ke biaya per pcs. Alat yang dipakai ulang (baking tray) nggak usah dimasukin ke resep, cukup dicatat belinya.
- Bahan lama bisa dipindah ke supply lewat **Edit → Type**.

## Milk tanpa keterangan rasa = Milk original

- Di resep, baris yang cuma ditulis **Milk** (tanpa rasa) otomatis pakai **Milk original**, yaitu Milk tanpa flavor atau yang flavornya Plain / Original / Ori / Fresh / Full cream / UHT.
- Pas import resep dari Excel, "Milk" juga otomatis nyambung ke Milk original.
- Kalau mau rasa lain, pilih **Flavor** pas **+ Made**, atau ganti di kolom "Milk flavor".

## Lebih cepat

App sekarang cuma nggambar ulang halaman yang lagi kebuka. Daftar batch nampilin 30 terbaru dulu, sisanya lewat tombol **Show more**.

## Display (titip jual / consignment)

Menu baru **Display (consignment)** di sidebar.

1. **+ Location**: nama toko/kafe, alamat, kontak, dan **Shop's cut %** kalau tokonya ambil potongan (misal 20%).
2. **+ Put on display**: pilih lokasi, produk, dan jumlahnya. Barangnya langsung keluar dari stok produk. Di Products ditulis "N at displays".
3. **Weekly sales** tiap minggu: isi **Sold** per produk, dan **Taken back** kalau ada yang ditarik. Harga yang lu terima otomatis = harga jual − potongan toko, dan masih bisa diganti. Penjualannya masuk income di Home dan laporan. Yang belum kejual **otomatis kebawa ke minggu depan**.
4. **Take back**: tarik barang. Pilih "Back into my stock" atau "Expired / thrown away".
5. Tiap kartu lokasi punya **Week by week** (awal minggu → taruh → terjual → ditarik → sisa yang kebawa) dan **History**. Entri yang salah bisa dihapus pakai ×.
6. **Monthly recap** (‹ › buat ganti bulan): sisa dari bulan lalu, ditaruh bulan ini, terjual + income, ditarik, sisa di akhir bulan, estimasi nilai sisa, dan persen kejual. Ada rinciannya per lokasi dan per produk.
