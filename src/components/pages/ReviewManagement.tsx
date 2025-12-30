import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { ReviewService } from '../../lib/reviewService';
import { Star, Eye, EyeOff, Trash2, Filter, RefreshCw, MessageSquare, User, Package } from 'lucide-react';

interface ReviewManagementProps {
  onNavigate: (page: string) => void;
}

export default function ReviewManagement({ onNavigate }: ReviewManagementProps) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchReviews();
  }, [filter]);

  const fetchReviews = async () => {
    setLoading(true);
    try {
      // Try service first, fallback to direct query
      let result;
      try {
        const filters: any = {};
        if (filter === 'approved') filters.is_approved = true;
        if (filter === 'pending') filters.is_approved = false;
        
        result = await ReviewService.getAllReviews(filters);
      } catch (error) {
        console.log('Service failed, using direct query');
        // Fallback to direct query
        const { data, error: directError } = await supabase
          .from('reviews')
          .select(`
            *,
            users(full_name, email),
            products(name),
            vendor_profiles(business_name)
          `)
          .order('created_at', { ascending: false });
        
        if (directError) throw directError;
        
        let filteredData = data || [];
        if (filter === 'approved') filteredData = filteredData.filter(r => r.is_approved);
        if (filter === 'pending') filteredData = filteredData.filter(r => !r.is_approved);
        
        result = { data: filteredData, error: null };
      }
      
      if (!result.error) {
        setReviews(result.data || []);
      } else {
        setReviews([]);
      }
    } catch (error) {
      console.error('Error fetching reviews:', error);
      setReviews([]);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (reviewId: string, isApproved: boolean) => {
    try {
      // Try RPC function first, fallback to direct update
      let success = false;
      try {
        const { error } = await supabase.rpc('admin_review_action', {
          review_id: reviewId,
          action: isApproved ? 'approve' : 'reject',
          admin_id: user?.id,
          reason: isApproved ? null : 'Review did not meet community guidelines'
        });
        
        if (!error) success = true;
      } catch (rpcError) {
        console.log('RPC failed, using direct update');
      }
      
      // Fallback to direct update
      if (!success) {
        const { error } = await supabase
          .from('reviews')
          .update({ is_approved: isApproved })
          .eq('id', reviewId);
        
        if (error) throw error;
      }
      
      setReviews(prev => prev.map(review => 
        review.id === reviewId ? { ...review, is_approved: isApproved } : review
      ));
    } catch (error) {
      console.error('Error updating review status:', error);
      alert('Failed to update review status');
    }
  };

  const handleDelete = async (reviewId: string) => {
    if (!confirm('Are you sure you want to delete this review? This action cannot be undone.')) {
      return;
    }

    try {
      const { error } = await ReviewService.deleteReview(reviewId);
      if (!error) {
        setReviews(prev => prev.filter(review => review.id !== reviewId));
      } else {
        alert('Failed to delete review');
      }
    } catch (error) {
      alert('Failed to delete review');
    }
  };

  const refreshData = async () => {
    setRefreshing(true);
    await fetchReviews();
    setRefreshing(false);
  };

  const getStatusColor = (isApproved: boolean) => {
    return isApproved ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800';
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading reviews...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Review Management</h1>
          <p className="text-gray-500">{reviews.length} reviews found</p>
        </div>
        <button
          onClick={refreshData}
          disabled={refreshing}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border p-4 mb-6">
        <div className="flex items-center gap-4">
          <Filter className="w-5 h-5 text-gray-400" />
          <div className="flex gap-2">
            {[
              { key: 'all', label: 'All Reviews' },
              { key: 'pending', label: 'Pending' },
              { key: 'approved', label: 'Approved' },
              { key: 'hidden', label: 'Hidden' }
            ].map((option) => (
              <button
                key={option.key}
                onClick={() => setFilter(option.key)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                  filter === option.key
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Reviews List */}
      {reviews.length > 0 ? (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div key={review.id} className="bg-white rounded-lg border p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <User className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{review.users?.full_name}</p>
                    <p className="text-sm text-gray-500">{review.users?.email}</p>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(review.is_approved)}`}>
                  {review.is_approved ? 'Approved' : 'Pending'}
                </span>
              </div>

              <div className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <Package className="w-4 h-4 text-gray-400" />
                  <span className="font-medium text-gray-900">{review.products?.name}</span>
                  <span className="text-gray-400">•</span>
                  <span className="text-gray-600">{review.vendor_profiles?.business_name}</span>
                </div>
                
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex">
                    {[...Array(5)].map((_, i) => (
                      <Star 
                        key={i} 
                        className={`w-4 h-4 ${i < review.rating ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} 
                      />
                    ))}
                  </div>
                  <span className="text-sm text-gray-600">
                    {new Date(review.created_at).toLocaleDateString()}
                  </span>
                  {review.is_verified_purchase && (
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">
                      Verified Purchase
                    </span>
                  )}
                </div>

                {review.title && (
                  <h4 className="font-semibold text-gray-900 mb-2">{review.title}</h4>
                )}
                
                {review.comment && (
                  <p className="text-gray-600 leading-relaxed">{review.comment}</p>
                )}
              </div>

              <div className="flex items-center gap-2 pt-4 border-t">
                {!review.is_approved ? (
                  <button
                    onClick={() => handleStatusUpdate(review.id, true)}
                    className="px-3 py-1.5 bg-green-600 text-white rounded text-sm hover:bg-green-700 flex items-center gap-1"
                  >
                    <Eye className="w-3 h-3" />
                    Approve
                  </button>
                ) : (
                  <button
                    onClick={() => handleStatusUpdate(review.id, false)}
                    className="px-3 py-1.5 bg-orange-600 text-white rounded text-sm hover:bg-orange-700 flex items-center gap-1"
                  >
                    <EyeOff className="w-3 h-3" />
                    Unapprove
                  </button>
                )}
                
                <button
                  onClick={() => handleDelete(review.id)}
                  className="px-3 py-1.5 bg-red-600 text-white rounded text-sm hover:bg-red-700 flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No reviews found</h3>
          <p className="text-gray-500">
            {filter === 'all' ? 'No reviews have been submitted yet.' : `No ${filter} reviews found.`}
          </p>
        </div>
      )}
    </div>
  );
}