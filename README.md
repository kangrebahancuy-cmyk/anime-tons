# Juju Otaku / Anime Tons

Platform streaming anime Next.js dengan **Admin Console** untuk mengelola provider API, profil anime, katalog endpoint, custom endpoint, dan pengujian response.

## Fitur Admin Console

Buka **`/admin`**.

- Login admin terpisah dengan HTTP-only cookie.
- CRUD provider API, termasuk base URL dan status enabled/disabled.
- CRUD profil anime: judul, slug publik, provider, slug/ID provider, endpoint detail, poster, sinopsis, draft/published, dan featured.
- Katalog **200+ endpoint** dari dokumentasi yang diberikan: Otakudesu, Donghua, Samehadaku, Animasu, Kusonime, Anoboy, Oploverz, Stream, Animekuindo, Nimegami, Alqanime, Donghub, Winbu, dan Animekompi.
- Provider tambahan **Dongworld** dan **Animein**.
- Menu **Custom Endpoint** untuk API yang belum ada di katalog.
- Filter, pencarian, dan paginasi katalog endpoint.
- API Tester dengan parameter path, query, method, JSON body, URL override, latency, dan response inspector.
- Pemilihan provider utama situs dan profil unggulan dari Overview/Settings.
- Log aktivitas perubahan konfigurasi.

### Login development

Pada mode development, credential bawaan adalah:

```text
Username: admin
Password: admin123
```

Untuk production, isi `ADMIN_USERNAME`, `ADMIN_PASSWORD`, dan `ADMIN_SESSION_SECRET`. Login production tidak memiliki credential bawaan.

## Konfigurasi provider

1. Buka **Provider API** di admin.
2. Untuk Dongworld, isi base URL API pada provider Dongworld. Provider ini sengaja dimulai sebagai `needs_config` karena base URL tidak boleh ditebak.
3. Animein memiliki base URL awal `https://rest-anim.vercel.app`; ganti dengan base URL API Animein Anda melalui `ANIMEIN_API_URL` atau form provider jika memakai instance sendiri.
4. Aktifkan provider, lalu pilih sebagai **Provider utama situs** di Overview atau Settings.
5. Gunakan **API Tester** untuk memeriksa endpoint sebelum membuat profil.

Base URL adalah root API. Misalnya, jika base URL adalah `https://api.contoh.com`, path `/anime/detail/:slug` akan menghasilkan `https://api.contoh.com/anime/detail/one-piece`.

## Membuat profil anime

1. Buka **Profil Anime → Tambah Profil**.
2. Isi judul dan slug halaman, misalnya `/detail/one-piece`.
3. Pilih provider dan isi `providerSlug` dengan slug/ID yang dikembalikan API.
4. Pilih endpoint detail provider (opsional, tetapi direkomendasikan).
5. Simpan sebagai **Published** agar dapat dipakai halaman detail.

Profil dapat memakai provider yang berbeda dari provider utama situs. Saat slug provider yang sama ditemukan, aplikasi juga akan mencocokkannya dengan profil yang tersimpan.

## Custom endpoint

Buka **Custom Endpoint → Tambah Custom Endpoint**.

- `GET`, `POST`, `PUT`, `PATCH`, dan `DELETE` didukung oleh API Tester.
- Parameter path ditulis `:nama`, contoh `/anime/detail/:slug`.
- Parameter path opsional ditulis `:page?`, contoh `/anime/home/:page?`.
- Query parameters diisi di API Tester sebagai `page=1` atau beberapa baris `key=value`.
- Endpoint custom dapat ditandai sebagai capability `detail`, `search`, `episode`, `list`, dan lainnya agar bisa dipakai oleh integrasi publik.

## Penyimpanan konfigurasi

Konfigurasi admin disimpan di:

```text
.data/admin-panel.json
```

Folder `.data` diabaikan oleh Git. File dibuat otomatis dari katalog awal. Untuk deployment, arahkan `ADMIN_DATA_FILE` ke **volume persisten** atau storage bersama; filesystem ephemeral serverless tidak cocok untuk penyimpanan konfigurasi yang berubah.

Database Prisma yang sudah ada tetap optional untuk riwayat pengguna dan tidak diperlukan oleh Admin Console.

## Integrasi halaman publik

Provider aktif dari admin digunakan oleh:

- Beranda (ongoing dan completed)
- Pencarian
- Detail anime dan pemetaan profil
- Daftar anime A–Z
- Download batch
- Player episode melalui `/api/public/episode/[slug]`

Endpoint publik juga tersedia di `/api/public/config` dan `/api/public/list`.

## Change Profile di beranda

Menu **Change Profile** menampilkan profil dengan status `published` dan provider yang enabled serta memiliki base URL. Pilihan bersifat request-local dan tidak mengubah pengaturan admin global:

- `/?profile=<id-profil>` memakai provider dan endpoint detail profil tersebut.
- `/?provider=<id-provider>` memakai provider tersebut tanpa profil.
- Pilihan diteruskan ke daftar anime, pencarian, detail, download, dan episode.
- Jika provider tidak memiliki endpoint `ongoing`/`completed`/`list`, runtime memakai endpoint katalog yang tersedia (misalnya `home` atau `latest`) dan mengembalikan `resolvedCapability` pada API daftar.

`/api/public/config?profile=<id-profil>` juga mengembalikan `selectedProfile` dan `selectedEndpoint` untuk memverifikasi konfigurasi yang sedang dipakai.

## Environment

Salin `.env.example` ke `.env.local` dan sesuaikan nilainya. Variabel penting:

```env
NEXT_PUBLIC_API_URL=https://www.sankavollerei.web.id/anime/animasu
DONGWORLD_API_URL=
ANIMEIN_API_URL=https://rest-anim.vercel.app
ADMIN_USERNAME=admin
ADMIN_PASSWORD=change-me-now
ADMIN_SESSION_SECRET=change-this-admin-session-secret
ADMIN_DATA_FILE=.data/admin-panel.json
```

## Development & build

```bash
npm install
npm run dev
npm run lint
npm run build
```

Server development harus diakses melalui `0.0.0.0` pada lingkungan preview.

## API Admin

Semua route berikut memerlukan sesi admin, kecuali login/logout:

```text
GET  /api/admin/state
GET  /api/admin/providers
POST /api/admin/providers
PATCH /api/admin/providers/:id
DELETE /api/admin/providers/:id

GET  /api/admin/endpoints
POST /api/admin/endpoints
PATCH /api/admin/endpoints/:id
DELETE /api/admin/endpoints/:id

GET  /api/admin/profiles
POST /api/admin/profiles
PATCH /api/admin/profiles/:id
DELETE /api/admin/profiles/:id

PATCH /api/admin/settings
POST /api/admin/test
POST /api/admin/login
POST /api/admin/logout
```
