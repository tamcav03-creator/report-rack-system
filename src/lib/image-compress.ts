export interface CompressedImageResult {
  file: File;
  previewDataUrl: string;
  originalSize: number;
  compressedSize: number;
  width: number;
  height: number;
}

/**
 * Resize and compress cover images automatically on the client before uploading.
 * Targets crisp portrait book-cover dimensions (max 540x720) in WebP/JPEG format.
 */
export async function compressCoverImage(
  file: File,
  maxWidth = 540,
  maxHeight = 720,
  quality = 0.82
): Promise<CompressedImageResult> {
  const imageUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("ไม่สามารถอ่านไฟล์รูปภาพนี้ได้"));
      el.src = imageUrl;
    });

    let targetWidth = img.naturalWidth || img.width;
    let targetHeight = img.naturalHeight || img.height;

    const widthRatio = maxWidth / targetWidth;
    const heightRatio = maxHeight / targetHeight;
    const scale = Math.min(1, widthRatio, heightRatio);

    targetWidth = Math.max(1, Math.round(targetWidth * scale));
    targetHeight = Math.max(1, Math.round(targetHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("เบราว์เซอร์ไม่รองรับการย่อขนาดรูปภาพ");
    }

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const mimeType = "image/jpeg";
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error("บีบอัดรูปหน้าปกไม่สำเร็จ"));
        },
        mimeType,
        quality
      );
    });

    const baseName = file.name.replace(/\.[^.]+$/, "") || "cover";
    const compressedFile = new File([blob], `${baseName}.jpg`, {
      type: mimeType,
      lastModified: Date.now(),
    });

    const previewDataUrl = canvas.toDataURL(mimeType, quality);

    return {
      file: compressedFile,
      previewDataUrl,
      originalSize: file.size,
      compressedSize: compressedFile.size,
      width: targetWidth,
      height: targetHeight,
    };
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}
