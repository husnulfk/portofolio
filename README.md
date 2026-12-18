# Portofolio Husnul Fikri

Website portofolio dark mode (**Simple Matte Charcoal Bento**) dibangun dengan **Astro + Tailwind CSS + Content Collections (MDX)**. Dirancang ringan untuk dibuka dari bio Instagram (mobile-first) dan memiliki tampungan terstruktur untuk proyek serta write-up CTF.

## Menjalankan Lokal

```bash
npm install
npm run dev
```

Build produksi dan cek tipe:

```bash
npm run check
npm run build
```

## Cara Mengisi Project & Write-up CTF

1. **Tambah Project:**
   Salin `_templates/project.mdx` ke `src/content/projects/nama-project.mdx` (misal `logsieve.mdx`, `self-order.mdx`, `lms.mdx`), isi frontmatter, lalu ubah `draft: false`.
   - `status: "featured"` menampilkan project di grid bento halaman depan.
   - `status: "published"` menampilkan project di halaman `/projects`.
   - `status: "archive"` menaruh project di bagian Arsip di bawah halaman `/projects` (cocok untuk desain lomba atau tugas kuliah lama).
   - `bentoSpan`: `"large"` (kartu besar kiri), `"wide"` (kanan atas), atau `"compact"` (kanan bawah).
   - Simpan screenshot project di `public/images/projects/` lalu referensikan lewat `coverImage: "/images/projects/nama.png"`.

2. **Tambah Write-up CTF:**
   Salin `_templates/writeup.mdx` ke `src/content/writeups/nama-challenge.mdx`, isi kategori (`Web`, `Forensics`, `Crypto`, `Pwn`, `Reverse`, `Misc`), lalu ubah `draft: false`.

3. **Tambah Tautan Kontak & Sosial:**
   Buka `src/data/site.ts` lalu isi array `links` (GitHub, LinkedIn, Instagram, Email). Tautan yang dikosongkan otomatis tidak dirender.
