import React, { useState, useEffect } from 'react';
import { UserService } from '../../lib/userService';
import { User } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { Lock, Mail, RefreshCw } from 'lucide-react';

interface UserManagementProps {
  onNavigate: (page: string) => void;
}

export default function UserManagement({ onNavigate }: UserManagementProps) {
  const { user: currentUser, isLoading: authLoading } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [changingRole, setChangingRole] = useState<string | null>(null);
  const [resettingPassword, setResettingPassword] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);

  // Show loading while auth is loading
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      console.log('Loading users...');
      const { data, error } = await UserService.getAllUsers();
      console.log('Users response:', { data, error, count: data?.length });
      
      if (error) {
        console.error('Error from UserService:', error);
        alert(`Failed to load users: ${error.message || 'Unknown error'}`);
        setUsers([]);
      } else if (data) {
        console.log('Setting users:', data.length);
        setUsers(data);
      } else {
        console.log('No data returned');
        setUsers([]);
      }
    } catch (error) {
      console.error('Error loading users:', error);
      alert(`Failed to load users: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (userId: string, newRole: 'customer' | 'vendor' | 'rider' | 'admin') => {
    if (!userId || !newRole) {
      alert('Invalid user or role selection');
      return;
    }

    if (userId === currentUser?.id && newRole !== currentUser.role) {
      if (!confirm('You are changing your own role. This will affect your access. Continue?')) {
        return;
      }
    }

    setChangingRole(userId);
    try {
      const result = await UserService.changeUserRole(userId, newRole);
      if (result.success) {
        // Update local state
        setUsers(users.map(user =>
          user.id === userId ? { ...user, role: newRole, updated_at: new Date().toISOString() } : user
        ));

        // Show success message
        alert(`User role changed to ${newRole} successfully`);
      } else {
        alert(`Failed to change role: ${result.error}`);
      }
    } catch (error) {
      console.error('Error changing role:', error);
      alert('Failed to change user role. Please try again.');
    } finally {
      setChangingRole(null);
    }
  };

  const handlePasswordReset = async (userEmail: string) => {
    const user = users.find(u => u.email === userEmail);
    if (!user) return;

    setResettingPassword(user.id);
    setResetSuccess(null);
    setResetError(null);

    try {
      const result = await UserService.adminResetPassword(userEmail);
      if (result.success) {
        setResetSuccess(`Password reset email sent to ${userEmail}`);
        setTimeout(() => setResetSuccess(null), 5000);
      } else {
        setResetError(`Failed to send reset email: ${result.error}`);
        setTimeout(() => setResetError(null), 5000);
      }
    } catch (error) {
      console.error('Error sending password reset:', error);
      setResetError('Failed to send password reset email. Please try again.');
      setTimeout(() => setResetError(null), 5000);
    } finally {
      setResettingPassword(null);
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'admin': return 'bg-red-100 text-red-800';
      case 'vendor': return 'bg-blue-100 text-blue-800';
      case 'rider': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-3 sm:p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-6 sm:h-8 bg-gray-200 rounded w-48 sm:w-64 mb-6"></div>
            <div className="bg-white rounded-lg shadow">
              {[1,2,3,4,5].map(i => (
                <div key={i} className="p-4 sm:p-6 border-b">
                  <div className="flex items-center gap-3 sm:gap-4">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gray-200 rounded-full flex-shrink-0"></div>
                    <div className="flex-1 min-w-0">
                      <div className="h-3 sm:h-4 bg-gray-200 rounded w-32 sm:w-48 mb-2"></div>
                      <div className="h-2 sm:h-3 bg-gray-200 rounded w-24 sm:w-32"></div>
                    </div>
                    <div className="w-16 sm:w-24 h-6 sm:h-8 bg-gray-200 rounded flex-shrink-0"></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-3 sm:p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">User Management</h1>
          <button
            onClick={() => onNavigate('admin-dashboard')}
            className="px-4 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition text-sm sm:text-base"
          >
            ← Back to Dashboard
          </button>
        </div>

        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-gray-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="text-base sm:text-lg font-semibold text-gray-900">
                All Users ({users.length})
              </h2>
              <div className="flex gap-2">
                <button
                  onClick={async () => {
                    console.log('=== DEBUG INFO ===');
                    console.log('Current user:', currentUser);
                    console.log('Current user role:', currentUser?.role);
                    console.log('Users state:', users);
                    
                    // Test direct database query
                    try {
                      const { data: directUsers, error: directError } = await supabase
                        .from('users')
                        .select('*')
                        .limit(5);
                      console.log('Direct query result:', { directUsers, directError });
                    } catch (err) {
                      console.error('Direct query failed:', err);
                    }
                    
                    // Clear cache and reload
                    localStorage.removeItem('cache_all_users');
                    await loadUsers();
                  }}
                  className="px-3 py-2 text-purple-600 hover:bg-purple-50 rounded-lg transition flex items-center gap-2 text-xs sm:text-sm"
                >
                  🐛 Debug
                </button>
                <button
                  onClick={loadUsers}
                  className="px-3 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition flex items-center gap-2 text-xs sm:text-sm"
                >
                  <RefreshCw className="w-3 h-3 sm:w-4 sm:h-4" />
                  <span className="hidden sm:inline">Refresh</span>
                </button>
              </div>
            </div>

            {resetSuccess && (
              <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2">
                <Mail className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
                <span className="text-green-600 text-xs sm:text-sm">{resetSuccess}</span>
              </div>
            )}

            {resetError && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
                <span className="text-red-600 text-xs sm:text-sm">{resetError}</span>
              </div>
            )}
          </div>

          <div className="divide-y divide-gray-200">
            {users.map((user) => (
              <div key={user.id} className="p-4 sm:p-6 hover:bg-gray-50">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3 sm:gap-4 flex-1">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-blue-600 font-semibold text-sm sm:text-base">
                        {user.full_name?.[0]?.toUpperCase() || user.email[0].toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 text-sm sm:text-base truncate">{user.full_name}</h3>
                      <p className="text-xs sm:text-sm text-gray-500 truncate">{user.email}</p>
                      {user.phone && (
                        <p className="text-xs sm:text-sm text-gray-500">{user.phone}</p>
                      )}
                      <div className="flex items-center gap-1 sm:gap-2 mt-1 flex-wrap">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRoleBadgeColor(user.role)}`}>
                          {user.role}
                        </span>
                        {user.email_verified && (
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            Verified
                          </span>
                        )}
                        {!user.is_active && (
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                            Inactive
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
                    <select
                      value={user.role}
                      onChange={(e) => handleRoleChange(user.id, e.target.value as any)}
                      disabled={changingRole === user.id}
                      className="px-2 sm:px-3 py-1 sm:py-2 border border-gray-300 rounded-lg text-xs sm:text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 min-w-0"
                    >
                      <option value="customer">Customer</option>
                      <option value="vendor">Vendor</option>
                      <option value="rider">Rider</option>
                      <option value="admin">Admin</option>
                    </select>

                    <button
                      onClick={() => handlePasswordReset(user.email)}
                      disabled={resettingPassword === user.id}
                      className="px-2 sm:px-3 py-1 sm:py-2 bg-orange-100 text-orange-700 rounded-lg text-xs sm:text-sm hover:bg-orange-200 transition flex items-center gap-1 disabled:opacity-50 flex-shrink-0"
                      title="Send password reset email"
                    >
                      {resettingPassword === user.id ? (
                        <RefreshCw className="w-3 h-3 sm:w-4 sm:h-4 animate-spin" />
                      ) : (
                        <Lock className="w-3 h-3 sm:w-4 sm:h-4" />
                      )}
                      <span className="hidden sm:inline">Reset</span>
                    </button>

                    {changingRole === user.id && (
                      <div className="text-xs sm:text-sm text-blue-600">Updating...</div>
                    )}
                  </div>
                </div>

                <div className="mt-2 sm:mt-3 text-xs text-gray-500">
                  <span className="block sm:inline">Created: {new Date(user.created_at).toLocaleDateString()}</span>
                  {user.updated_at && (
                    <span className="block sm:inline sm:ml-4">
                      Updated: {new Date(user.updated_at).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}