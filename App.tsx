import React, { useState, useCallback } from 'react';
import { generateStyledImage, describeImageStyle, generateCreativePrompt, generateIndividualPrompts } from './services/geminiService';
import { fileToImageFile, resizeImageWithPadding } from './utils/imageUtils';
import { ImageFile, AspectRatio, LightingStyle, CameraPerspective } from './types';
import { ImageUploader } from './components/ImageUploader';
import { ControlPanel } from './components/ControlPanel';
import { Lightbox } from './components/Lightbox';
import { Download, History, Image as ImageIcon, Loader, RefreshCcw, Wand2 } from 'lucide-react';

const App: React.FC = () => {
    const [productImages, setProductImages] = useState<ImageFile[]>([]);
    const [referenceImages, setReferenceImages] = useState<ImageFile[]>([]);
    const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
    const [lightingStyle, setLightingStyle] = useState<LightingStyle>('Studio lighting');
    const [cameraPerspective, setCameraPerspective] = useState<CameraPerspective>('Eye-level');
    const [prompt, setPrompt] = useState<string>(`Generate 4 high-quality product photos. 2 images on a clean, pure white background showing only the product: 1 from a front view, and 1 from a side view. The other 2 images should be lifestyle photos featuring a person wearing or interacting with the product.`);
    const [generatedImages, setGeneratedImages] = useState<string[]>([]);
    const [history, setHistory] = useState<string[][]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isGeneratingPrompt, setIsGeneratingPrompt] = useState<boolean>(false);
    const [lightboxImage, setLightboxImage] = useState<string | null>(null);

    const handleGenerateNewPrompt = useCallback(async () => {
        if (productImages.length === 0) {
            alert('Please upload a product image first to get a relevant prompt.');
            return;
        }
        setIsGeneratingPrompt(true);
        try {
            const newPrompt = await generateCreativePrompt(productImages, referenceImages);
            setPrompt(newPrompt);
        } catch (error) {
            console.error('Failed to generate new prompt:', error);
            alert('Could not generate a new prompt. Please try again.');
        } finally {
            setIsGeneratingPrompt(false);
        }
    }, [productImages, referenceImages]);

    const handleGenerate = useCallback(async () => {
        if (productImages.length === 0) {
            alert('Please upload at least one product image.');
            return;
        }
        setIsLoading(true);
        setGeneratedImages([]);

        try {
            let styleDescription = 'a clean, professional setting unless otherwise specified in the prompt.';
            if (referenceImages.length > 0) {
                try {
                    const descriptionPromises = referenceImages.map(describeImageStyle);
                    const descriptions = await Promise.all(descriptionPromises);
                    styleDescription = descriptions.join(' \n\nStyle inspiration from another image: ');
                } catch (error) {
                    console.error('Error describing image style, using default.', error);
                    alert('Could not analyze the style of the reference images. Using default style and proceeding with generation.');
                }
            }
            
            const resizedProductImages = await Promise.all(
                productImages.map(async (img) => ({
                    ...img,
                    base64: await resizeImageWithPadding(img.base64, aspectRatio),
                }))
            );

            const NUM_IMAGES_TO_GENERATE = 4;
            const individualPrompts = await generateIndividualPrompts(prompt, NUM_IMAGES_TO_GENERATE);

            const generationPromises = [];

            for (const singleImagePrompt of individualPrompts) {
                const finalPrompt = `
**Primary Goal:** Create a new, unique, high-quality product photo featuring the user's product.

**User's Product:** The product is provided in the uploaded images. It is the main subject.

**Instruction for THIS specific image:** "${singleImagePrompt}"

**Stylistic Inspiration:**
- Create a scene that embodies the following style: "${styleDescription}".
- Apply this lighting: "${lightingStyle}".
- Use this camera perspective: "${cameraPerspective}".
- The final image must have an aspect ratio of: "${aspectRatio}".

**CRITICAL RULES:**
1.  **DO NOT COPY** the scene or composition from any style reference. Use the style description for INSPIRATION ONLY (mood, lighting, color palette, texture). The generated scene must be new and original.
2.  **DO NOT CHANGE THE PRODUCT.** The user's product must be shown exactly as it appears in the uploaded images. Do not alter its design, color, shape, or any features.
3.  Focus ONLY on the instruction for this specific image. Ignore any broader instructions about generating multiple images.
4.  Ensure the entire product is visible and not awkwardly cropped.
5.  The uploaded product images may have white padding added to fit a specific aspect ratio. IGNORE this padding. The subject is only the product itself, as if it were on a transparent background.`;
                
                const promise = generateStyledImage(finalPrompt, resizedProductImages);
                generationPromises.push(promise);
            }

            const results = await Promise.allSettled(generationPromises);
            const successfulImages = results
                .filter(result => result.status === 'fulfilled' && result.value)
                .map(result => (result as PromiseFulfilledResult<string>).value);

            setGeneratedImages(successfulImages);
            if (successfulImages.length > 0) {
                setHistory(prev => [successfulImages, ...prev]);
            }
        } catch (error) {
            console.error('An error occurred during image generation setup:', error);
            alert('An error occurred before starting image generation. Please check the console.');
        } finally {
            setIsLoading(false);
        }
    }, [productImages, referenceImages, aspectRatio, lightingStyle, cameraPerspective, prompt]);

    const handleDownloadAll = () => {
        generatedImages.forEach((img, index) => {
            const link = document.createElement('a');
            link.href = img;
            link.download = `generated_image_${Date.now()}_${index + 1}.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        });
    };

    return (
        <div className="min-h-screen flex flex-col lg:flex-row bg-brand-bg text-brand-text">
            <aside className="w-full lg:w-1/3 xl:w-1/4 p-4 lg:p-6 bg-brand-surface lg:h-screen lg:overflow-y-auto space-y-6">
                <header className="flex items-center space-x-3 mb-4">
                    <Wand2 className="w-8 h-8 text-brand-primary" />
                    <h1 className="text-2xl font-bold">AI Photo Studio</h1>
                </header>

                <ImageUploader title="Product Images" images={productImages} setImages={setProductImages} />
                <ImageUploader title="Style Reference Images" images={referenceImages} setImages={setReferenceImages} />

                <ControlPanel
                    aspectRatio={aspectRatio} setAspectRatio={setAspectRatio}
                    lightingStyle={lightingStyle} setLightingStyle={setLightingStyle}
                    cameraPerspective={cameraPerspective} setCameraPerspective={setCameraPerspective}
                />

                <div>
                    <div className="flex justify-between items-center mb-2">
                        <h3 className="text-lg font-semibold">Image Generation Prompt</h3>
                        <button 
                            onClick={handleGenerateNewPrompt} 
                            disabled={isGeneratingPrompt || productImages.length === 0}
                            className="p-1 text-brand-text-muted hover:text-brand-primary disabled:text-gray-500 disabled:cursor-not-allowed transition-colors"
                            aria-label="Generate new prompt"
                        >
                            {isGeneratingPrompt ? <Loader className="animate-spin" size={16} /> : <RefreshCcw size={16} />}
                        </button>
                    </div>
                    <textarea
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        className="w-full h-40 p-2 bg-brand-secondary rounded-md border border-gray-600 focus:outline-none focus:ring-2 focus:ring-brand-primary text-sm"
                        placeholder="Describe the 4 images you want to generate..."
                    />
                </div>

                <button
                    onClick={handleGenerate}
                    disabled={isLoading || productImages.length === 0}
                    className="w-full flex justify-center items-center gap-2 bg-brand-primary text-white font-bold py-3 px-4 rounded-lg hover:bg-opacity-90 disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors"
                >
                    {isLoading ? <Loader className="animate-spin" /> : <ImageIcon />}
                    Generate Images
                </button>
            </aside>

            <main className="flex-1 p-4 lg:p-8 overflow-y-auto">
                <div className="max-w-7xl mx-auto">
                    <section>
                        <h2 className="text-3xl font-bold mb-4">Generated Images</h2>
                        {isLoading ? (
                            <div className="flex flex-col items-center justify-center h-64 text-brand-text-muted">
                                <Loader className="w-12 h-12 animate-spin text-brand-primary mb-4" />
                                <p>Generating your masterpiece... this may take a moment.</p>
                            </div>
                        ) : generatedImages.length > 0 ? (
                            <>
                                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
                                    {generatedImages.map((img, index) => (
                                        <div key={index} className="rounded-lg overflow-hidden cursor-pointer"
                                             onClick={() => setLightboxImage(img)}>
                                            <img src={img} alt={`Generated ${index + 1}`} className="w-full h-auto block hover:opacity-80 transition-opacity" />
                                        </div>
                                    ))}
                                </div>
                                <button
                                    onClick={handleDownloadAll}
                                    className="flex items-center gap-2 bg-green-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-green-700 transition-colors"
                                >
                                    <Download size={18} />
                                    Download All
                                </button>
                            </>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-64 border-2 border-dashed border-gray-600 rounded-lg text-brand-text-muted">
                                <ImageIcon className="w-12 h-12 mb-4" />
                                <p>Your generated images will appear here.</p>
                            </div>
                        )}
                    </section>

                    <section className="mt-12">
                         <h2 className="flex items-center gap-2 text-2xl font-bold mb-4">
                            <History />
                            History
                        </h2>
                        {history.length > 0 ? (
                            <div className="space-y-8">
                                {history.map((imageSet, setIndex) => (
                                    <div key={setIndex}>
                                        <h3 className="text-sm text-brand-text-muted mb-2">Generation {history.length - setIndex}</h3>
                                        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
                                            {imageSet.map((img, imgIndex) => (
                                                <div key={imgIndex} className="rounded-md overflow-hidden cursor-pointer"
                                                     onClick={() => setLightboxImage(img)}>
                                                    <img src={img} alt={`History ${setIndex}-${imgIndex}`} className="w-full h-auto block hover:opacity-80 transition-opacity" />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                             <div className="flex flex-col items-center justify-center h-32 border-2 border-dashed border-gray-600 rounded-lg text-brand-text-muted">
                                <p>Your past generations will be stored here.</p>
                            </div>
                        )}
                    </section>
                </div>
            </main>

            {lightboxImage && <Lightbox imageUrl={lightboxImage} onClose={() => setLightboxImage(null)} />}
        </div>
    );
};

export default App;