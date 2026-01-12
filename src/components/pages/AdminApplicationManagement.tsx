import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Check, X, Eye, Store, Truck, Calendar, Mail, Phone, MapPin, AlertCircle } from 'lucide-react';

interface Application {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  business_name?: string;
  business_description?: string;
  business_type?: string;
  vehicle_type?: string;
  vehicle_plate?: string;
  location?: { district: string; sector: string };
  admin_notes?: string;
}

interface ApplicationManagementProps {
  onNavigate: (page: string) => void;
}

export default function ApplicationManagement({ onNavigate }: ApplicationManagementProps) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'vendor' | 'rider'>('vendor');
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.role !== 'admin') {
      onNavigate('home');
      return;
    }
    fetchApplications();
  }, [user, activeTab]);

  const fetchApplications = async () => {
    setLoading(true);
    setError('');

    try {
      const tableName = activeTab === 'vendor' ? 'vendor_applications' : 'rider_applications';
      
      let query = supabase
        .from(tableName)
        .select(`
          *,
          location:locations(district, sector)
        `)
        .order('created_at', { ascending: false });

      const { data, error } = await query;

      if (error) throw error;

      setApplications(data || []);
    } catch (err: any) {
      setError('Failed to load applications: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (applicationId: string) => {
    setProcessing(applicationId);
    setError('');

    try {
      const functionName = activeTab === 'vendor' ? 'approve_vendor_application' : 'approve_rider_application';
      
      const { data, error } = await supabase.rpc(functionName, {
        application_id: applicationId,
        admin_notes: adminNotes.trim() || null
      });

      if (error) throw error;

      if (data?.success) {
        await fetchApplications();
        setSelectedApp(null);
        setAdminNotes('');
        alert(`${activeTab} application approved successfully! Account creation email will be sent to ${data.email}`);
      } else {
        throw new Error(data?.error || 'Approval failed');
      }
    } catch (err: any) {
      setError('Failed to approve application: ' + err.message);
    } finally {
      setProcessing(null);
    }
  };

  const handleReject = async (applicationId: string) => {
    if (!adminNotes.trim()) {
      setError('Please provide a reason for rejection');
      return;
    }

    setProcessing(applicationId);
    setError('');

    try {
      const { data, error } = await supabase.rpc('reject_application', {
        application_id: applicationId,
        application_type: activeTab,
        admin_notes: adminNotes.trim()
      });

      if (error) throw error;

      if (data?.success) {
        await fetchApplications();
        setSelectedApp(null);
        setAdminNotes('');
        alert(`${activeTab} application rejected. Notification sent to ${data.email}`);
      } else {
        throw new Error(data?.error || 'Rejection failed');
      }
    } catch (err: any) {
      setError('Failed to reject application: ' + err.message);
    } finally {
      setProcessing(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      approved: 'bg-green-100 text-green-800 border-green-200',
      rejected: 'bg-red-100 text-red-800 border-red-200'
    };

    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full border ${styles[status as keyof typeof styles]}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (user?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h1>
          <p className="text-gray-600">You don't have permission to access this page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Application Management</h1>
          <p className="text-gray-600 mt-2">Review and manage vendor and rider applications</p>
        </div>

        {/* Tabs */}
        <div className="mb-6">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('vendor')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'vendor'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Store className="w-4 h-4 inline mr-2" />
                Vendor Applications
              </button>
              <button
                onClick={() => setActiveTab('rider')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'rider'
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Truck className="w-4 h-4 inline mr-2" />
                Rider Applications
              </button>
            </nav>
          </div>
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <p className="text-red-800 font-medium">Error</p>
            </div>
            <p className="text-red-700 mt-1">{error}</p>
          </div>
        )}

        {/* Applications List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading applications...</p>
          </div>
        ) : applications.length === 0 ? (
          <div className="text-center py-12">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
              activeTab === 'vendor' ? 'bg-blue-100' : 'bg-green-100'
            }`}>
              {activeTab === 'vendor' ? (
                <Store className={`w-8 h-8 ${activeTab === 'vendor' ? 'text-blue-600' : 'text-green-600'}`} />
              ) : (
                <Truck className={`w-8 h-8 ${activeTab === 'vendor' ? 'text-blue-600' : 'text-green-600'}`} />
              )}
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No {activeTab} applications</h3>
            <p className="text-gray-600">No {activeTab} applications have been submitted yet.</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Applicant
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {activeTab === 'vendor' ? 'Business' : 'Vehicle'}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Location
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Applied
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {applications.map((app) => (
                    <tr key={app.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">{app.full_name}</div>
                          <div className="text-sm text-gray-500 flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            {app.email}
                          </div>
                          <div className="text-sm text-gray-500 flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {app.phone}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {activeTab === 'vendor' ? (
                          <div>
                            <div className="text-sm font-medium text-gray-900">{app.business_name}</div>
                            <div className="text-sm text-gray-500">{app.business_type}</div>
                          </div>
                        ) : (
                          <div>
                            <div className="text-sm font-medium text-gray-900">{app.vehicle_type}</div>
                            {app.vehicle_plate && (
                              <div className="text-sm text-gray-500">{app.vehicle_plate}</div>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {app.location ? `${app.location.district}, ${app.location.sector}` : 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(app.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatDate(app.created_at)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setSelectedApp(app)}
                            className="text-blue-600 hover:text-blue-900 flex items-center gap-1"
                          >
                            <Eye className="w-4 h-4" />
                            View
                          </button>
                          {app.status === 'pending' && (
                            <>
                              <button
                                onClick={() => {
                                  setSelectedApp(app);
                                  setAdminNotes('');
                                }}
                                disabled={processing === app.id}
                                className="text-green-600 hover:text-green-900 flex items-center gap-1 disabled:opacity-50"
                              >
                                <Check className="w-4 h-4" />
                                Approve
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedApp(app);
                                  setAdminNotes('');
                                }}
                                disabled={processing === app.id}
                                className="text-red-600 hover:text-red-900 flex items-center gap-1 disabled:opacity-50"
                              >
                                <X className="w-4 h-4" />
                                Reject
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Application Detail Modal */}
        {selectedApp && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-gray-900">
                    {activeTab === 'vendor' ? 'Vendor' : 'Rider'} Application Details
                  </h2>
                  <button
                    onClick={() => {
                      setSelectedApp(null);
                      setAdminNotes('');
                      setError('');
                    }}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Full Name</label>
                      <p className="text-sm text-gray-900">{selectedApp.full_name}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Email</label>
                      <p className="text-sm text-gray-900">{selectedApp.email}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Phone</label>
                      <p className="text-sm text-gray-900">{selectedApp.phone}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Status</label>
                      {getStatusBadge(selectedApp.status)}
                    </div>
                  </div>

                  {activeTab === 'vendor' && (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700">Business Name</label>
                        <p className="text-sm text-gray-900">{selectedApp.business_name}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700">Business Type</label>
                        <p className="text-sm text-gray-900">{selectedApp.business_type}</p>
                      </div>
                      {selectedApp.business_description && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700">Business Description</label>
                          <p className="text-sm text-gray-900">{selectedApp.business_description}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === 'rider' && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700">Vehicle Type</label>
                        <p className="text-sm text-gray-900">{selectedApp.vehicle_type}</p>
                      </div>
                      {selectedApp.vehicle_plate && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700">Vehicle Plate</label>
                          <p className="text-sm text-gray-900">{selectedApp.vehicle_plate}</p>
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Applied On</label>
                    <p className="text-sm text-gray-900">{formatDate(selectedApp.created_at)}</p>
                  </div>

                  {selectedApp.admin_notes && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Admin Notes</label>
                      <p className="text-sm text-gray-900">{selectedApp.admin_notes}</p>
                    </div>
                  )}

                  {selectedApp.status === 'pending' && (
                    <div className="border-t pt-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Admin Notes {selectedApp.status === 'pending' ? '(Optional for approval, required for rejection)' : ''}
                      </label>
                      <textarea
                        value={adminNotes}
                        onChange={(e) => setAdminNotes(e.target.value)}
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Add notes about this application..."
                      />
                    </div>
                  )}
                </div>

                {selectedApp.status === 'pending' && (
                  <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
                    <button
                      onClick={() => handleReject(selectedApp.id)}
                      disabled={processing === selectedApp.id}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      <X className="w-4 h-4" />
                      {processing === selectedApp.id ? 'Rejecting...' : 'Reject'}
                    </button>
                    <button
                      onClick={() => handleApprove(selectedApp.id)}
                      disabled={processing === selectedApp.id}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      <Check className="w-4 h-4" />
                      {processing === selectedApp.id ? 'Approving...' : 'Approve & Send Account Link'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}