
import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface LightboxProps {
    imageUrl: string;
    onClose: () => void;
}

export const Lightbox: React.FC<LightboxProps> = ({ imageUrl, onClose }) => {
    useEffect(() => {
        const handleEsc = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleEsc);

        return () => {
            window.removeEventListener('keydown', handleEsc);
        };
    }, [onClose]);

    return (
        <div 
            className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4"
            onClick={onClose}
        >
            <div 
                className="relative max-w-full max-h-full"
                onClick={(e) => e.stopPropagation()}
            >
                <img src={imageUrl} alt="Full resolution view" className="max-w-full max-h-[90vh] object-contain" />
                <button
                    onClick={onClose}
                    className="absolute top-0 right-0 m-4 p-2 bg-white bg-opacity-20 text-white rounded-full hover:bg-opacity-40 transition-colors"
                    aria-label="Close lightbox"
                >
                    <X size={24} />
                </button>
            </div>
        </div>
    );
};
