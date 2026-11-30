export function compressImageFile(file: File, maxDimension = 960, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Rasmni o\'qishda xatolik yuz berdi'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Rasm formati qo\'llab-quvvatlanmaydi'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas konteksti topilmadi'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length > 320000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.5);
        }
        if (dataUrl.length > 345000) {
          reject(new Error('Rasm hajmi juda katta. Kichikroq rasm tanlang.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function getVideoEmbedInfo(rawUrl: string): {
  type: 'youtube' | 'mp4' | 'external' | 'none';
  embedUrl: string;
} {
  const url = rawUrl.trim();
  if (!url) return { type: 'none', embedUrl: '' };

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { type: 'none', embedUrl: '' };
    }

    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return { type: 'youtube', embedUrl: `https://www.youtube.com/embed/${v}` };
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts[0] === 'shorts' && parts[1]) {
        return { type: 'youtube', embedUrl: `https://www.youtube.com/embed/${parts[1]}` };
      }
    }
    if (parsed.hostname === 'youtu.be') {
      const id = parsed.pathname.replace('/', '');
      if (id) return { type: 'youtube', embedUrl: `https://www.youtube.com/embed/${id}` };
    }
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname)) {
      return { type: 'mp4', embedUrl: url };
    }
    return { type: 'external', embedUrl: url };
  } catch {
    return { type: 'none', embedUrl: '' };
  }
}
