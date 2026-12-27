"""The text of a scanned PDF, recognised on this Mac by macOS (the Vision framework): no page is sent anywhere.

The bridge to macOS (pyobjc) is installed the first time, from PyPI, in a folder of its own
(~/.local/share/alta-library/ocr). Each page is drawn, then read, by a program of its own at low priority, so that a page
that makes it stop costs this book only. Run as a program: python ocr.py <file.pdf> prints one JSON string per page."""
import json, os, subprocess, sys

TOOL = os.path.expanduser("~/.local/share/alta-library/ocr")
PACKAGES = ("pyobjc-framework-Vision", "pyobjc-framework-Quartz")
MAX_PAGES = 1500


def pages(path):
    """One text per page, or None: not a Mac, the bridge did not install, or nothing could be read."""
    if sys.platform != "darwin":
        return None
    python = os.path.join(TOOL, "bin", "python")
    if not os.path.isfile(os.path.join(TOOL, "ready")):
        print(f"INSTALL text recognition (pyobjc, from PyPI, in {TOOL})", flush=True)
        made = subprocess.run([sys.executable, "-I", "-m", "venv", TOOL], capture_output=True).returncode == 0
        if not made or subprocess.run([python, "-I", "-m", "pip", "install", "--quiet", "--disable-pip-version-check", *PACKAGES], capture_output=True).returncode:
            print("WARN text recognition did not install: check the network", flush=True)
            return None
        with open(os.path.join(TOOL, "ready"), "w", encoding="utf-8"):
            pass
    r = subprocess.run(["/usr/bin/nice", "-n", "10", python, "-I", os.path.abspath(__file__), path], capture_output=True, text=True)
    out = []
    for line in r.stdout.splitlines():
        try:
            out.append(json.loads(line))
        except ValueError:
            break
    if r.returncode:
        print(f"WARN text recognition stopped after page {len(out)}", flush=True)
        return None   # half a book is not presented as the book
    return out


def read(path):
    import objc, Quartz, Vision
    from Foundation import NSURL
    doc = Quartz.CGPDFDocumentCreateWithURL(NSURL.fileURLWithPath_(path))
    if doc is None:
        return 1
    count = Quartz.CGPDFDocumentGetNumberOfPages(doc)
    if count > MAX_PAGES:
        return 1
    for n in range(1, count + 1):
        with objc.autorelease_pool():
            page = Quartz.CGPDFDocumentGetPage(doc, n)
            box = Quartz.CGPDFPageGetBoxRect(page, Quartz.kCGPDFCropBox)
            turned = Quartz.CGPDFPageGetRotationAngle(page) % 180 != 0
            w, h = (box.size.height, box.size.width) if turned else (box.size.width, box.size.height)
            scale = min(3.0, 2400 / max(w, h, 1))
            pw, ph = max(1, int(w * scale)), max(1, int(h * scale))
            ctx = Quartz.CGBitmapContextCreate(None, pw, ph, 8, 0, Quartz.CGColorSpaceCreateDeviceRGB(), Quartz.kCGImageAlphaPremultipliedLast)
            Quartz.CGContextSetRGBFillColor(ctx, 1, 1, 1, 1)
            Quartz.CGContextFillRect(ctx, Quartz.CGRectMake(0, 0, pw, ph))
            Quartz.CGContextScaleCTM(ctx, scale, scale)
            Quartz.CGContextConcatCTM(ctx, Quartz.CGPDFPageGetDrawingTransform(page, Quartz.kCGPDFCropBox, Quartz.CGRectMake(0, 0, w, h), 0, True))
            Quartz.CGContextDrawPDFPage(ctx, page)
            image = Quartz.CGBitmapContextCreateImage(ctx)
            request = Vision.VNRecognizeTextRequest.alloc().init()
            request.setRecognitionLevel_(Vision.VNRequestTextRecognitionLevelAccurate)
            request.setUsesLanguageCorrection_(True)
            request.setAutomaticallyDetectsLanguage_(True)
            ok, _ = Vision.VNImageRequestHandler.alloc().initWithCGImage_options_(image, None).performRequests_error_([request], None)
            found = [c[0].string() for c in (o.topCandidates_(1) for o in (request.results() or [])) if len(c)] if ok else []
            print(json.dumps("\n".join(str(x) for x in found), ensure_ascii=True), flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(read(sys.argv[1]))
