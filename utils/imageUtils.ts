import { ImageFile } from './types';

export const fileToImageFile = (file: File): Promise<ImageFile> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      if (base64) {
        resolve({
          id: `${file.name}-${file.lastModified}`,
          base64: base64.split(',')[1],
          file,
          mimeType: file.type,
        });
      } else {
        reject(new Error('Failed to read file as base64.'));
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
};

export const resizeImageWithPadding = (base64: string, targetAspectRatio: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const [targetWidth, targetHeight] = targetAspectRatio.split(':').map(Number);
      const targetRatio = targetWidth / targetHeight;
      const sourceRatio = img.width / img.height;

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        return reject(new Error('Could not get canvas context'));
      }
      
      const MAX_DIMENSION = 1024;
      
      if (targetRatio >= 1) { 
          canvas.width = MAX_DIMENSION;
          canvas.height = MAX_DIMENSION / targetRatio;
      } else { 
          canvas.height = MAX_DIMENSION;
          canvas.width = MAX_DIMENSION * targetRatio;
      }

      let drawWidth, drawHeight, xOffset, yOffset;

      if (sourceRatio > targetRatio) {
          drawWidth = canvas.width;
          drawHeight = drawWidth / sourceRatio;
          xOffset = 0;
          yOffset = (canvas.height - drawHeight) / 2;
      } else {
          drawHeight = canvas.height;
          drawWidth = drawHeight * sourceRatio;
          yOffset = 0;
          xOffset = (canvas.width - drawWidth) / 2;
      }
      
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, xOffset, yOffset, drawWidth, drawHeight);

      resolve(canvas.toDataURL('image/jpeg').split(',')[1]);
    };
    img.onerror = (err) => reject(err);
    img.src = `data:image/jpeg;base64,${base64}`;
  });
};
