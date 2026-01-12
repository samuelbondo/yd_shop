import React, { useState, useEffect } from 'react';
import { Product, Review, ProductVariant } from '../../types';
import { useCart } from '../../contexts/CartContext';
import { useProductCache } from '../../contexts/ProductCacheContext';
import { ReviewService } from '../../lib/reviewService';
import { ProductService } from '../../lib/productService';
import { supabase } from '../../lib/supabase';
import VendorPaymentInfo from '../ui/VendorPaymentInfo';
import { DisplaySanitizer } from '../../lib/displaySanitizer';
import ErrorBoundary from '../ErrorBoundary';
import { ArrowLeft, Heart, ShoppingCart, Star, Truck, Shield, Clock, Minus, Plus, Share2, MapPin, Check, MessageSquare, User } from 'lucide-react';
interface ProductDetailPageProps {
  product?: Product;
  productId?: string;
  onBack: () => void;
  onNavigate: (page: string) => void;
}
export default function ProductDetailPage({ product: initialProduct, productId, onBack, onNavigate }: ProductDetailPageProps) {
  const { addItem } = useCart();
  const { getProduct } = useProductCache();
  const [product, setProduct] = useState<Product | null>(initialProduct || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [ratingSummary, setRatingSummary] = useState({
    averageRating: 0,
    totalReviews: 0,
    ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  });
  // Fetch product if not provided
  useEffect(() => {
    const fetchProduct = async () => {
      if (!productId || product) return;
      setLoading(true);
      setError(null);
      try {
        // First check cache
        const cachedProduct = getProduct(productId);
        if (cachedProduct) {
          setProduct(cachedProduct);
          setLoading(false);
          return;
        }
        // Fallback to network request with retry logic
        let attempts = 0;
        const maxAttempts = 3;
        while (attempts < maxAttempts) {
          try {
            const result = await ProductService.getProductById(productId);
            if (result.error || !result.data) {
              if (attempts === maxAttempts - 1) {
                setError('Product not found');
              }
            } else {
              setProduct(result.data);
              break;
            }
          } catch (err) {
            console.error(`Error fetching product (attempt ${attempts + 1}):`, err);
            if (attempts === maxAttempts - 1) {
              setError('Failed to load product');
            }
          }
          attempts++;
          if (attempts < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, 1000 * attempts)); // Exponential backoff
          }
        }
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [productId, product, getProduct]);
  // Early return for loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
          <p className="text-gray-600">Loading product...</p>
        </div>
      </div>
    );
  }
  // Early return for error state
  if (error || !product) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">{error || 'Product not found'}</p>
          <p className="text-sm text-gray-500 mt-2">Product ID: {productId}</p>
          <button
            onClick={onBack}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg"
          >
            Back to Products
          </button>
        </div>
      </div>
    );
  }
  const currentPrice = selectedVariant?.price || product.price;
  const currentStock = selectedVariant?.stock_quantity || product.stock_quantity;
  const images = product?.product_images || product?.images || [];
  const safeSelectedIndex = selectedImage >= 0 && selectedImage < images.length ? selectedImage : 0;
  const primaryImage = images.length > 0 ? images[safeSelectedIndex] : null;
  const imageUrl = primaryImage?.image_url || '/placeholder.svg';
  const imageAlt = primaryImage?.alt_text || product?.name || 'Product image';
  const discount = product?.compare_price
    ? Math.round(((product.compare_price - product.price) / product.compare_price) * 100)
    : 0;
  useEffect(() => {
    if (product?.id) {
      fetchReviews();
      fetchVariants();
    }
  }, [product?.id]);
  const fetchVariants = async () => {
    if (!product?.id) return;
    try {
      const { data } = await supabase
        .from('product_variants')
        .select('*')
        .eq('product_id', product.id)
        .eq('is_active', true);
      if (data) {
        setVariants(data);
        if (data.length > 0) setSelectedVariant(data[0]);
      }
    } catch (error) {
      console.error('Error fetching variants:', error);
    }
  };
  const fetchReviews = async () => {
    if (!product?.id) return;
    setLoadingReviews(true);
    try {
      const [reviewsResult, summaryResult] = await Promise.all([
        ReviewService.getProductReviews(product.id),
        ReviewService.getProductRatingSummary(product.id)
      ]);
      if (!reviewsResult.error) {
        setReviews(reviewsResult.data);
      }
      if (!summaryResult.error) {
        setRatingSummary(summaryResult.data);
      }
    } catch (error) {
      console.error('Error fetching reviews:', error);
    } finally {
      setLoadingReviews(false);
    }
  };
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price).replace('RWF', '').trim() + ' RWF';
  };
  const handleAddToCart = () => {
    const selectedImageId = images.length > 0 ? images[safeSelectedIndex]?.id : null;
    addItem(product, quantity, selectedVariant || undefined, selectedImageId);
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2000);
  };
  const handleBuyNow = () => {
    const selectedImageId = images.length > 0 ? images[safeSelectedIndex]?.id : null;
    addItem(product, quantity, selectedVariant || undefined, selectedImageId);
    onNavigate('cart');
  };
  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4">
          {/* Breadcrumb */}
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-gray-600 hover:text-blue-600 mb-6 transition"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Products
          </button>
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="grid lg:grid-cols-2 gap-8 p-6 lg:p-8">
            {/* Images */}
            <div>
              <div className="relative aspect-square rounded-xl overflow-hidden bg-gray-100 mb-4 product-image-container">
                <img 
                  src={imageUrl} 
                  alt={imageAlt}
                  className="w-full h-full object-cover sm:object-contain product-image"
                  style={{ objectPosition: 'center' }}
                />
                {primaryImage?.alt_text && (
                  <div className="absolute bottom-4 left-4 right-4 bg-black bg-opacity-75 text-white text-sm p-2 rounded hidden sm:block">
                    <div className="font-medium">{String(primaryImage.alt_text || '').replace(/[<>&"']/g, '').substring(0, 100)}</div>
                    {(primaryImage.brand || primaryImage.color || primaryImage.type) && (
                      <div className="flex gap-3 mt-1 text-xs opacity-90">
                        {primaryImage.brand && <span>Brand: {String(primaryImage.brand).replace(/[<>&"']/g, '').substring(0, 30)}</span>}
                        {primaryImage.color && <span>Color: {String(primaryImage.color).replace(/[<>&"']/g, '').substring(0, 20)}</span>}
                        {primaryImage.type && <span>Type: {String(primaryImage.type).replace(/[<>&"']/g, '').substring(0, 20)}</span>}
                      </div>
                    )}
                  </div>
                )}
                {discount > 0 && (
                  <span className="absolute top-4 left-4 px-3 py-1.5 bg-red-500 text-white text-sm font-bold rounded-lg">
                    -{discount}% OFF
                  </span>
                )}
                <button 
                  onClick={() => setIsWishlisted(!isWishlisted)}
                  className={`absolute top-4 right-4 w-10 h-10 rounded-full flex items-center justify-center transition ${
                    isWishlisted ? 'bg-red-500 text-white' : 'bg-white text-gray-600 hover:text-red-500'
                  }`}
                >
                  <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-current' : ''}`} />
                </button>
              </div>
              {/* Thumbnail gallery */}
              {images && images.length > 1 && (
                <div className="flex gap-2 sm:gap-3 overflow-x-auto pb-2 scrollbar-hide">
                  {images.map((img, i) => (
                    <div key={img.id || i} className="relative flex-shrink-0">
                      <button
                        onClick={() => setSelectedImage(i)}
                        className={`w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden border-2 transition ${
                          selectedImage === i ? 'border-blue-600' : 'border-transparent'
                        }`}
                      >
                        <img 
                          src={img.image_url || '/placeholder.svg'} 
                          alt={img.alt_text || `${product?.name} ${i + 1}`}
                          className="w-full h-full object-cover"
                          style={{ objectPosition: 'center' }}
                        />
                      </button>
                      {(img.alt_text || img.brand || img.color || img.type) && (
                        <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-75 text-white text-xs p-1 rounded-b hidden sm:block">
                          <div className="truncate">{String(img.alt_text || '').replace(/[<>&"']/g, '').substring(0, 50)}</div>
                          {(img.brand || img.color || img.type) && (
                            <div className="flex gap-1 text-xs opacity-75 truncate">
                              {img.brand && <span>{String(img.brand).replace(/[<>&"']/g, '').substring(0, 20)}</span>}
                              {img.color && <span>{String(img.color).replace(/[<>&"']/g, '').substring(0, 15)}</span>}
                              {img.type && <span>{String(img.type).replace(/[<>&"']/g, '').substring(0, 15)}</span>}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            {/* Details */}
            <div>
              {/* Category */}
              <p className="text-blue-600 font-medium text-sm mb-2">
                {product?.category?.name || product?.category_name || 'Electronics'}
              </p>
              {/* Name */}
              <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-4">
                {DisplaySanitizer.productName(product.name)}
              </h1>
              {/* Rating */}
              <div className="flex items-center gap-4 mb-4">
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star 
                      key={i} 
                      className={`w-5 h-5 ${i < Math.floor(ratingSummary.averageRating) ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} 
                    />
                  ))}
                  <span className="ml-2 text-gray-600">{ratingSummary.averageRating.toFixed(1)}</span>
                </div>
                <span className="text-gray-400">|</span>
                <span className="text-gray-600">{ratingSummary.totalReviews} reviews</span>
                <span className="text-gray-400">|</span>
                <span className="text-gray-600">{product.views} views</span>
              </div>
              {/* Vendor */}
              {product.vendor && (
                <div className="flex items-center gap-3 mb-6 p-3 bg-gray-50 rounded-lg">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-blue-600 font-bold">{product.vendor.business_name?.[0] || 'V'}</span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{DisplaySanitizer.businessName(product.vendor.business_name || 'Unknown Vendor')}</p>
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <Star className="w-4 h-4 text-yellow-400 fill-current" />
                      <span>{product.vendor.rating?.toFixed(1) || '0.0'}</span>
                      <span>•</span>
                      <span>{product.vendor.total_sales || 0} sales</span>
                    </div>
                  </div>
                </div>
              )}
              {/* Variants */}
              {variants.length > 0 && (
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-3">Select Variant</label>
                  <div className="grid grid-cols-1 gap-2">
                    {variants.map((variant) => (
                      <button
                        key={variant.id}
                        onClick={() => setSelectedVariant(variant)}
                        className={`p-3 border rounded-lg text-left transition ${
                          selectedVariant?.id === variant.id
                            ? 'border-blue-600 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-medium">{DisplaySanitizer.variantName(variant.name)}</p>
                            {variant.attributes && Object.keys(variant.attributes).length > 0 && (
                              <div className="flex gap-2 mt-1">
                                {Object.entries(variant.attributes).map(([key, value]) => (
                                  <span key={key} className="text-xs bg-gray-100 px-2 py-1 rounded">
                                    {key}: {value}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                          <div className="text-right">
                            {variant.price && (
                              <p className="font-semibold">{formatPrice(variant.price)}</p>
                            )}
                            <p className="text-sm text-gray-500">Stock: {variant.stock_quantity}</p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {/* Price */}
              <div className="mb-6">
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-bold text-gray-900">
                    {formatPrice(product.price)}
                  </span>
                  {product.compare_price && (
                    <span className="text-xl text-gray-400 line-through">
                      {formatPrice(product.compare_price)}
                    </span>
                  )}
                </div>
                {discount > 0 && (
                  <p className="text-green-600 text-sm mt-1">
                    You save {formatPrice(product.compare_price! - product.price)}
                  </p>
                )}
              </div>
              {/* Stock status */}
              <div className="mb-6">
                {product.stock_quantity > 0 ? (
                  <div className="flex items-center gap-2 text-green-600">
                    <Check className="w-5 h-5" />
                    <span className="font-medium">In Stock</span>
                    {product.stock_quantity <= 5 && (
                      <span className="text-orange-600">- Only {product.stock_quantity} left!</span>
                    )}
                  </div>
                ) : (
                  <span className="text-red-600 font-medium">Out of Stock</span>
                )}
              </div>
              {/* Quantity selector */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Quantity</label>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-10 h-10 border rounded-lg flex items-center justify-center hover:bg-gray-50 transition"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-12 text-center font-medium text-lg">{quantity}</span>
                  <button 
                    onClick={() => setQuantity(Math.min(product.stock_quantity, quantity + 1))}
                    className="w-10 h-10 border rounded-lg flex items-center justify-center hover:bg-gray-50 transition"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {/* Action buttons */}
              <div className="flex gap-4 mb-8">
                <button 
                  onClick={handleAddToCart}
                  disabled={product.stock_quantity === 0}
                  className={`flex-1 py-4 rounded-xl font-semibold flex items-center justify-center gap-2 transition ${
                    addedToCart 
                      ? 'bg-green-500 text-white' 
                      : product.stock_quantity === 0
                        ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  <ShoppingCart className="w-5 h-5" />
                  {addedToCart ? 'Added to Cart!' : 'Add to Cart'}
                </button>
                <button 
                  onClick={handleBuyNow}
                  disabled={product.stock_quantity === 0}
                  className="shop-now-btn flex-1 py-4 rounded-xl font-semibold transition disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  Buy Now
                </button>
                <button 
                  className="w-14 h-14 border rounded-xl flex items-center justify-center hover:bg-gray-50 transition"
                >
                  <Share2 className="w-5 h-5 text-gray-600" />
                </button>
              </div>
              {/* Features */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-xl">
                <div className="flex items-center gap-3">
                  <Truck className="feature-icon w-5 h-5" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Fast Delivery</p>
                    <p className="text-xs text-gray-500">1-2 days in Nyanza</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Shield className="feature-icon w-5 h-5" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Secure Payment</p>
                    <p className="text-xs text-gray-500">MoMo & Airtel</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="feature-icon w-5 h-5" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">24/7 Support</p>
                    <p className="text-xs text-gray-500">WhatsApp available</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <MapPin className="feature-icon w-5 h-5" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Pickup Option</p>
                    <p className="text-xs text-gray-500">Save on delivery</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* Vendor Payment Information */}
          <VendorPaymentInfo vendorId={product.vendor_id} productId={product.id} />
          {/* Description */}
          <div className="border-t p-6 lg:p-8">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Product Description</h2>
            <p className="text-gray-600 leading-relaxed">
              {DisplaySanitizer.description(product.description || 'No description available for this product.')}
            </p>
          </div>
          {/* Reviews Section */}
          <div className="border-t p-6 lg:p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">Customer Reviews</h2>
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-yellow-400 fill-current" />
                <span className="font-semibold">{ratingSummary.averageRating.toFixed(1)}</span>
                <span className="text-gray-500">({ratingSummary.totalReviews} reviews)</span>
              </div>
            </div>
            {loadingReviews ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                <p className="text-gray-500">Loading reviews...</p>
              </div>
            ) : reviews.length > 0 ? (
              <div className="space-y-6">
                {/* Rating Summary */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h3 className="font-semibold mb-3">Rating Breakdown</h3>
                      <div className="space-y-2">
                        {[5, 4, 3, 2, 1].map((rating) => {
                          const count = ratingSummary.ratingDistribution[rating as keyof typeof ratingSummary.ratingDistribution];
                          const percentage = ratingSummary.totalReviews > 0 ? (count / ratingSummary.totalReviews) * 100 : 0;
                          return (
                            <div key={rating} className="flex items-center gap-2 text-sm">
                              <span className="w-3">{rating}</span>
                              <Star className="w-4 h-4 text-yellow-400 fill-current" />
                              <div className="flex-1 bg-gray-200 rounded-full h-2">
                                <div 
                                  className="bg-yellow-400 h-2 rounded-full" 
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                              <span className="w-8 text-gray-600">{count}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-4xl font-bold text-gray-900 mb-1">
                        {ratingSummary.averageRating.toFixed(1)}
                      </div>
                      <div className="flex justify-center mb-2">
                        {[...Array(5)].map((_, i) => (
                          <Star 
                            key={i} 
                            className={`w-5 h-5 ${i < Math.floor(ratingSummary.averageRating) ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} 
                          />
                        ))}
                      </div>
                      <p className="text-gray-500">Based on {ratingSummary.totalReviews} reviews</p>
                    </div>
                  </div>
                </div>
                {/* Individual Reviews */}
                <div className="space-y-4">
                  {reviews.slice(0, 5).map((review) => (
                    <div key={review.id} className="border rounded-lg p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                            {review.user?.avatar_url ? (
                              <img 
                                src={review.user.avatar_url} 
                                alt={review.user.full_name} 
                                className="w-full h-full rounded-full object-cover"
                              />
                            ) : (
                              <User className="w-5 h-5 text-blue-600" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{DisplaySanitizer.userName(review.users?.full_name || review.full_name || 'Anonymous')}</p>
                            <div className="flex items-center gap-2">
                              <div className="flex">
                                {[...Array(5)].map((_, i) => (
                                  <Star 
                                    key={i} 
                                    className={`w-4 h-4 ${i < review.rating ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} 
                                  />
                                ))}
                              </div>
                              {review.is_verified_purchase && (
                                <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">Verified Purchase</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <span className="text-sm text-gray-500">
                          {new Date(review.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      {review.title && (
                        <h4 className="font-semibold text-gray-900 mb-2">{DisplaySanitizer.reviewTitle(review.title)}</h4>
                      )}
                      {review.comment && (
                        <p className="text-gray-600 leading-relaxed">{DisplaySanitizer.reviewComment(review.comment)}</p>
                      )}
                    </div>
                  ))}
                  {reviews.length > 5 && (
                    <div className="text-center">
                      <button className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">
                        View All {reviews.length} Reviews
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No reviews yet</h3>
                <p className="text-gray-500">Be the first to review this product!</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
    </ErrorBoundary>
  );
}
