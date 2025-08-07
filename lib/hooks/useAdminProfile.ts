import { useState, useEffect } from 'react';

type AdminProfile = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  bio?: string | null;
  image?: string | null;
  createdAt: string;
  updatedAt: string;
  sessions?: Array<{ createdAt: string }>;
};

export function useAdminProfile() {
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/admin/profile');
      if (!response.ok) {
        throw new Error('Failed to fetch profile');
      }
      const data = await response.json();
      setProfile(data);
    } catch (error) {
      console.error('Failed to fetch admin profile:', error);
      setError(error instanceof Error ? error.message : 'Failed to fetch profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const updateProfile = (newProfile: AdminProfile) => {
    setProfile(newProfile);
  };

  return {
    profile,
    loading,
    error,
    refetch: fetchProfile,
    updateProfile
  };
} 