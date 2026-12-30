import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatIDR, hasReservationConflict } from '../../lib/businessLogic';
import { TIME_SLOTS } from '../../lib/seedData';
import type { Reservation } from '../../types';
import { PageHeader } from '../../components/ui';

export function ReservationPage() {
  const { tables, reservations, settings, profile, createReservation, layoutMeta } = useApp();

  const [date, setDate] = useState('2026-12-30');
  const [timeSlot, setTimeSlot] = useState('19:00');
  const [guests, setGuests] = useState(4);
  const [selectedTableId, setSelectedTableId] = useState('');
  const [customerName, setCustomerName] = useState(profile?.fullName ?? '');
  const [customerPhone, setCustomerPhone] = useState(profile?.phone ?? '');
  const [proofNote, setProofNote] = useState('');
  const [proofFileName, setProofFileName] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<Reservation | null>(null);

  const tableAvailability = useMemo(() => {
    return tables.map((t) => {
      const slotBooked = hasReservationConflict(reservations, t.id, date, timeSlot);
      const disabled = t.status === 'unavailable' || t.status === 'occupied' || slotBooked || t.capacity < guests;
      const reason = t.status === 'unavailable'
        ? 'Unavailable'
        : slotBooked
          ? 'Reserved this slot'
          : t.status === 'occupied'
            ? 'Occupied'
            : t.capacity < guests
              ? `Seats max ${t.capacity}`
              : 'Available';
      return { table: t, disabled, slotBooked, reason };
    });
  }, [date, guests, reservations, tables, timeSlot]);

  const depositRequired = Math.max(settings.minDepositAmount, guests * settings.reservationDepositPerGuest);
  const selectedTable = tables.find((t) => t.id === selectedTableId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!selectedTableId) {
      setErrorMsg('Please select an available table from the seating map.');
      return;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      setErrorMsg('Please enter your name and phone number.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await createReservation({
        customerName,
        customerPhone,
        tableId: selectedTableId,
        date,
        timeSlot,
        guests,
        proofNote,
        proofFileName: proofFileName || undefined,
        notes,
      });
      setConfirmed(created);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit reservation.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-14">
        <div className="bg-white rounded-2xl border border-[#242424]/10 p-8 text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-[#1E6B3A] mx-auto" />
          <h1 className="font-display text-3xl font-semibold">Reservation Submitted</h1>
          <p className="text-sm text-[#5C534A]">
            Reference <strong className="font-mono text-[#242424]">{confirmed.reservationCode}</strong> for Table {confirmed.tableLabel} on {confirmed.date} at {confirmed.timeSlot}.
          </p>
          <p className="text-xs text-[#5C534A]">
            Deposit of <strong className="tabular-nums">{formatIDR(confirmed.depositAmount)}</strong> requires manual admin verification before your booking is confirmed.
          </p>
          <div className="pt-4 flex flex-wrap justify-center gap-3">
            <Link to="/customer/reservations" className="px-5 py-2.5 rounded-lg bg-[#861319] text-[#F8F0D9] text-sm font-semibold">
              View My Reservations
            </Link>
            <button
              type="button"
              onClick={() => {
                setConfirmed(null);
                setSelectedTableId('');
              }}
              className="px-5 py-2.5 rounded-lg border border-[#242424]/20 text-sm font-semibold"
            >
              Book Another Table
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <PageHeader
        title="Table Reservation"
        description={`Select your date, time, and guest count to choose an open table. Deposit policy: ${settings.depositPolicyNote}`}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Interactive Floor Plan Selector */}
        <section className="lg:col-span-7 bg-white rounded-xl border border-[#242424]/10 p-6 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#242424]">Select a Table</h2>
              <p className="text-xs text-[#5C534A] mt-0.5">
                {layoutMeta.isSample
                  ? 'Sample floor plan — layout can be customized by admins and does not claim to match physical architecture.'
                  : layoutMeta.name}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-[#5C534A]">
              <span>Available (White)</span>
              <span>· Reserved (Amber)</span>
              <span>· Occupied (Blue)</span>
              <span>· Unavailable (Gray)</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="text-xs font-medium text-[#242424]">
              Date
              <input
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setSelectedTableId('');
                }}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 text-sm bg-white"
              />
            </label>
            <label className="text-xs font-medium text-[#242424]">
              Time Slot
              <select
                value={timeSlot}
                onChange={(e) => {
                  setTimeSlot(e.target.value);
                  setSelectedTableId('');
                }}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 text-sm bg-white"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>{slot} WIB</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium text-[#242424]">
              Guests
              <input
                type="number"
                min={1}
                max={12}
                value={guests}
                onChange={(e) => {
                  setGuests(Math.max(1, Math.min(12, Number(e.target.value) || 1)));
                  setSelectedTableId('');
                }}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 text-sm bg-white tabular-nums"
              />
            </label>
          </div>

          <div className="overflow-x-auto pb-2">
            <div className="relative w-[650px] h-[470px] rounded-xl border border-[#242424]/15 bg-[#FBF7EC] mx-auto">
              <div className="absolute top-2.5 left-4 text-[11px] font-medium text-[#5C534A]">Window Side</div>
              <div className="absolute top-2.5 left-[230px] text-[11px] font-medium text-[#5C534A]">Main Dining Hall</div>
              <div className="absolute top-2.5 left-[440px] text-[11px] font-medium text-[#5C534A]">Family Booth & Terrace</div>

              {tableAvailability.map(({ table, disabled, slotBooked, reason }) => {
                const isSelected = selectedTableId === table.id;
                let bg = 'bg-white border-[#242424]/25 text-[#242424] hover:border-[#861319]';
                if (isSelected) bg = 'bg-[#861319] border-[#630c11] text-[#F8F0D9] shadow-md';
                else if (table.status === 'unavailable') bg = 'bg-[#E5E2DC] border-[#242424]/15 text-[#5C534A]';
                else if (slotBooked || table.status === 'reserved') bg = 'bg-[#FDF1D6] border-[#D9A441] text-[#7A5000]';
                else if (table.status === 'occupied') bg = 'bg-[#E6EFF8] border-[#1D4E89]/40 text-[#1D4E89]';
                else if (table.capacity < guests) bg = 'bg-white/60 border-dashed border-[#242424]/20 text-[#5C534A]';

                return (
                  <button
                    key={table.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => setSelectedTableId(table.id)}
                    aria-label={`Table ${table.label}, ${table.capacity} seats, ${reason}`}
                    style={{
                      left: table.x,
                      top: table.y,
                      width: table.width,
                      height: table.height,
                    }}
                    className={`absolute border-2 flex flex-col items-center justify-center transition-all text-xs font-semibold ${
                      table.shape === 'round' ? 'rounded-full' : 'rounded-xl'
                    } ${bg} ${disabled ? 'cursor-not-allowed opacity-85' : 'cursor-pointer'}`}
                  >
                    <span className="text-sm">{table.label}</span>
                    <span className="text-[10px] font-normal tabular-nums">{table.capacity} pax</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Booking Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-5 bg-white rounded-xl border border-[#242424]/10 p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#242424]">Booking Details</h2>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-[#861319]/10 border border-[#861319]/30 text-sm text-[#861319]">
              {errorMsg}
            </div>
          )}

          <div className="p-4 rounded-lg bg-[#FBF7EC] border border-[#242424]/10 text-sm space-y-1.5">
            <div className="flex justify-between">
              <span className="text-[#5C534A]">Selected Table</span>
              <span className="font-semibold text-[#242424]">
                {selectedTable ? `${selectedTable.label} (${selectedTable.zone})` : 'None selected'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5C534A]">Slot</span>
              <span className="tabular-nums font-medium">{date} · {timeSlot}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#242424]/10">
              <span className="text-[#5C534A]">Required Deposit</span>
              <span className="tabular-nums font-semibold text-[#861319]">{formatIDR(depositRequired)}</span>
            </div>
          </div>

          <label className="block text-sm">
            <span className="font-medium text-[#242424]">Guest Name</span>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="mt-1 w-full px-3.5 py-2 rounded-lg border border-[#242424]/20 text-sm"
            />
          </label>

          <label className="block text-sm">
            <span className="font-medium text-[#242424]">Phone Number</span>
            <input
              type="tel"
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              className="mt-1 w-full px-3.5 py-2 rounded-lg border border-[#242424]/20 text-sm"
            />
          </label>

          <div className="space-y-2">
            <span className="block text-sm font-medium text-[#242424]">Deposit Transfer Proof (manual verification)</span>
            <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-dashed border-[#242424]/25 bg-[#FAF9F6] text-xs text-[#5C534A] cursor-pointer hover:border-[#861319]">
              <Upload className="w-4 h-4 shrink-0" />
              <span className="truncate">{proofFileName || 'Attach transfer receipt filename (image/pdf)'}</span>
              <input
                type="file"
                accept="image/*,.pdf"
                className="sr-only"
                onChange={(e) => setProofFileName(e.target.files?.[0]?.name ?? '')}
              />
            </label>
            <input
              type="text"
              value={proofNote}
              onChange={(e) => setProofNote(e.target.value)}
              placeholder="Transfer reference / bank sender name"
              className="w-full px-3.5 py-2 rounded-lg border border-[#242424]/20 text-sm"
            />
          </div>

          <label className="block text-sm">
            <span className="font-medium text-[#242424]">Special Requests</span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="High chair, birthday note..."
              className="mt-1 w-full px-3.5 py-2 rounded-lg border border-[#242424]/20 text-sm"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-lg bg-[#861319] text-[#F8F0D9] text-sm font-semibold hover:bg-[#630c11] disabled:opacity-60"
          >
            {submitting ? 'Checking Availability...' : 'Submit Reservation'}
          </button>
        </form>
      </div>
    </div>
  );
}
