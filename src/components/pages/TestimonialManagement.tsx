import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Star, Eye, EyeOff, Trash2, CheckCircle, XCircle, Filter, Search } from 'lucide-react';

interface Testimonial {
  id: string;
  rating: number;
  title?: string;
  comment: string;
  is_approved: boolean;
  is_featured: boolean;
  is_verified_purchase: boolean;
  created_at: string;
  updated_at: string;
  user_id: string;
  product_id: string;
  order_id?: string;
  user?: {
    full_name: string;
    email: string;
    avatar_url?: string;
  };
  product?: {
    name: string;
  };
}

export default function TestimonialManagement() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'featured'>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    featured: 0,
    verified: 0
  });

  const loadTestimonials = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('reviews')
        .select(`
          *,
          user:users (
            full_name,
            email,
            avatar_url
          ),
          product:products (
            name
          )
        `)
        .order('created_at', { ascending: false });

      // Apply filters
      if (filter === 'pending') {
        query = query.eq('is_approved', false);
      } else if (filter === 'approved') {
        query = query.eq('is_approved', true);
      } else if (filter === 'featured') {
        query = query.eq('is_featured', true);
      }

      // Apply search
      if (searchQuery) {
        query = query.or(`comment.ilike.%${searchQuery}%,title.ilike.%${searchQuery}%`);
      }

      const { data, error } = await query;

      if (error) throw error;

      setTestimonials(data || []);
      
      // Calculate stats
      const allData = await supabase.from('reviews').select('is_approved, is_featured, is_verified_purchase');
      if (allData.data) {
        setStats({
          total: allData.data.length,
          pending: allData.data.filter(r => !r.is_approved).length,
          approved: allData.data.filter(r => r.is_approved).length,
          featured: allData.data.filter(r => r.is_featured).length,
          verified: allData.data.filter(r => r.is_verified_purchase).length
        });
      }
    } catch (error) {
      console.error('Error loading testimonials:', error);
      setTestimonials([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTestimonials();
  }, [filter, searchQuery]);

  const handleApprove = async (id: string) => {
    try {
      const { error } = await supabase
        .from('reviews')
        .update({ 
          is_approved: true, 
          updated_at: new Date().toISOString() 
        })
        .eq('id', id);

      if (error) throw error;
      loadTestimonials();
    } catch (error) {
      console.error('Error approving testimonial:', error);
    }
  };

  const handleReject = async (id: string) => {
    try {
      const { error } = await supabase
        .from('reviews')
        .update({ 
          is_approved: false, 
          updated_at: new Date().toISOString() 
        })
        .eq('id', id);

      if (error) throw error;
      loadTestimonials();
    } catch (error) {
      console.error('Error rejecting testimonial:', error);
    }
  };

  const handleToggleFeatured = async (id: string, currentFeatured: boolean) => {
    try {
      const { error } = await supabase
        .from('reviews')
        .update({ 
          is_featured: !currentFeatured,
          updated_at: new Date().toISOString() 
        })
        .eq('id', id);

      if (error) throw error;
      loadTestimonials();
    } catch (error) {
      console.error('Error toggling featured status:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this testimonial? This action cannot be undone.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('reviews')
        .delete()
        .eq('id', id);

      if (error) throw error;
      loadTestimonials();
    } catch (error) {
      console.error('Error deleting testimonial:', error);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Testimonial Management</h2>
          <p className="text-gray-600">Manage customer reviews and testimonials</p>
        </div>
        <Button onClick={loadTestimonials} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
            <div className="text-sm text-gray-600">Total Reviews</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-orange-600">{stats.pending}</div>
            <div className="text-sm text-gray-600">Pending</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">{stats.approved}</div>
            <div className="text-sm text-gray-600">Approved</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-purple-600">{stats.featured}</div>
            <div className="text-sm text-gray-600">Featured</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-indigo-600">{stats.verified}</div>
            <div className="text-sm text-gray-600">Verified</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex gap-2">
          {(['all', 'pending', 'approved', 'featured'] as const).map((f) => (
            <Button
              key={f}
              variant={filter === f ? 'default' : 'outline'}
              onClick={() => setFilter(f)}
              className="capitalize"
              size="sm"
            >
              {f}
            </Button>
          ))}
        </div>
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search testimonials..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 pr-4 py-2 border rounded-lg w-full focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Testimonials List */}
      {loading ? (
        <div className="flex justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <div className="grid gap-4">
          {testimonials.map((testimonial) => (
            <Card key={testimonial.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex items-start gap-4">
                    {/* Avatar */}
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                      {testimonial.user?.avatar_url ? (
                        <img 
                          src={testimonial.user.avatar_url} 
                          alt={testimonial.user.full_name} 
                          className="w-full h-full rounded-full object-cover" 
                        />
                      ) : (
                        <span className="text-blue-600 font-semibold">
                          {getInitials(testimonial.user?.full_name || 'U')}
                        </span>
                      )}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-gray-900">
                          {testimonial.user?.full_name || 'Anonymous'}
                        </h3>
                        {testimonial.is_verified_purchase && (
                          <Badge variant="outline" className="text-green-600 border-green-600">
                            ✓ Verified Purchase
                          </Badge>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-2 mb-2">
                        <div className="flex">
                          {[...Array(5)].map((_, i) => (
                            <Star 
                              key={i} 
                              className={`w-4 h-4 ${
                                i < testimonial.rating 
                                  ? 'text-yellow-400 fill-current' 
                                  : 'text-gray-300'
                              }`} 
                            />
                          ))}
                        </div>
                        <span className="text-sm text-gray-500">
                          {new Date(testimonial.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      
                      <div className="flex gap-2 mb-2">
                        <Badge variant={testimonial.is_approved ? 'default' : 'secondary'}>
                          {testimonial.is_approved ? 'Approved' : 'Pending'}
                        </Badge>
                        {testimonial.is_featured && (
                          <Badge variant="outline" className="text-purple-600 border-purple-600">
                            Featured
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    {!testimonial.is_approved ? (
                      <Button 
                        size="sm" 
                        onClick={() => handleApprove(testimonial.id)}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle className="w-4 h-4 mr-1" />
                        Approve
                      </Button>
                    ) : (
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => handleReject(testimonial.id)}
                      >
                        <XCircle className="w-4 h-4 mr-1" />
                        Reject
                      </Button>
                    )}
                    
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleToggleFeatured(testimonial.id, testimonial.is_featured)}
                    >
                      {testimonial.is_featured ? (
                        <><EyeOff className="w-4 h-4 mr-1" /> Unfeature</>
                      ) : (
                        <><Eye className="w-4 h-4 mr-1" /> Feature</>
                      )}
                    </Button>
                    
                    <Button 
                      size="sm" 
                      variant="destructive"
                      onClick={() => handleDelete(testimonial.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent>
                {testimonial.title && (
                  <h4 className="font-medium text-gray-900 mb-2">{testimonial.title}</h4>
                )}
                <p className="text-gray-600 mb-4">{testimonial.comment}</p>
                
                <div className="text-sm text-gray-500 space-y-1">
                  <div><strong>Product:</strong> {testimonial.product?.name || 'Unknown Product'}</div>
                  <div><strong>Customer Email:</strong> {testimonial.user?.email || 'No email'}</div>
                  {testimonial.order_id && (
                    <div><strong>Order ID:</strong> {testimonial.order_id}</div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
          
          {testimonials.length === 0 && (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Star className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No testimonials found</h3>
              <p className="text-gray-500">
                {filter === 'all' 
                  ? 'No testimonials have been submitted yet.' 
                  : `No ${filter} testimonials found.`}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}