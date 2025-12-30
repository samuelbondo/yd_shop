import React, { useState, useRef, useEffect } from 'react';

interface OptimizedImageProps {
  src: string;
  webpSrc?: string;
  thumbnailSrc?: string;
  alt: string;
  className?: string;
  placeholder?: string;
  lazy?: boolean;
  onLoad?: () => void;
  onError?: () => void;
}

export const OptimizedImage: React.FC<OptimizedImageProps> = ({
  src,
  webpSrc,
  thumbnailSrc,
  alt,
  className = '',
  placeholder = '/placeholder.svg',
  lazy = true,
  onLoad,
  onError
}) => {
  const [currentSrc, setCurrentSrc] = useState(lazy ? placeholder : src);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isInView, setIsInView] = useState(!lazy);
  const [hasError, setHasError] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  // Check WebP support
  const supportsWebP = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    return canvas.toDataURL('image/webp').indexOf('data:image/webp') === 0;
  };

  // Intersection Observer for lazy loading
  useEffect(() => {
    if (!lazy) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: '50px' }
    );

    if (imgRef.current) {
      observer.observe(imgRef.current);
    }

    return () => observer.disconnect();
  }, [lazy]);

  // Load appropriate image when in view
  useEffect(() => {
    if (!isInView) return;

    const loadImage = async () => {
      // Determine best source
      let imageSrc = src;
      if (webpSrc && supportsWebP()) {
        imageSrc = webpSrc;
      }

      // Preload image
      const img = new Image();
      
      img.onload = () => {
        setCurrentSrc(imageSrc);
        setIsLoaded(true);
        onLoad?.();
        URL.revokeObjectURL(img.src);
      };
      
      img.onerror = () => {
        URL.revokeObjectURL(img.src);
        // Fallback to original if WebP fails
        if (imageSrc === webpSrc && src !== webpSrc) {
          const fallbackImg = new Image();
          fallbackImg.onload = () => {
            setCurrentSrc(src);
            setIsLoaded(true);
            onLoad?.();
          };
          fallbackImg.onerror = () => {
            setCurrentSrc(placeholder);
            setHasError(true);
            onError?.();
          };
          fallbackImg.src = src;
        } else {
          setCurrentSrc(placeholder);
          setHasError(true);
          onError?.();
        }
      };
      
      img.src = imageSrc;
    };

    loadImage();
  }, [isInView, src, webpSrc, placeholder, onLoad, onError]);

  return (
    <img
      ref={imgRef}
      src={currentSrc}
      alt={alt}
      className={`${className} transition-opacity duration-300 ${
        isLoaded && !hasError ? 'opacity-100' : 'opacity-75'
      }`}
      loading={lazy ? 'lazy' : 'eager'}
    />
  );
};

// Picture element with WebP support
export const ResponsiveImage: React.FC<{
  src: string;
  webpSrc?: string;
  thumbnailSrc?: string;
  alt: string;
  className?: string;
  sizes?: string;
}> = ({ src, webpSrc, thumbnailSrc, alt, className, sizes }) => {
  return (
    <picture className={className}>
      {webpSrc && (
        <source srcSet={webpSrc} type="image/webp" sizes={sizes} />
      )}
      <source srcSet={src} type="image/jpeg" sizes={sizes} />
      <img src={src} alt={alt} className="w-full h-full object-cover" />
    </picture>
  );
};

// Hook for progressive image loading
export const useProgressiveImage = (src: string, webpSrc?: string) => {
  const [currentSrc, setCurrentSrc] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError(false);

    // Check WebP support and choose appropriate source
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const supportsWebP = canvas.toDataURL('image/webp').indexOf('data:image/webp') === 0;
    
    const imageSrc = webpSrc && supportsWebP ? webpSrc : src;

    const img = new Image();
    img.onload = () => {
      setCurrentSrc(imageSrc);
      setLoading(false);
    };
    img.onerror = () => {
      // Try fallback if WebP failed
      if (imageSrc === webpSrc && src !== webpSrc) {
        const fallbackImg = new Image();
        fallbackImg.onload = () => {
          setCurrentSrc(src);
          setLoading(false);
        };
        fallbackImg.onerror = () => {
          setError(true);
          setLoading(false);
        };
        fallbackImg.src = src;
      } else {
        setError(true);
        setLoading(false);
      }
    };
    img.src = imageSrc;
  }, [src, webpSrc]);

  return { src: currentSrc, loading, error };
};