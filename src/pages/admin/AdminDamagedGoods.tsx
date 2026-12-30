import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { formatIDR } from '../../lib/businessLogic';
import type { DisposalStatus } from '../../types';
import { PageHeader, StatMetric, StatusText } from '../../components/ui';

export function AdminDamagedGoods() {
  const { ingredients, damagedGoods, recordDamagedGood, updateDisposalStatus } = useApp();
  const [ingredientId, setIngredientId] = useState(ingredients[0]?.id ?? '');
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState('');
  const [recordedDate, setRecordedDate] = useState('2026-12-30');

  const totalLoss = damagedGoods.reduce((sum, d) => sum + d.estimatedCost, 0);
  const pendingInspection = damagedGoods.filter((d) => d.disposalStatus === 'PENDING_INSPECTION').length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ingredientId || quantity <= 0 || !reason.trim()) return;
    await recordDamagedGood({ ingredientId, quantity, reason, recordedDate });
    setReason('');
    setQuantity(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Damaged Goods & Waste Losses"
        description="Log spoiled or expired ingredients with estimated costs. Software never certifies food safety — inspection and disposal decisions remain strictly human."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatMetric label="Total Recorded Waste" value={formatIDR(totalLoss)} note="Estimated cost basis" />
        <StatMetric label="Pending Inspection" value={String(pendingInspection)} note="Requires human review" />
        <StatMetric label="Logged Incidents" value={String(damagedGoods.length)} />
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-[#242424]/10 p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end text-sm">
        <label className="md:col-span-3">
          <span className="font-medium block mb-1">Ingredient</span>
          <select
            value={ingredientId}
            onChange={(e) => setIngredientId(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#242424]/20 bg-white"
          >
            {ingredients.map((i) => (
              <option key={i.id} value={i.id}>{i.name} ({i.quantity} {i.unit})</option>
            ))}
          </select>
        </label>
        <label className="md:col-span-2">
          <span className="font-medium block mb-1">Quantity</span>
          <input
            type="number"
            step="0.1"
            min="0.1"
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value) || 0)}
            className="w-full px-3 py-2 rounded-lg border border-[#242424]/20 tabular-nums"
          />
        </label>
        <label className="md:col-span-2">
          <span className="font-medium block mb-1">Date</span>
          <input
            type="date"
            value={recordedDate}
            onChange={(e) => setRecordedDate(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#242424]/20"
          />
        </label>
        <label className="md:col-span-3">
          <span className="font-medium block mb-1">Damage / Spoilage Reason</span>
          <input
            type="text"
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Bruised, wilted, past use-by..."
            className="w-full px-3 py-2 rounded-lg border border-[#242424]/20"
          />
        </label>
        <button type="submit" className="md:col-span-2 py-2 px-4 rounded-lg bg-[#861319] text-[#F8F0D9] font-semibold">
          Log Loss
        </button>
      </form>

      <div className="bg-white rounded-xl border border-[#242424]/10 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-[#242424]/10 text-xs text-[#5C534A] bg-[#FAF9F6]">
            <tr>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Ingredient</th>
              <th className="px-4 py-3 font-medium text-right">Qty</th>
              <th className="px-4 py-3 font-medium text-right">Est. Loss</th>
              <th className="px-4 py-3 font-medium">Reason</th>
              <th className="px-4 py-3 font-medium">Human Review Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#242424]/10">
            {damagedGoods.map((d) => (
              <tr key={d.id}>
                <td className="px-4 py-3 text-xs tabular-nums whitespace-nowrap">{d.recordedDate}</td>
                <td className="px-4 py-3 font-medium">{d.ingredientName}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">{d.quantity} {d.unit}</td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#861319]">{formatIDR(d.estimatedCost)}</td>
                <td className="px-4 py-3 text-xs text-[#5C534A] max-w-xs">{d.reason}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <StatusText status={d.disposalStatus} />
                    <select
                      aria-label={`Disposal status for ${d.ingredientName}`}
                      value={d.disposalStatus}
                      onChange={(e) => updateDisposalStatus(d.id, e.target.value as DisposalStatus)}
                      className="px-2 py-1 rounded border border-[#242424]/20 text-xs bg-white"
                    >
                      <option value="PENDING_INSPECTION">Pending Inspection</option>
                      <option value="APPROVED_DISPOSAL">Approved Disposal</option>
                      <option value="DISPOSED">Disposed</option>
                    </select>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
