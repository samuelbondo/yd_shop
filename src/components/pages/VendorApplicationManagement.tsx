import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { notificationService } from '../../lib/notifications';
import { sanitize } from '../../lib/sanitize';
import { CheckCircle, XCircle, Eye, Clock, Store } from 'lucide-react';

interface VendorApplication {
  id: string;
  user_id: string;
  full_name: string;
  business_name: string;
  business_description: string;
  business_type: string;
  phone: string;
  email: string;
  address: string;
  id_card_url: string;
  business_license_url: string;
  momo_number: string;
  momo_name: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  location: {
    district: string;
    sector: string;
  };
}

interface VendorApplicationManagementProps {
  onNavigate: (page: string) => void;
}

export default function VendorApplicationManagement({ onNavigate }: VendorApplicationManagementProps) {
  const { user } = useAuth();
  const [applications, setApplications] = useState<VendorApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedApplication, setSelectedApplication] = useState<VendorApplication | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchApplications();
    }
  }, [user]);

  const fetchApplications = async () => {
    const { data } = await supabase
      .from('vendor_applications')
      .select(`
        *,
        location:locations (
          district,
          sector
        )
      `)
      .order('created_at', { ascending: false });
    
    setApplications(data || []);
    setLoading(false);
  };

  const reviewApplication = async (applicationId: string, status: 'approved' | 'rejected' | 'pending') => {
    if (!applicationId?.trim()) {
      alert('Invalid application ID');
      return;
    }
    
    try {
      const application = applications.find(app => app.id === applicationId);
      if (!application) {
        alert('Application not found');
        return;
      }

      // Validate review notes for rejection
      if (status === 'rejected' && !reviewNotes?.trim()) {
        alert('Please provide a rejection reason');
        return;
      }

      // Update application status in database
      const { error: updateError } = await supabase
        .from('vendor_applications')
        .update({
          status,
          reviewed_by: status === 'pending' ? null : user?.id,
          reviewed_at: status === 'pending' ? null : new Date().toISOString(),
          rejection_reason: status === 'rejected' ? reviewNotes.trim() : null,
          notes: reviewNotes?.trim() || null
        })
        .eq('id', applicationId);
        
      if (updateError) {
        console.error('Error updating application:', sanitize.log(updateError?.message || 'Unknown error'));
        alert('Error updating application status');
        return;
      }

      // Handle approval process
      if (status === 'approved') {
        // Validate email
        if (!application.email?.trim()) {
          alert('Application missing email address');
          return;
        }
        
        // Check if valid token already exists
        const { data: existingToken } = await supabase
          .from('account_creation_tokens')
          .select('token')
          .eq('application_id', applicationId)
          .eq('used', false)
          .gt('expires_at', new Date().toISOString())
          .single();

        let token;
        if (existingToken) {
          // Use existing valid token
          token = existingToken.token;
        } else {
          // Create new token with better randomness
          token = crypto.getRandomValues(new Uint32Array(4)).join('');
          const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
          
          const { error: tokenError } = await supabase.from('account_creation_tokens').insert({
            email: application.email.trim().toLowerCase(),
            token,
            expires_at: expiresAt.toISOString(),
            application_id: applicationId,
            application_type: 'vendor'
          });
          
          if (tokenError) {
            console.error('Error creating token:', tokenError);
            alert('Error creating account token');
            return;
          }
        }
        
        // Show account creation link
        const baseUrl = process.env.NODE_ENV === 'production' 
          ? window.location.origin 
          : window.location.origin;
        const creationLink = `${baseUrl}/create-account?token=${token}`;
        alert(`Application approved! Send this account creation link to the vendor:\n\n${creationLink}`);
        
        // Send notification if user_id exists
        if (application.user_id) {
          try {
            await notificationService.notifyVendorApplication(applicationId, 'approved', application.user_id);
          } catch (notifError) {
            console.error('Error sending notification:', notifError);
            // Don't fail the whole process for notification errors
          }
        }
      } else if (status === 'rejected') {
        // Send rejection notification if user_id exists
        if (application.user_id) {
          try {
            await notificationService.notifyVendorApplication(applicationId, 'rejected', application.user_id);
          } catch (notifError) {
            console.error('Error sending notification:', notifError);
            // Don't fail the whole process for notification errors
          }
        }
      }

      await fetchApplications();
      setSelectedApplication(null);
      setReviewNotes('');
    } catch (error) {
      console.error('Error reviewing application:', sanitize.log(error?.message || 'Unknown error'));
      alert('Error updating application status. Please try again.');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'text-yellow-600 bg-yellow-50';
      case 'approved': return 'text-green-600 bg-green-50';
      case 'rejected': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="w-4 h-4" />;
      case 'approved': return <CheckCircle className="w-4 h-4" />;
      case 'rejected': return <XCircle className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  if (user?.role !== 'admin') {
    return <div className="p-6">Access denied. Admin only.</div>;
  }

  if (loading) {
    return <div className="p-6">Loading applications...</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Vendor Applications</h1>

      <div className="grid gap-4">
        {applications.map(application => (
          <div key={application.id} className="border rounded-lg p-4">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-semibold text-lg">{application.business_name}</h3>
                <p className="text-gray-600">Applicant: {application.full_name}</p>
                <p className="text-gray-600">Email: {application.email}</p>
                <p className="text-gray-600">Phone: {application.phone}</p>
                <p className="text-gray-600">Type: {application.business_type}</p>
                <p className="text-gray-600">Location: {application.location?.district}, {application.location?.sector}</p>
              </div>
              
              <div className="text-right">
                <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(application.status)}`}>
                  {getStatusIcon(application.status)}
                  {application.status.toUpperCase()}
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  {new Date(application.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setSelectedApplication(application)}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center gap-2"
              >
                <Eye className="w-4 h-4" />
                View Details
              </button>
              
              {application.status === 'pending' && (
                <>
                  <button
                    onClick={() => reviewApplication(application.id, 'approved')}
                    className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 flex items-center gap-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Approve
                  </button>
                  
                  <button
                    onClick={() => {
                      setSelectedApplication(application);
                      setReviewNotes('');
                    }}
                    className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 flex items-center gap-2"
                  >
                    <XCircle className="w-4 h-4" />
                    Reject
                  </button>
                </>
              )}
              
              {application.status !== 'pending' && (
                <button
                  onClick={() => reviewApplication(application.id, 'pending')}
                  className="px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700 flex items-center gap-2"
                >
                  Reset to Pending
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {selectedApplication && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Vendor Application Review</h2>
              <button onClick={() => setSelectedApplication(null)} className="text-gray-500 hover:text-gray-700">
                ×
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="font-semibold">Applicant Information</h3>
                <p>Full Name: {selectedApplication.full_name}</p>
                <p>Email: {selectedApplication.email}</p>
                <p>Phone: {selectedApplication.phone}</p>
              </div>

              <div>
                <h3 className="font-semibold">Business Information</h3>
                <p>Name: {selectedApplication.business_name}</p>
                <p>Type: {selectedApplication.business_type}</p>
                <p>Description: {selectedApplication.business_description}</p>
                <p>Address: {selectedApplication.address}</p>
              </div>

              <div>
                <h3 className="font-semibold">Payment Information</h3>
                <p>MoMo Number: {selectedApplication.momo_number}</p>
                <p>MoMo Name: {selectedApplication.momo_name}</p>
              </div>

              {selectedApplication.id_card_url && (
                <div>
                  <h3 className="font-semibold mb-2">ID Document</h3>
                  <img 
                    src={selectedApplication.id_card_url} 
                    alt="ID Document" 
                    className="max-w-sm h-auto border rounded cursor-pointer hover:opacity-80"
                    onClick={() => window.open(selectedApplication.id_card_url, '_blank')}
                  />
                  <p className="text-xs text-gray-500 mt-1">Click to view full size</p>
                </div>
              )}

              {selectedApplication.business_license_url && (
                <div>
                  <h3 className="font-semibold mb-2">Business License</h3>
                  <img 
                    src={selectedApplication.business_license_url} 
                    alt="Business License" 
                    className="max-w-sm h-auto border rounded cursor-pointer hover:opacity-80"
                    onClick={() => window.open(selectedApplication.business_license_url, '_blank')}
                  />
                  <p className="text-xs text-gray-500 mt-1">Click to view full size</p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium mb-1">Review Notes</label>
                <textarea
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 h-24"
                  placeholder="Add notes about this review..."
                />
              </div>

              {selectedApplication.status === 'pending' && (
                <div className="flex gap-2 pt-4">
                  <button
                    onClick={() => reviewApplication(selectedApplication.id, 'approved')}
                    className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                  >
                    Approve Application
                  </button>
                  
                  <button
                    onClick={() => reviewApplication(selectedApplication.id, 'rejected')}
                    className="px-6 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                  >
                    Reject Application
                  </button>
                </div>
              )}
              
              {selectedApplication.status !== 'pending' && (
                <div className="flex gap-2 pt-4">
                  <button
                    onClick={() => reviewApplication(selectedApplication.id, 'pending')}
                    className="px-6 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700"
                  >
                    Reset to Pending
                  </button>
                  
                  {selectedApplication.status === 'rejected' && (
                    <button
                      onClick={() => reviewApplication(selectedApplication.id, 'approved')}
                      className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                    >
                      Approve Now
                    </button>
                  )}
                  
                  {selectedApplication.status === 'approved' && (
                    <button
                      onClick={() => reviewApplication(selectedApplication.id, 'rejected')}
                      className="px-6 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                    >
                      Reject Now
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {applications.length === 0 && (
        <div className="text-center py-12">
          <Store className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No vendor applications found</p>
        </div>
      )}
    </div>
  );
}