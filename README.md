# turkerkiv.github.io

Saf HTML, CSS ve JavaScript ile hazırlanmış, GitHub Pages uyumlu (build gerektirmeyen) kişisel portfolyo ve teknik blog.

## İçerikleri Kodlara Dokunmadan Nasıl Güncellersin?

Düzenlenebilir tüm içerikler `data/` klasöründe ayrı JSON dosyalarındadır. Her öğenin Türkçe (`tr`) ve İngilizce (`en`) metni yan yanadır. Yeni eklediğin bir öğeye geçici olarak sadece `tr` yazsan bile site kırılmaz; İngilizce görünümde otomatik olarak `tr` metnine düşer.

| Ne güncellemek istiyorsun? | Düzenlenecek dosya |
| :--- | :--- |
| Ad, unvan, Hakkında paragrafları, İletişim metni, GitHub/LinkedIn/CV linki | `data/profile.json` |
| İş deneyimleri (`work`) ve topluluk/gönüllü roller (`communities`) | `data/experience.json` |
| Eğitim, GANO, başarılar/ödüller, yabancı diller, teknik yetkinlikler | `data/credentials.json` |
| Projeler ve proje detay sayfaları (`project.html?id=...`) | `data/projects.json` |
| Blog yazıları listesi | `data/blog-posts.json` |
| Blog yazılarının Markdown içerikleri | `data/blog/*.md` |
| Menü / buton gibi sabit arayüz etiketleri | `data/ui.json` |

### Yeni Proje Eklemek
`data/projects.json` dosyasının başına mevcut projelerden birini kopyalayıp `id`, `year`, `categoryKey` (`ai`, `systems` veya `product`), `stack` ve `tr` / `en` alanlarını doldurman yeterli. Ana sayfada listelenir ve `project.html?id=<id>` sayfası otomatik oluşur.

### Yeni Blog Yazısı Eklemek
1. `data/blog/` içine Markdown dosyanı ekle (ör. `yeni-yazi.tr.md`, istersen `yeni-yazi.en.md`).
2. `data/blog-posts.json` listesinin başına bir obje ekle:

```json
{
  "slug": "yeni-yazi",
  "date": "2026-12-20",
  "readingTime": { "tr": "5 dk okuma", "en": "5 min read" },
  "tags": ["backend", "go"],
  "tr": {
    "title": "Yazı Başlığı",
    "summary": "Kısa özet.",
    "file": "data/blog/yeni-yazi.tr.md"
  },
  "en": {
    "title": "Post Title",
    "summary": "Short summary.",
    "file": "data/blog/yeni-yazi.en.md"
  }
}
```

## Yerel Önizleme

```bash
python3 -m http.server 4173
```

Ardından `http://127.0.0.1:4173` adresini aç.

## Eski Sürüm

Önceki Blueprint portfolyo sürümü `archive/v1-blueprint` git dalında yedeklidir.
