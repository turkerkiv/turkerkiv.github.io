> **Not:** Bu yazı, yeni blog altyapısını (başlıklar, kod blokları, tablolar ve Markdown işleyici) test etmek için hazırlanmış örnek bir teknik çalışma notudur. `data/blog/` dizinine yeni `.md` dosyaları ekleyip `data/blog-posts.json` listesine kaydederek kolayca yeni yazılar yayımlayabilirsiniz.

Kampüs nizamiyelerindeki IP güvenlik kameralarından canlı araç ve yaya sayımı yapan bir sistemi kurarken ilk prototipi ayağa kaldırmak görece kolaydır: OpenCV ile bir RTSP akışı açar, kareyi YOLO modeline verir ve sonucu ekrana basarsınız.

Asıl mühendislik problemi, bu hattı **birden fazla kamerada 7/24 çalışan** ve aynı zamanda seçilen kameranın işlenmiş görüntüsünü **tarayıcıya düşük gecikmeyle** yayınlayan bir kurumsal web uygulamasına dönüştürdüğünüzde başlar.

## 1. İlk Darboğaz: Senkron Okuma ve Kuyruk Şişmesi

İlk denemelerde RTSP kare okuma, model çıkarımı (inference) ve WebSocket gönderimi aynı döngü içinde ardışık çalışıyordu. Kamera saniyede 25 kare üretirken model 12 FPS hızında çalışıyorsa, OpenCV'nin dahili tamponu hızla eski karelerle doluyor ve tarayıcıda **3–5 saniyelik bir gecikme** oluşuyordu.

Çözüm, üretici ve tüketiciyi tamamen ayırmak oldu:

- **Okuyucu iş parçacığı (Reader):** RTSP akışını kesintisiz tüketir, yalnızca **en güncel kareyi** tek elemanlı bir slot içinde tutar (eski kareler bekletilmeden atılır).
- **Çıkarım çalışanı (Worker):** Web sunucusundan izole bir süreçte çalışır, en güncel kareyi alır, dinamik ölçekleme uygular ve YOLO + ByteTrack adımını koşar.
- **Yayın katmanı (Publisher):** Yalnızca aktif olarak izlenen kameralar için işlenmiş kareyi sıkıştırıp Redis/Django Channels üzerinden WebSocket istemcilerine iletir.

```python
import threading
import cv2

class LatestFrameGrabber:
    """RTSP tampon birikmesini önlemek için yalnızca en güncel kareyi saklar."""
    def __init__(self, rtsp_url: str):
        self.cap = cv2.VideoCapture(rtsp_url, cv2.CAP_FFMPEG)
        self.lock = threading.Lock()
        self.frame = None
        self.running = True
        self.thread = threading.Thread(target=self._loop, daemon=True)
        self.thread.start()

    def _loop(self):
        while self.running:
            ok, frame = self.cap.read()
            if not ok:
                continue
            with self.lock:
                self.frame = frame

    def read(self):
        with self.lock:
            return None if self.frame is None else self.frame.copy()
```

## 2. Çift Sayımı Önlemek: ByteTrack ve Sanal Çizgi

Tek karelik nesne tespiti (detection) araçların yoğun olduğu ya da birbirini kısmen perdelediği (occlusion) anlarda kimlik kaybına yol açar. Kimlik her sıfırlandığında aynı araç çizgiyi ikinci kez geçmiş gibi sayılabilir.

ByteTrack'in avantajı, yalnızca yüksek güven skorlu kutuları değil, kısa süreli perdeleme sırasında skoru düşen tespitleri de takip zincirinde tutmasıdır. Bunun yanında:

1. Tek bir çizgi yerine yönlü bir **geçiş bölgesi (hysteresis band)** tanımladık.
2. Her takip ID'si için son `N` karenin merkez noktası (centroid) hareket vektörü hesaplandı.
3. Sayım yalnızca bir nesne belirlenen yön vektörüyle bölgeyi tamamen geçtiğinde ve ID daha önce sayılmadıysa tetiklendi.

## 3. Gecikme Ölçümleri ve Sıkıştırma Dengesi

Tarayıcıya ham 1080p kare basmak hem sunucu bant genişliğini hem de istemci decode süresini zorlar. İzleme paneli için kareleri çıkarım sonrası `960px` genişliğe indirip JPEG kalite parametresini `70` civarında tutmak görüntü netliğinden ödün vermeden belirgin kazanç sağladı.

| Aşama | İlk Prototip | Optimize Hat |
| :--- | :--- | :--- |
| RTSP Tampon Gecikmesi | ~2800 ms | < 40 ms |
| Model Çıkarımı + ByteTrack | ~110 ms | ~55 ms |
| Kare Kodlama & WebSocket Aktarımı | ~180 ms | ~65 ms |
| **Toplam Uçtan Uca Gecikme** | **~3.1 sn** | **< 220 ms** |

## Özet

Gerçek zamanlı görüntü işleme sistemlerinde performansın yarısı model seçiminden, diğer yarısı ise **I/O ve kuyruk disiplininden** gelir. Web sunucusunu ağır çıkarım işinden izole etmek, eski kareleri acımasızca bırakmak ve yalnızca aktif izleyici varken görsel kodlama yapmak, sınırlı donanımda bile stabil ve düşük gecikmeli bir üretim hattı kurmamızı sağladı.
