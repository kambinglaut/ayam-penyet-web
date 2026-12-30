import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { formatDateShort } from '../../lib/businessLogic';
import { PageHeader } from '../../components/ui';

export function AdminSettings() {
  const { settings, saveSettings, auditLogs } = useApp();
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSettings(form);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Settings & Audit Logs"
        description="Configure deposit policies, tax rate, negative-inventory safeguards, and review the immutable audit trail."
      />

      <form onSubmit={handleSave} className="bg-white rounded-xl border border-[#242424]/10 p-6 space-y-4 max-w-3xl text-sm">
        <h2 className="font-display text-lg font-semibold">Restaurant & Policy Configuration</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="font-medium">Restaurant Name</span>
            <input value={form.restaurantName} onChange={(e) => setForm({ ...form, restaurantName: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20" />
          </label>
          <label className="block">
            <span className="font-medium">Phone</span>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20" />
          </label>
        </div>
        <label className="block">
          <span className="font-medium">Address</span>
          <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20" />
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="block">
            <span className="font-medium">Tax Rate (e.g. 0.1)</span>
            <input type="number" step="0.01" min="0" max="0.25" value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 tabular-nums" />
          </label>
          <label className="block">
            <span className="font-medium">Deposit / Guest (IDR)</span>
            <input type="number" min="0" value={form.reservationDepositPerGuest} onChange={(e) => setForm({ ...form, reservationDepositPerGuest: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 tabular-nums" />
          </label>
          <label className="block">
            <span className="font-medium">Min Deposit (IDR)</span>
            <input type="number" min="0" value={form.minDepositAmount} onChange={(e) => setForm({ ...form, minDepositAmount: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 tabular-nums" />
          </label>
        </div>
        <label className="block">
          <span className="font-medium">Deposit Policy Note</span>
          <textarea rows={2} value={form.depositPolicyNote} onChange={(e) => setForm({ ...form, depositPolicyNote: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20" />
        </label>
        <label className="inline-flex items-center gap-2 text-xs text-[#5C534A]">
          <input
            type="checkbox"
            checked={form.allowNegativeStockOverride}
            onChange={(e) => setForm({ ...form, allowNegativeStockOverride: e.target.checked })}
          />
          Allow negative inventory during authorized adjustments / urgent order completion
        </label>
        <div>
          <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-lg bg-[#861319] text-[#F8F0D9] font-semibold">
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      <section className="bg-white rounded-xl border border-[#242424]/10 overflow-x-auto">
        <div className="px-5 py-4 border-b border-[#242424]/10">
          <h2 className="font-display text-lg font-semibold">Audit Logs ({auditLogs.length})</h2>
        </div>
        <table className="w-full text-sm text-left">
          <thead className="border-b border-[#242424]/10 text-xs text-[#5C534A] bg-[#FAF9F6]">
            <tr>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Actor</th>
              <th className="px-4 py-3 font-medium">Action</th>
              <th className="px-4 py-3 font-medium">Summary</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#242424]/10">
            {auditLogs.map((log) => (
              <tr key={log.id}>
                <td className="px-4 py-3 text-xs text-[#5C534A] whitespace-nowrap">{formatDateShort(log.createdAt)}</td>
                <td className="px-4 py-3 text-xs whitespace-nowrap">{log.actorName} ({log.actorRole})</td>
                <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">{log.action}</td>
                <td className="px-4 py-3 text-xs text-[#5C534A]">{log.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
