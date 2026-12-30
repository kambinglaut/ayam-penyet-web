import React from 'react';
import { useApp } from '../../context/AppContext';
import { formatIDR } from '../../lib/businessLogic';
import { PageHeader, StatusText } from '../../components/ui';

export function AdminReservations() {
  const { reservations, verifyReservationDeposit, updateReservationStatus } = useApp();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reservations Management"
        description="Manually review deposit proofs, prevent overlapping bookings, and update dining room statuses."
      />

      <div className="bg-white rounded-xl border border-[#242424]/10 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-[#242424]/10 text-xs text-[#5C534A] bg-[#FAF9F6]">
            <tr>
              <th className="px-4 py-3 font-medium">Code</th>
              <th className="px-4 py-3 font-medium">Guest</th>
              <th className="px-4 py-3 font-medium">Slot</th>
              <th className="px-4 py-3 font-medium">Table</th>
              <th className="px-4 py-3 font-medium text-right">Deposit</th>
              <th className="px-4 py-3 font-medium">Proof</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#242424]/10">
            {reservations.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3 font-mono font-medium whitespace-nowrap">{r.reservationCode}</td>
                <td className="px-4 py-3">
                  <p className="font-medium">{r.customerName}</p>
                  <p className="text-xs text-[#5C534A] tabular-nums">{r.customerPhone} · {r.guests} guests</p>
                </td>
                <td className="px-4 py-3 tabular-nums whitespace-nowrap">{r.date} · {r.timeSlot}</td>
                <td className="px-4 py-3 font-semibold">{r.tableLabel}</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  <p className="font-semibold">{formatIDR(r.depositAmount)}</p>
                  <StatusText status={r.depositStatus} />
                </td>
                <td className="px-4 py-3 text-xs text-[#5C534A] max-w-[180px]">
                  {r.proofFileName && <p className="font-medium text-[#242424] truncate">{r.proofFileName}</p>}
                  <p className="truncate">{r.proofNote || 'No proof attached'}</p>
                </td>
                <td className="px-4 py-3"><StatusText status={r.status} /></td>
                <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                  {r.depositStatus !== 'VERIFIED' && r.status === 'PENDING' && (
                    <>
                      <button
                        type="button"
                        onClick={() => verifyReservationDeposit(r.id, true)}
                        className="text-xs font-semibold text-[#1E6B3A] hover:underline"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => verifyReservationDeposit(r.id, false)}
                        className="text-xs font-semibold text-[#861319] hover:underline"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {r.status === 'CONFIRMED' && (
                    <button
                      type="button"
                      onClick={() => updateReservationStatus(r.id, 'SEATED')}
                      className="text-xs font-semibold text-[#1D4E89] hover:underline"
                    >
                      Mark seated
                    </button>
                  )}
                  {r.status === 'SEATED' && (
                    <button
                      type="button"
                      onClick={() => updateReservationStatus(r.id, 'COMPLETED')}
                      className="text-xs font-semibold text-[#1E6B3A] hover:underline"
                    >
                      Complete
                    </button>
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
