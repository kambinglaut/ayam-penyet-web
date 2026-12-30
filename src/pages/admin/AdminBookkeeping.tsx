import React, { useMemo, useState } from 'react';
import { Download, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  buildBookkeepingCsv,
  calculateFinancialSummary,
  formatIDR,
} from '../../lib/businessLogic';
import type { BookkeepingEntry, DataClassification, ExpenseCategory } from '../../types';
import { Modal, PageHeader, StatMetric, StatusText } from '../../components/ui';

export function AdminBookkeeping() {
  const { bookkeeping, recordExpense, recordBookkeepingCorrection } = useApp();
  const [filterType, setFilterType] = useState<'ALL' | BookkeepingEntry['entryType']>('ALL');
  const [expenseModal, setExpenseModal] = useState(false);
  const [correctionModal, setCorrectionModal] = useState(false);

  const [expCat, setExpCat] = useState<ExpenseCategory>('UTILITIES');
  const [expDesc, setExpDesc] = useState('');
  const [expAmt, setExpAmt] = useState(0);
  const [expDate, setExpDate] = useState('2026-12-30');
  const [expClass, setExpClass] = useState<DataClassification>('VERIFIED');

  const [corrType, setCorrType] = useState<BookkeepingEntry['entryType']>('OPERATING_EXPENSE');
  const [corrCat, setCorrCat] = useState('Adjustment');
  const [corrDesc, setCorrDesc] = useState('');
  const [corrAmt, setCorrAmt] = useState(0);

  const fin = useMemo(() => calculateFinancialSummary(bookkeeping), [bookkeeping]);
  const visible = bookkeeping.filter((b) => filterType === 'ALL' || b.entryType === filterType);

  const handleExportCsv = () => {
    const csv = buildBookkeepingCsv(visible);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ayam-penyet-88-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Automated Bookkeeping"
        description="Append-only traceable ledger built from completed orders, expenses, and recorded waste losses. Entries are never silently overwritten or deleted."
        actions={
          <>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#242424]/20 bg-white text-xs font-semibold"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => setCorrectionModal(true)}
              className="px-3.5 py-2 rounded-lg border border-[#242424]/20 bg-white text-xs font-semibold"
            >
              Append Correction
            </button>
            <button
              type="button"
              onClick={() => setExpenseModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#861319] text-[#F8F0D9] text-xs font-semibold"
            >
              <Plus className="w-4 h-4" />
              Record Expense
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatMetric label="Total Revenue" value={formatIDR(fin.revenue)} note={`Verified: ${formatIDR(fin.verifiedRevenue)}`} />
        <StatMetric label="COGS & Waste" value={formatIDR(fin.cogsPurchases + fin.wasteLosses)} note={`Waste: ${formatIDR(fin.wasteLosses)}`} />
        <StatMetric label="Gross Profit" value={formatIDR(fin.grossProfit)} note="Revenue − COGS − Waste" />
        <StatMetric highlight label="Net Operating Profit" value={formatIDR(fin.netOperatingProfit)} note={`OpEx: ${formatIDR(fin.operatingExpenses)}`} />
      </div>

      {fin.hasIncompleteOrEstimated && (
        <div className="p-3.5 rounded-lg bg-[#F8F0D9] border border-[#D9A441]/50 text-xs text-[#242424]">
          Data quality note: This ledger includes <strong className="tabular-nums">{formatIDR(fin.byDataClass.ESTIMATED)}</strong> in estimated figures and <strong className="tabular-nums">{formatIDR(fin.byDataClass.INCOMPLETE)}</strong> in incomplete entries.
        </div>
      )}

      <div className="flex items-center gap-1 p-1 bg-[#F8F0D9] rounded-lg overflow-x-auto w-fit max-w-full">
        {(['ALL', 'REVENUE', 'COGS_PURCHASE', 'WASTE_LOSS', 'OPERATING_EXPENSE'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilterType(t)}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap ${
              filterType === t ? 'bg-white text-[#861319] shadow-sm' : 'text-[#5C534A]'
            }`}
          >
            {t.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-[#242424]/10 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-[#242424]/10 text-xs text-[#5C534A] bg-[#FAF9F6]">
            <tr>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Description</th>
              <th className="px-4 py-3 font-medium">Source Ref</th>
              <th className="px-4 py-3 font-medium">Data Class</th>
              <th className="px-4 py-3 font-medium text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#242424]/10">
            {visible.map((entry) => (
              <tr key={entry.id}>
                <td className="px-4 py-3 text-xs tabular-nums whitespace-nowrap">{entry.date}</td>
                <td className="px-4 py-3 text-xs font-medium whitespace-nowrap">{entry.entryType.replace(/_/g, ' ')}</td>
                <td className="px-4 py-3">{entry.description}</td>
                <td className="px-4 py-3 font-mono text-xs text-[#5C534A] whitespace-nowrap">{entry.dedupeKey}</td>
                <td className="px-4 py-3"><StatusText status={entry.dataClass} /></td>
                <td className={`px-4 py-3 text-right font-semibold tabular-nums whitespace-nowrap ${entry.entryType === 'REVENUE' ? 'text-[#1E6B3A]' : 'text-[#861319]'}`}>
                  {entry.entryType === 'REVENUE' ? '+' : '-'}{formatIDR(entry.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={expenseModal} onClose={() => setExpenseModal(false)} title="Record Expense">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!expDesc.trim() || expAmt <= 0) return;
            await recordExpense({
              category: expCat,
              description: expDesc,
              amount: expAmt,
              date: expDate,
              dataClass: expClass,
            });
            setExpenseModal(false);
            setExpDesc('');
            setExpAmt(0);
          }}
          className="space-y-4 text-sm"
        >
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="font-medium">Category</span>
              <select value={expCat} onChange={(e) => setExpCat(e.target.value as ExpenseCategory)} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 bg-white">
                {['INGREDIENT_PURCHASE', 'UTILITIES', 'WAGES', 'RENT', 'MARKETING', 'PACKAGING', 'OTHER'].map((c) => (
                  <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="font-medium">Data Class</span>
              <select value={expClass} onChange={(e) => setExpClass(e.target.value as DataClassification)} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 bg-white">
                <option value="VERIFIED">Verified</option>
                <option value="ESTIMATED">Estimated</option>
                <option value="INCOMPLETE">Incomplete</option>
              </select>
            </label>
          </div>
          <label className="block">
            <span className="font-medium">Description</span>
            <input required value={expDesc} onChange={(e) => setExpDesc(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="font-medium">Amount (IDR)</span>
              <input type="number" min={1} required value={expAmt} onChange={(e) => setExpAmt(Number(e.target.value) || 0)} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 tabular-nums" />
            </label>
            <label className="block">
              <span className="font-medium">Date</span>
              <input type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20" />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setExpenseModal(false)} className="px-4 py-2 rounded-lg border border-[#242424]/20">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#861319] text-[#F8F0D9] font-semibold">Record</button>
          </div>
        </form>
      </Modal>

      <Modal open={correctionModal} onClose={() => setCorrectionModal(false)} title="Append Ledger Correction">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!corrDesc.trim() || corrAmt <= 0) return;
            await recordBookkeepingCorrection({
              entryType: corrType,
              category: corrCat,
              description: corrDesc,
              amount: corrAmt,
              dataClass: 'VERIFIED',
              date: new Date().toISOString().slice(0, 10),
            });
            setCorrectionModal(false);
            setCorrDesc('');
            setCorrAmt(0);
          }}
          className="space-y-4 text-sm"
        >
          <p className="text-xs text-[#5C534A]">Existing records remain untouched. Corrections append a new traceable entry logged in the audit trail.</p>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="font-medium">Entry Type</span>
              <select value={corrType} onChange={(e) => setCorrType(e.target.value as BookkeepingEntry['entryType'])} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 bg-white">
                <option value="REVENUE">Revenue</option>
                <option value="COGS_PURCHASE">COGS Purchase</option>
                <option value="WASTE_LOSS">Waste Loss</option>
                <option value="OPERATING_EXPENSE">Operating Expense</option>
              </select>
            </label>
            <label className="block">
              <span className="font-medium">Category</span>
              <input value={corrCat} onChange={(e) => setCorrCat(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20" />
            </label>
          </div>
          <label className="block">
            <span className="font-medium">Correction Reason</span>
            <input required value={corrDesc} onChange={(e) => setCorrDesc(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20" />
          </label>
          <label className="block">
            <span className="font-medium">Amount (IDR)</span>
            <input type="number" min={1} required value={corrAmt} onChange={(e) => setCorrAmt(Number(e.target.value) || 0)} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 tabular-nums" />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCorrectionModal(false)} className="px-4 py-2 rounded-lg border border-[#242424]/20">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#861319] text-[#F8F0D9] font-semibold">Append Entry</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
