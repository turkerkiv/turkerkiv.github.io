> **Note:** This is a sample technical note created to exercise the blog engine (headings, code blocks, tables, and Markdown rendering). To publish new posts, drop `.md` files into `data/blog/` and register them in `data/blog-posts.json`.

Standing up an initial prototype that counts vehicles and pedestrians from campus IP cameras is straightforward: open an RTSP stream with OpenCV, pass each frame to YOLO, and draw bounding boxes.

The real engineering challenge begins when that script must become a **24/7 multi-camera production platform** that also streams annotated video to web browsers with **low end-to-end latency**.

## 1. The First Bottleneck: Synchronous Capture & Queue Buildup

In early iterations, RTSP frame reading, model inference, and WebSocket publishing ran sequentially inside a single loop. Whenever a camera produced 25 FPS while inference ran at 12 FPS, OpenCV's internal decode buffer quietly accumulated stale frames—resulting in **3 to 5 seconds of visible lag** in the browser.

The fix was strictly decoupling producers from consumers:

- **Reader thread:** Continuously drains the RTSP stream and retains only the **latest frame** in a single-slot buffer (dropping stale frames immediately).
- **Inference worker:** Runs in a dedicated process isolated from Django's web workers, resizes incoming frames dynamically, and executes YOLO + ByteTrack.
- **On-demand publisher:** Compresses and broadcasts annotated frames over Redis + Django Channels *only* for cameras that currently have active WebSocket viewers.

```python
import threading
import cv2

class LatestFrameGrabber:
    """Keeps only the most recent frame to avoid RTSP buffer lag."""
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

## 2. Preventing Double Counts: ByteTrack & Hysteresis Bands

Frame-by-frame detection loses object identity during brief occlusions in heavy gate traffic. Every ID reset risks double-counting the same vehicle across the gate line.

ByteTrack helps by associating low-confidence detections during partial occlusion rather than discarding them immediately. On top of that, we added:

1. A directional **hysteresis band** instead of a single 1-pixel threshold line.
2. Centroid motion history across the last `N` frames per track ID.
3. Deduplicated counting triggered only when an unseen track ID cleanly exits the band along the expected direction vector.

## 3. Latency Breakdown & Compression Trade-offs

Streaming raw 1080p frames over WebSocket saturates both server bandwidth and browser decode time. Downscaling display frames to `960px` wide after inference and encoding at JPEG quality `70` cut payload size sharply while keeping bounding boxes and labels crisp.

| Pipeline Stage | Initial Prototype | Optimized Pipeline |
| :--- | :--- | :--- |
| RTSP Buffer Lag | ~2800 ms | < 40 ms |
| Inference + ByteTrack | ~110 ms | ~55 ms |
| Encoding & WebSocket Delivery | ~180 ms | ~65 ms |
| **Total End-to-End Latency** | **~3.1 s** | **< 220 ms** |

## Takeaway

In production vision systems, half of performance comes from model selection and the other half comes from **I/O discipline and backpressure**. Isolating inference workers from the web server, aggressively dropping stale frames, and encoding video only when clients are watching kept latency consistently below 250ms on modest hardware.
