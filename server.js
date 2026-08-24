const express = require('express');
const cors = require('cors');
const axios = require('axios');
const path = require('path'); // <-- Tambahan untuk membaca path folder

const app = express();
app.use(cors());
app.use(express.json());

// <-- TAMBAHAN BARU: Menyuruh server membaca folder 'public' (tempat HTML & Favicon kamu berada)
app.use(express.static(path.join(__dirname, 'public')));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ==========================================
// 1. JALUR YOUTUBE
// ==========================================
app.get('/download/youtube', async (req, res) => {
    const videoUrl = req.query.url;
    const apiFormat = req.query.format || '720'; 
    if (!videoUrl) return res.status(400).json({ error: 'Link YouTube kosong bos!' });

    try {
        console.log(`[YT API] Memproses: ${videoUrl} | Format: ${apiFormat}`);
        const options = {
            method: 'GET',
            url: 'https://youtube-info-download-api.p.rapidapi.com/ajax/download.php',
            params: { format: apiFormat, add_info: '0', url: videoUrl, audio_quality: '128', allow_extended_duration: 'false', no_merge: 'false', audio_language: 'en' },
            headers: {
                'x-rapidapi-key': '4bce29d549msh6b6d9fa5f7563f5p172e06jsn916601428d74',
                'x-rapidapi-host': 'youtube-info-download-api.p.rapidapi.com'
            }
        };

        const response = await axios.request(options);
        if (!response.data.progress_url) return res.status(500).json({ error: 'Gagal memanggil server YT.' });

        let downloadUrl = null;
        let attempts = 0;
        while (attempts < 15) {
            attempts++;
            await sleep(2000);
            try {
                const progress = await axios.get(response.data.progress_url, { headers: options.headers });
                if (progress.data.success === 1 && progress.data.download_url) {
                    downloadUrl = progress.data.download_url;
                    break; 
                }
            } catch (err) {}
        }

        if (downloadUrl) {
            const formatLabel = apiFormat === 'mp3' ? 'Audio (MP3)' : `Video (${apiFormat}p)`;
            return res.json({ success: true, format: formatLabel, link_download: downloadUrl });
        } else {
            return res.status(500).json({ error: 'Timeout server YT.' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Kesalahan sistem YouTube.' });
    }
});

// ==========================================
// 2. JALUR INSTAGRAM
// ==========================================
app.get('/download/ig', async (req, res) => {
    const igUrl = req.query.url;
    if (!igUrl) return res.status(400).json({ error: 'Link IG kosong bos!' });

    try {
        console.log(`[IG API] Memproses: ${igUrl}`);
        const options = {
            method: 'GET',
            url: 'https://instagram-downloader-download-instagram-stories-videos4.p.rapidapi.com/convert',
            params: { url: igUrl },
            headers: {
                'x-rapidapi-key': '4bce29d549msh6b6d9fa5f7563f5p172e06jsn916601428d74',
                'x-rapidapi-host': 'instagram-downloader-download-instagram-stories-videos4.p.rapidapi.com'
            }
        };

        const response = await axios.request(options);
        const data = response.data;
        if (data.media && data.media.length > 0 && data.media[0].url) {
            return res.json({ success: true, format: data.media[0].type === 'video' ? 'Video IG (MP4)' : 'Foto IG (JPG)', link_download: data.media[0].url });
        } else {
            return res.status(404).json({ error: 'Media IG tidak ditemukan atau akun di-private.' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Kesalahan sistem Instagram.' });
    }
});

// ==========================================
// 3. JALUR TIKTOK
// ==========================================
app.get('/download/tiktok', async (req, res) => {
    const tiktokUrl = req.query.url;
    if (!tiktokUrl) return res.status(400).json({ error: 'Link TikTok kosong bos!' });

    try {
        console.log(`[TIKTOK API] Memproses: ${tiktokUrl}`);
        // Menggunakan public API TikWM (Tanpa key)
        const response = await axios.get(`https://www.tikwm.com/api/?url=${encodeURIComponent(tiktokUrl)}`);
        const data = response.data;

        if (data.code === 0 && data.data && data.data.play) {
            return res.json({ success: true, format: 'Video TikTok (Tanpa Watermark)', link_download: data.data.play });
        } else {
            return res.status(404).json({ error: 'Gagal mengekstrak TikTok. Link salah atau video dihapus.' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Kesalahan sistem TikTok.' });
    }
});

// <-- UBAH BAGIAN BAWAH INI UNTUK HOSTING
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`SERVER FUSION (YT/IG/TIKTOK) Pojok Apps jalan di port ${PORT} 🚀`);
});