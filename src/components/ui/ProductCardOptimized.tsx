import React, { useState, useRef, useEffect } from 'react';
import { Product } from '../../types';
import { useCart } from '../../contexts/CartContext';
import { Heart, ShoppingCart, Star, Eye } from 'lucide-react';

interface ProductCardProps {
  product: Product;
  onViewDetails: (product: Product) => void;
}

// Lazy loading image component
const LazyImage: React.FC<{
  src: string;
  alt: string;
  className: string;
  placeholder?: string;
}> = ({ src, alt, className, placeholder = '/placeholder.svg' }) => {
  const [imageSrc, setImageSrc] = useState(placeholder);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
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
  }, []);

  useEffect(() => {
    if (isInView && src && src !== placeholder) {
      const img = new Image();
      img.onload = () => {
        setImageSrc(src);
        setIsLoaded(true);
      };
      img.onerror = () => {
        setImageSrc(placeholder);
        setIsLoaded(true);
      };
      img.src = src;
    }
  }, [isInView, src, placeholder]);

  return (
    <img
      ref={imgRef}
      src={imageSrc}
      alt={alt}
      className={`${className} transition-opacity duration-300 ${
        isLoaded ? 'opacity-100' : 'opacity-75'
      }`}
      loading="lazy"
    />
  );
};

export default function ProductCardOptimized({ product, onViewDetails }: ProductCardProps) {
  const { addItem } = useCart();
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);

  const images = Array.isArray(product?.product_images)
    ? product.product_images
    : [];
  const primaryImage = images.find(i => i?.is_primary) || images[0] || null;
  const imageUrl = primaryImage?.webp_url || primaryImage?.image_url || '/placeholder.svg';
  const imageAlt = primaryImage?.alt_text || product?.name || 'Product image';
  
  // Memoized discount calculation
  const discount = React.useMemo(() => 
    product.compare_price 
      ? Math.round(((product.compare_price - product.price) / product.compare_price) * 100)
      : 0,
    [product.compare_price, product.price]
  );

  // Memoized price formatter
  const formatPrice = React.useCallback((price: number) => {
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price).replace('RWF', '').trim() + ' RWF';
  }, []);

  const handleAddToCart = React.useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    addItem(product, 1);
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2000);
  }, [addItem, product]);

  const handleWishlist = React.useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setIsWishlisted(!isWishlisted);
  }, [isWishlisted]);

  const handleViewDetails = React.useCallback(() => {
    onViewDetails(product);
  }, [onViewDetails, product]);

  return (
    <div 
      className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden group cursor-pointer transition-all duration-300 hover:shadow-lg hover:-translate-y-1"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handleViewDetails}
    >
      {/* Image container with lazy loading */}
      <div className="relative aspect-square overflow-hidden bg-gray-100">
        <LazyImage
          src={imageUrl}
          alt={imageAlt}
          className="w-full h-full object-contain"
        />
        
        {/* Image description overlay */}
        {primaryImage?.alt_text && (
          <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-75 text-white text-xs p-2 transform translate-y-full group-hover:translate-y-0 transition-transform duration-300">
            <div className="font-medium">{primaryImage.alt_text}</div>
            {(primaryImage.brand || primaryImage.color || primaryImage.type) && (
              <div className="flex gap-2 mt-1 text-xs opacity-90">
                {primaryImage.brand && <span>Brand: {primaryImage.brand}</span>}
                {primaryImage.color && <span>Color: {primaryImage.color}</span>}
                {primaryImage.type && <span>Type: {primaryImage.type}</span>}
              </div>
            )}
          </div>
        )}
        
        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-2">
          {discount > 0 && (
            <span className="px-2 py-1 bg-red-500 text-white text-xs font-bold rounded">
              -{discount}%
            </span>
          )}
          {product.is_featured && (
            <span className="px-2 py-1 bg-orange-500 text-white text-xs font-bold rounded">
              Featured
            </span>
          )}
          {product.stock_quantity <= product.low_stock_threshold && product.stock_quantity > 0 && (
            <span className="px-2 py-1 bg-yellow-500 text-white text-xs font-bold rounded">
              Low Stock
            </span>
          )}
        </div>

        {/* Wishlist button */}
        <button 
          onClick={handleWishlist}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center transition-all ${
            isWishlisted 
              ? 'bg-red-500 text-white' 
              : 'bg-white/90 text-gray-600 hover:bg-white hover:text-red-500'
          }`}
        >
          <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>

        {/* Quick actions */}
        <div className={`absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/60 to-transparent transition-opacity duration-300 ${isHovered ? 'opacity-100' : 'opacity-0'}`}>
          <div className="flex gap-2">
            <button 
              onClick={handleAddToCart}
              disabled={product.stock_quantity === 0}
              className={`flex-1 py-2 rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition ${
                addedToCart 
                  ? 'bg-green-500 text-white' 
                  : product.stock_quantity === 0
                    ? 'bg-gray-400 text-white cursor-not-allowed'
                    : 'bg-white text-gray-900 hover:bg-blue-600 hover:text-white'
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              {addedToCart ? 'Added!' : product.stock_quantity === 0 ? 'Out of Stock' : 'Add to Cart'}
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); onViewDetails(product); }}
              className="p-2 bg-white/90 text-gray-900 rounded-lg hover:bg-blue-600 hover:text-white transition"
            >
              <Eye className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Category */}
        <p className="text-xs text-blue-600 font-medium mb-1">
          {product.category?.name}
        </p>

        {/* Name */}
        <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition">
          {product.name}
        </h3>

        {/* Rating */}
        <div className="flex items-center gap-2 mb-2">
          <div className="flex items-center gap-1">
            {[...Array(5)].map((_, i) => (
              <Star 
                key={i} 
                className={`w-4 h-4 ${i < Math.floor(product.rating) ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} 
              />
            ))}
          </div>
          <span className="text-sm text-gray-500">({product.total_reviews})</span>
        </div>

        {/* Vendor */}
        {product.vendor && (
          <p className="text-xs text-gray-500 mb-2">
            by <span className="text-gray-700">{product.vendor.business_name}</span>
          </p>
        )}

        {/* Price */}
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold text-gray-900">
            {formatPrice(product.price)}
          </span>
          {product.compare_price && (
            <span className="text-sm text-gray-400 line-through">
              {formatPrice(product.compare_price)}
            </span>
          )}
        </div>

        {/* Stock indicator */}
        {product.stock_quantity > 0 && product.stock_quantity <= 5 && (
          <p className="text-xs text-orange-600 mt-2">
            Only {product.stock_quantity} left in stock!
          </p>
        )}
      </div>
    </div>
  );
}