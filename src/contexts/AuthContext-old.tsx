import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '../types';
import { supabase } from '../lib/supabase';
import type { User as SupabaseUser } from '@supabase/supabase-js';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  register: (email: string, password: string, fullName: string, role?: string) => Promise<void>;
  switchRole: (role: User['role']) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Force loading to false after 3 seconds as fallback
    const timeout = setTimeout(() => {
      setIsLoading(false);
    }, 3000);

    const initAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          await fetchUserProfile(session.user);
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
      } finally {
        clearTimeout(timeout);
        setIsLoading(false);
      }
    };

    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        await fetchUserProfile(session.user);
      } else {
        setUser(null);
        setIsLoading(false);
      }
    });

    return () => {
      clearTimeout(timeout);
      subscription.unsubscribe();
    };
  }, []);

  const fetchUserProfile = async (supabaseUser: SupabaseUser) => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', supabaseUser.id)
        .single();

      if (data) {
        setUser(data);
      } else if (error && error.code === 'PGRST116') {
        // User doesn't exist, create it
        const newUser = {
          id: supabaseUser.id,
          email: supabaseUser.email!,
          full_name: supabaseUser.user_metadata?.full_name || supabaseUser.email!.split('@')[0],
          role: 'customer' as const,
          is_active: true,
          email_verified: supabaseUser.email_confirmed_at ? true : false
        };
        
        const { data: createdUser } = await supabase
          .from('users')
          .insert(newUser)
          .select()
          .single();
          
        if (createdUser) {
          setUser(createdUser);
        }
      }
    } catch (error) {
      console.error('Profile fetch error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const cleanEmail = email.replace(/^mailto:/, '').trim();
      const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
      if (error) throw error;
    } catch (error: any) {
      setIsLoading(false);
      throw new Error(error.message || 'Login failed');
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  const register = async (email: string, password: string, fullName: string, role: string = 'customer') => {
    setIsLoading(true);
    try {
      const cleanEmail = email.replace(/^mailto:/, '').trim();
      console.log('Attempting registration for:', cleanEmail);
      const { data, error } = await supabase.auth.signUp({ email: cleanEmail, password });
      console.log('Registration response:', { data, error });
      if (error) throw error;

      if (data.user) {
        console.log('Creating user profile...');
        const { data: profileData, error: profileError } = await supabase.from('users').insert({
          id: data.user.id,
          email: cleanEmail,
          full_name: fullName,
          role: role as User['role'],
          is_active: true,
          email_verified: false
        }).select().single();
        
        console.log('Profile creation result:', { profileData, profileError });
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      setIsLoading(false);
      throw new Error(error.message || 'Registration failed');
    }
  };

  const switchRole = async (role: User['role']) => {
    if (user) {
      const { error } = await supabase
        .from('users')
        .update({ role, updated_at: new Date().toISOString() })
        .eq('id', user.id);
      
      if (!error) {
        setUser({ ...user, role });
      }
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, register, switchRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
