// Keep the complete multipart body under the default Server Action limit.
export async function returnUpload(form: HTMLFormElement) {
  const data = new FormData(form);
  const files = data.getAll("photos");
  data.delete("photos");
  for (const file of files) {
    if (!(file instanceof File) || !file.size) continue;
    if (file.size <= 250000) {
      data.append("photos", file);
      continue;
    }
    const image = await createImageBitmap(file);
    try {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) throw Error("Image preview unavailable");
      let blob: Blob | null = null;
      for (const bound of [1400, 1080, 800, 540]) {
        const ratio = Math.min(1, bound / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * ratio));
        canvas.height = Math.max(1, Math.round(image.height * ratio));
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/jpeg", 0.8),
        );
        if (blob && blob.size <= 250000) break;
      }
      if (!blob || blob.size > 250000)
        throw Error("Please choose a smaller photo");
      data.append("photos", blob, "photo.jpg");
    } finally {
      image.close();
    }
  }
  return data;
}
