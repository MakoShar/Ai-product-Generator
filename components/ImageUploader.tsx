
import React, { useCallback } from 'react';
import { ImageFile } from '../types';
import { fileToImageFile } from '../utils/imageUtils';
import { Upload, X } from 'lucide-react';

interface ImageUploaderProps {
    title: string;
    images: ImageFile[];
    setImages: React.Dispatch<React.SetStateAction<ImageFile[]>>;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ title, images, setImages }) => {
    const handleFileChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files) {
            const files = Array.from(event.target.files);
            const imageFilePromises = files.map(fileToImageFile);
            const newImageFiles = await Promise.all(imageFilePromises);
            setImages(prev => [...prev, ...newImageFiles]);
        }
    }, [setImages]);

    const removeImage = (id: string) => {
        setImages(prev => prev.filter(image => image.id !== id));
    };

    return (
        <div>
            <h3 className="text-lg font-semibold mb-2">{title}</h3>
            <div className="p-4 border-2 border-dashed border-gray-600 rounded-lg text-center bg-brand-secondary">
                <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleFileChange}
                    id={`file-upload-${title.replace(/\s+/g, '-')}`}
                    className="hidden"
                />
                <label htmlFor={`file-upload-${title.replace(/\s+/g, '-')}`} className="cursor-pointer text-brand-text-muted hover:text-brand-primary">
                    <Upload className="mx-auto h-8 w-8" />
                    <p className="mt-1 text-sm">Click to upload or drag and drop</p>
                </label>
            </div>
            {images.length > 0 && (
                <div className="mt-4 grid grid-cols-3 gap-2">
                    {images.map(image => (
                        <div key={image.id} className="relative group">
                            <img src={`data:${image.mimeType};base64,${image.base64}`} alt={image.file.name} className="w-full h-20 object-cover rounded-md" />
                            <button
                                onClick={() => removeImage(image.id)}
                                className="absolute top-0 right-0 m-1 p-0.5 bg-black bg-opacity-60 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                aria-label="Remove image"
                            >
                                <X size={14} />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
