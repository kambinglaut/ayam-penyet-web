import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { formatIDR } from '../../lib/businessLogic';
import { EmptyState, PageHeader, StatusText } from '../../components/ui';

export function CustomerReservations() {
  const { profile, reservations } = useApp();
  const mine = reservations.filter((r) => r.customerId === profile?.uid);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Reservations"
        description="Track deposit verification and confirmed dining slots."
        actions={
          <Link to="/reservation" className="px-4 py-2 rounded-lg bg-[#861319] text-[#F8F0D9] text-xs font-semibold">
            Book Table
          </Link>
        }
      />

      {mine.length === 0 ? (
        <EmptyState
          title="No reservations yet"
          description="Reserve a table ahead of peak dining hours with deposit protection."
          action={
            <Link to="/reservation" className="px-4 py-2 rounded-lg bg-[#861319] text-[#F8F0D9] text-xs font-semibold">
              Reserve Now
            </Link>
          }
        />
      ) : (
        <div className="bg-white rounded-xl border border-[#242424]/10 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-[#242424]/10 text-xs text-[#5C534A] bg-[#FAF9F6]">
              <tr>
                <th className="px-4 py-3 font-medium">Code</th>
                <th className="px-4 py-3 font-medium">Date & Time</th>
                <th className="px-4 py-3 font-medium">Table</th>
                <th className="px-4 py-3 font-medium">Guests</th>
                <th className="px-4 py-3 font-medium text-right">Deposit</th>
                <th className="px-4 py-3 font-medium">Deposit Status</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#242424]/10">
              {mine.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-mono font-medium whitespace-nowrap">{r.reservationCode}</td>
                  <td className="px-4 py-3 whitespace-nowrap tabular-nums">{r.date} · {r.timeSlot}</td>
                  <td className="px-4 py-3 font-semibold">{r.tableLabel}</td>
                  <td className="px-4 py-3 tabular-nums">{r.guests}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatIDR(r.depositAmount)}</td>
                  <td className="px-4 py-3"><StatusText status={r.depositStatus} /></td>
                  <td className="px-4 py-3"><StatusText status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
