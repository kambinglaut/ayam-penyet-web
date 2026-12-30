import React from 'react';
import { useApp } from '../../context/AppContext';
import { formatDateShort, formatIDR } from '../../lib/businessLogic';
import { PageHeader, StatusText } from '../../components/ui';

export function AdminTransactions() {
  const { payments, verifyOrderPayment, verifyReservationDeposit } = useApp();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transactions & Payment Verification"
        description="Manual verification queue for order settlements and reservation deposits. AI agents never verify payments automatically."
      />

      <div className="bg-white rounded-xl border border-[#242424]/10 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-[#242424]/10 text-xs text-[#5C534A] bg-[#FAF9F6]">
            <tr>
              <th className="px-4 py-3 font-medium">Reference</th>
              <th className="px-4 py-3 font-medium">Source</th>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Method</th>
              <th className="px-4 py-3 font-medium">Proof Note</th>
              <th className="px-4 py-3 font-medium text-right">Amount</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#242424]/10">
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-mono font-medium whitespace-nowrap">{p.sourceRef}</td>
                <td className="px-4 py-3 text-xs text-[#5C534A]">{p.sourceType}</td>
                <td className="px-4 py-3">
                  <p className="font-medium">{p.customerName}</p>
                  <p className="text-xs text-[#5C534A]">{formatDateShort(p.createdAt)}</p>
                </td>
                <td className="px-4 py-3 text-xs">{p.method.replace(/_/g, ' ')}</td>
                <td className="px-4 py-3 text-xs text-[#5C534A] max-w-xs">{p.proofNote}</td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums whitespace-nowrap">{formatIDR(p.amount)}</td>
                <td className="px-4 py-3"><StatusText status={p.status} /></td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  {p.status === 'PENDING' ? (
                    <button
                      type="button"
                      onClick={() =>
                        p.sourceType === 'ORDER'
                          ? verifyOrderPayment(p.sourceId, 'VERIFIED')
                          : verifyReservationDeposit(p.sourceId, true)
                      }
                      className="text-xs font-semibold text-[#861319] hover:underline"
                    >
                      Verify manually
                    </button>
                  ) : (
                    <span className="text-xs text-[#5C534A]">By {p.verifiedBy ?? 'Admin'}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
