"""Local, optional image/QR adapter. Decode and re-encode before review."""

import io
import sys


def run() -> None:
    if sys.argv[1] == "qr":
        import qrcode

        qrcode.make(sys.stdin.buffer.read(1024).decode("utf8")).save(sys.stdout.buffer, "PNG")
        return
    from PIL import Image

    raw = sys.stdin.buffer.read(500001)
    with Image.open(io.BytesIO(raw), formats=["JPEG"]) as pic:
        if len(raw) > 500000 or max(pic.size) > 1400:
            raise ValueError("image too large")
        pic.convert("RGB").save(sys.stdout.buffer, "JPEG", quality=86)


if __name__ == "__main__":
    run()
