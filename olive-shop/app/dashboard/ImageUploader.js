"use client";

import { useState } from "react";

function compressImage(file, maxWidth = 1000, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function readVideo(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
}

const isVideo = (src) =>
  typeof src === "string" &&
  (src.startsWith("data:video/") || /\.(mp4|webm|mov)(\?|$)/i.test(src));

export default function ImageUploader({ initialImages, action }) {
  const [images, setImages] = useState(initialImages);
  const [busy, setBusy] = useState(false);

  async function handleFiles(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setBusy(true);
    try {
      const uploaded = await Promise.all(
        files.map((f) => (f.type.startsWith("video/") ? readVideo(f) : compressImage(f)))
      );
      setImages((prev) => [...prev, ...uploaded]);
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  }

  function removeAt(idx) {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  }

  return (
    <form action={action} style={{ display: "flex", flexDirection: "column", gap: "10px", width: "100%" }}>
      <input type="hidden" name="images" value={JSON.stringify(images)} />
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
        <label style={{ display: "inline-block", padding: "6px 12px", background: "#eef0e4", border: "1px solid #cfd4c0", borderRadius: "4px", cursor: "pointer", fontSize: ".9rem" }}>
          {busy ? "Processing..." : "+ Upload Photos / Video"}
          <input type="file" accept="image/*,video/*" multiple onChange={handleFiles} style={{ display: "none" }} />
        </label>
        <button type="submit" disabled={busy || images.length === 0} style={{ cursor: "pointer" }}>
          Save Images
        </button>
      </div>
      {images.length > 0 && (
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {images.map((src, i) => (
            <div key={i} style={{ position: "relative", width: "64px", height: "64px" }}>
              {isVideo(src) ? (
                <video src={src} muted playsInline style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "6px", border: "1px solid #cfd4c0" }} />
              ) : (
                <img src={src} alt={`Product ${i + 1}`} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "6px", border: "1px solid #cfd4c0" }} />
              )}
              <button
                type="button"
                onClick={() => removeAt(i)}
                aria-label="Remove image"
                style={{ position: "absolute", top: "-6px", right: "-6px", width: "20px", height: "20px", borderRadius: "50%", border: "none", background: "#b3261e", color: "#fff", fontSize: "12px", lineHeight: "20px", padding: 0, cursor: "pointer" }}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </form>
  );
}
