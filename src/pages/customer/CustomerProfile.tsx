import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { PageHeader } from '../../components/ui';

export function CustomerProfile() {
  const { profile, updateProfile, isDemoMode } = useApp();
  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [address, setAddress] = useState(profile?.address ?? '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ fullName, phone, address });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader
        title="Profile"
        description="Manage your personal contact information. Account roles cannot be changed by customers."
      />

      <form onSubmit={handleSave} className="bg-white rounded-xl border border-[#242424]/10 p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-[#5C534A]">Email</p>
            <p className="mt-1 font-medium text-[#242424]">{profile?.email}</p>
          </div>
          <div>
            <p className="text-xs text-[#5C534A]">Account Role</p>
            <p className="mt-1 font-semibold text-[#861319]">{profile?.role}</p>
          </div>
        </div>

        <label className="block text-sm pt-2">
          <span className="font-medium text-[#242424]">Full Name</span>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1 w-full px-3.5 py-2 rounded-lg border border-[#242424]/20 text-sm"
          />
        </label>

        <label className="block text-sm">
          <span className="font-medium text-[#242424]">Phone Number</span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-1 w-full px-3.5 py-2 rounded-lg border border-[#242424]/20 text-sm"
          />
        </label>

        <label className="block text-sm">
          <span className="font-medium text-[#242424]">Delivery / Home Address</span>
          <textarea
            rows={3}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="mt-1 w-full px-3.5 py-2 rounded-lg border border-[#242424]/20 text-sm"
          />
        </label>

        <div className="pt-2 flex items-center justify-between gap-4">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-[#861319] text-[#F8F0D9] text-sm font-semibold hover:bg-[#630c11] disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
          {isDemoMode && <span className="text-xs text-[#5C534A]">Session-only demo profile</span>}
        </div>
      </form>
    </div>
  );
}
