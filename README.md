# AI Pas Foto Studio

Aplikasi pas foto dengan opsi edit foto menggunakan AI generatif OpenAI.

## Cara mengaktifkan AI generatif

GitHub Pages hanya menyajikan file statis dan **tidak dapat menjalankan** endpoint `/api/generate`. Karena itu, deploy repository ini ke Vercel agar fungsi backend dapat berjalan.

1. Masuk ke https://vercel.com/ lalu pilih **Add New → Project**.
2. Import repository GitHub `Ardiys13/Pas-photo`.
3. Pada **Project Settings → Environment Variables**, tambahkan:
   - Name: `OPENAI_API_KEY`
   - Value: API key dari https://platform.openai.com/api-keys
   - Environment: Production (tambahkan Preview jika diperlukan).
4. Klik **Deploy** atau lakukan **Redeploy** setelah menambahkan variable.
5. Buka URL deployment Vercel. Tombol **Buat dengan AI Generatif** akan mengirim foto sumber dan foto referensi (jika dipilih) ke endpoint backend.
6. Jangan pernah menaruh API key di `index.html`, repository, atau kode JavaScript browser.

## Cara kerja

- Foto pertama adalah foto sumber dan identitas utama.
- Foto kedua (opsional) hanya menjadi referensi gaya studio: pencahayaan, tone warna, kontras, dan kualitas foto.
- Backend mengirim kedua gambar ke OpenAI Image Edits API dengan model `gpt-image-2.5-sunburst`.
- Hasil AI ditampilkan di aplikasi dan dapat diunduh sebagai PNG.

## Persyaratan dan catatan

- Memerlukan akun OpenAI API dengan billing aktif dan akses model gambar yang sesuai. Penggunaan API dikenakan biaya sesuai tarif akun.
- Untuk keamanan, API key hanya disimpan di Environment Variables Vercel.
- Foto diproses oleh layanan OpenAI. Jangan unggah foto orang lain tanpa izin.
- AI berusaha mempertahankan wajah dan pakaian sumber, tetapi hasil generatif tidak menjamin kemiripan identitas 100%. Periksa hasil sebelum digunakan sebagai dokumen resmi.
- Endpoint ini belum memiliki sistem login, CAPTCHA, atau pembatasan pemakaian per pengguna. Tambahkan proteksi/rate limit sebelum membagikan URL publik secara luas.

## File penting

- `index.html`: antarmuka aplikasi.
- `api/generate.js`: backend proxy yang menyimpan API key di server dan memanggil OpenAI.
- `vercel.json`: pengaturan durasi fungsi backend.
