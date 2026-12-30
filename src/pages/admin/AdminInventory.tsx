import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { computeInventoryAlerts, formatDateShort, formatIDR } from '../../lib/businessLogic';
import type { Ingredient } from '../../types';
import { Modal, PageHeader, StatMetric } from '../../components/ui';

export function AdminInventory() {
  const {
    ingredients,
    menuItems,
    recipes,
    movements,
    saveIngredient,
    adjustIngredientStock,
    saveRecipe,
    deleteRecipe,
  } = useApp();

  const [tab, setTab] = useState<'stock' | 'recipes' | 'history'>('stock');
  const [editIng, setEditIng] = useState<Ingredient | null>(null);
  const [stockModal, setStockModal] = useState<{ ing: Ingredient; mode: 'PURCHASE' | 'ADJUSTMENT' } | null>(null);
  const [delta, setDelta] = useState(10);
  const [reason, setReason] = useState('');
  const [recordExp, setRecordExp] = useState(true);

  const [recipeMenuId, setRecipeMenuId] = useState(menuItems[0]?.id ?? '');
  const [recipeIngId, setRecipeIngId] = useState(ingredients[0]?.id ?? '');
  const [recipeQty, setRecipeQty] = useState(1);

  const alerts = useMemo(() => computeInventoryAlerts(ingredients), [ingredients]);

  const openNewIngredient = () => {
    setEditIng({
      id: `ing-${Date.now().toString(36)}`,
      name: '',
      category: 'Protein',
      unit: 'kg',
      quantity: 0,
      minThreshold: 5,
      unitCost: 10000,
      expiryDate: '2027-01-15',
      supplier: '',
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSaveIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editIng || !editIng.name.trim()) return;
    await saveIngredient(editIng);
    setEditIng(null);
  };

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockModal) return;
    await adjustIngredientStock({
      ingredientId: stockModal.ing.id,
      movementType: stockModal.mode,
      quantityDelta: stockModal.mode === 'PURCHASE' ? Math.abs(delta) : delta,
      reason,
      recordExpense: stockModal.mode === 'PURCHASE' ? recordExp : false,
    });
    setStockModal(null);
    setReason('');
  };

  const handleAddRecipe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipeMenuId || !recipeIngId || recipeQty <= 0) return;
    await saveRecipe({
      id: `rec-${Date.now().toString(36)}`,
      menuItemId: recipeMenuId,
      ingredientId: recipeIngId,
      quantityRequired: recipeQty,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory & Recipes"
        description="Track ingredients, expiry dates, purchase additions, and menu recipes. Food safety inspection remains a human responsibility."
        actions={
          <button
            type="button"
            onClick={openNewIngredient}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#861319] text-[#F8F0D9] text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            Add Ingredient
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatMetric label="Tracked Ingredients" value={String(ingredients.length)} />
        <StatMetric label="Low-Stock Alerts" value={String(alerts.lowStock.length)} note="At or below threshold" />
        <StatMetric
          label="Expiry Alerts (7 days)"
          value={String(alerts.expiringSoon.length + alerts.expired.length)}
          note={`${alerts.expired.length} past expiry date`}
        />
      </div>

      <div className="flex items-center gap-1 p-1 bg-[#F8F0D9] rounded-lg w-fit">
        {[
          { key: 'stock', label: 'Ingredients' },
          { key: 'recipes', label: 'Recipes' },
          { key: 'history', label: 'Movement History' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as typeof tab)}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold whitespace-nowrap ${
              tab === t.key ? 'bg-white text-[#861319] shadow-sm' : 'text-[#5C534A]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'stock' && (
        <div className="bg-white rounded-xl border border-[#242424]/10 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-[#242424]/10 text-xs text-[#5C534A] bg-[#FAF9F6]">
              <tr>
                <th className="px-4 py-3 font-medium">Ingredient</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium text-right">Stock</th>
                <th className="px-4 py-3 font-medium text-right">Min</th>
                <th className="px-4 py-3 font-medium text-right">Unit Cost</th>
                <th className="px-4 py-3 font-medium">Expiry</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#242424]/10">
              {ingredients.map((ing) => {
                const isLow = ing.quantity <= ing.minThreshold;
                const isExpired = alerts.expired.some((e) => e.id === ing.id);
                const isSoon = alerts.expiringSoon.some((e) => e.id === ing.id);
                return (
                  <tr key={ing.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#242424]">{ing.name}</p>
                      <p className="text-xs text-[#5C534A]">{ing.supplier || '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-[#5C534A]">{ing.category}</td>
                    <td className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${isLow ? 'text-[#861319]' : ''}`}>
                      {ing.quantity} {ing.unit}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#5C534A] tabular-nums">
                      {ing.minThreshold} {ing.unit}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatIDR(ing.unitCost)}</td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      <span className={isExpired ? 'text-[#861319] font-semibold' : isSoon ? 'text-[#9A6300] font-semibold' : 'text-[#5C534A]'}>
                        {ing.expiryDate} {isExpired ? '(Expired)' : isSoon ? '(Soon)' : ''}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDelta(10);
                          setRecordExp(true);
                          setStockModal({ ing, mode: 'PURCHASE' });
                        }}
                        className="text-xs font-semibold text-[#1E6B3A] hover:underline"
                      >
                        Restock
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDelta(0);
                          setRecordExp(false);
                          setStockModal({ ing, mode: 'ADJUSTMENT' });
                        }}
                        className="text-xs font-semibold text-[#5C534A] hover:text-[#242424]"
                      >
                        Adjust
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditIng({ ...ing })}
                        className="text-xs font-semibold text-[#861319] hover:underline"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'recipes' && (
        <div className="space-y-4">
          <form onSubmit={handleAddRecipe} className="bg-white rounded-xl border border-[#242424]/10 p-5 flex flex-wrap items-end gap-3 text-sm">
            <label className="flex-1 min-w-[200px]">
              <span className="font-medium block mb-1">Menu Dish</span>
              <select
                value={recipeMenuId}
                onChange={(e) => setRecipeMenuId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#242424]/20 bg-white"
              >
                {menuItems.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </label>
            <label className="flex-1 min-w-[200px]">
              <span className="font-medium block mb-1">Ingredient</span>
              <select
                value={recipeIngId}
                onChange={(e) => setRecipeIngId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#242424]/20 bg-white"
              >
                {ingredients.map((i) => (
                  <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>
                ))}
              </select>
            </label>
            <label className="w-32">
              <span className="font-medium block mb-1">Qty / Dish</span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={recipeQty}
                onChange={(e) => setRecipeQty(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-lg border border-[#242424]/20 tabular-nums"
              />
            </label>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#861319] text-[#F8F0D9] font-semibold">
              Link Ingredient
            </button>
          </form>

          <div className="bg-white rounded-xl border border-[#242424]/10 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-[#242424]/10 text-xs text-[#5C534A] bg-[#FAF9F6]">
                <tr>
                  <th className="px-4 py-3 font-medium">Menu Dish</th>
                  <th className="px-4 py-3 font-medium">Ingredient</th>
                  <th className="px-4 py-3 font-medium text-right">Qty per Order</th>
                  <th className="px-4 py-3 font-medium text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#242424]/10">
                {recipes.map((r) => {
                  const dish = menuItems.find((m) => m.id === r.menuItemId)?.name ?? r.menuItemId;
                  const ing = ingredients.find((i) => i.id === r.ingredientId);
                  return (
                    <tr key={r.id}>
                      <td className="px-4 py-3 font-medium">{dish}</td>
                      <td className="px-4 py-3">{ing?.name ?? r.ingredientId}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{r.quantityRequired} {ing?.unit ?? ''}</td>
                      <td className="px-4 py-3 text-right">
                        <button type="button" onClick={() => deleteRecipe(r.id)} aria-label={`Delete recipe link ${r.id}`} className="text-[#5C534A] hover:text-[#861319]">
                          <Trash2 className="w-4 h-4 inline" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="bg-white rounded-xl border border-[#242424]/10 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-[#242424]/10 text-xs text-[#5C534A] bg-[#FAF9F6]">
              <tr>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Ingredient</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium text-right">Delta</th>
                <th className="px-4 py-3 font-medium">Reference / Reason</th>
                <th className="px-4 py-3 font-medium">Actor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#242424]/10">
              {movements.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-3 text-xs text-[#5C534A] whitespace-nowrap">{formatDateShort(m.createdAt)}</td>
                  <td className="px-4 py-3 font-medium">{m.ingredientName}</td>
                  <td className="px-4 py-3 text-xs">{m.movementType.replace(/_/g, ' ')}</td>
                  <td className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${m.quantityDelta >= 0 ? 'text-[#1E6B3A]' : 'text-[#861319]'}`}>
                    {m.quantityDelta >= 0 ? '+' : ''}{m.quantityDelta}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#5C534A]">{m.referenceId} · {m.reason}</td>
                  <td className="px-4 py-3 text-xs">{m.actor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={!!editIng} onClose={() => setEditIng(null)} title="Ingredient Details">
        {editIng && (
          <form onSubmit={handleSaveIngredient} className="space-y-3 text-sm">
            <label className="block">
              <span className="font-medium">Name</span>
              <input required value={editIng.name} onChange={(e) => setEditIng({ ...editIng, name: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="font-medium">Category</span>
                <input value={editIng.category} onChange={(e) => setEditIng({ ...editIng, category: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20" />
              </label>
              <label className="block">
                <span className="font-medium">Unit</span>
                <input required value={editIng.unit} onChange={(e) => setEditIng({ ...editIng, unit: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20" />
              </label>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <label className="block">
                <span className="font-medium">Qty</span>
                <input type="number" step="0.1" value={editIng.quantity} onChange={(e) => setEditIng({ ...editIng, quantity: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 tabular-nums" />
              </label>
              <label className="block">
                <span className="font-medium">Min</span>
                <input type="number" step="0.1" value={editIng.minThreshold} onChange={(e) => setEditIng({ ...editIng, minThreshold: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 tabular-nums" />
              </label>
              <label className="block">
                <span className="font-medium">Unit Cost</span>
                <input type="number" value={editIng.unitCost} onChange={(e) => setEditIng({ ...editIng, unitCost: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 tabular-nums" />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="font-medium">Expiry Date</span>
                <input type="date" value={editIng.expiryDate} onChange={(e) => setEditIng({ ...editIng, expiryDate: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20" />
              </label>
              <label className="block">
                <span className="font-medium">Supplier</span>
                <input value={editIng.supplier} onChange={(e) => setEditIng({ ...editIng, supplier: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20" />
              </label>
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button type="button" onClick={() => setEditIng(null)} className="px-4 py-2 rounded-lg border border-[#242424]/20">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#861319] text-[#F8F0D9] font-semibold">Save</button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={!!stockModal} onClose={() => setStockModal(null)} title={stockModal ? `${stockModal.mode === 'PURCHASE' ? 'Restock' : 'Adjust Stock'}: ${stockModal.ing.name}` : 'Stock'}>
        {stockModal && (
          <form onSubmit={handleAdjust} className="space-y-4 text-sm">
            <p className="text-xs text-[#5C534A]">
              Current stock: <strong className="font-mono">{stockModal.ing.quantity} {stockModal.ing.unit}</strong>
            </p>
            <label className="block">
              <span className="font-medium">Quantity Change ({stockModal.ing.unit})</span>
              <input
                type="number"
                step="0.1"
                required
                value={delta}
                onChange={(e) => setDelta(Number(e.target.value) || 0)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 tabular-nums"
              />
            </label>
            <label className="block">
              <span className="font-medium">Reason / Reference</span>
              <input
                type="text"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={stockModal.mode === 'PURCHASE' ? 'Morning supplier delivery' : 'Stock count reconciliation'}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20"
              />
            </label>
            {stockModal.mode === 'PURCHASE' && (
              <label className="inline-flex items-center gap-2 text-xs text-[#5C534A]">
                <input type="checkbox" checked={recordExp} onChange={(e) => setRecordExp(e.target.checked)} />
                Also record estimated purchase expense ({formatIDR(Math.max(0, delta) * stockModal.ing.unitCost)}) to bookkeeping ledger
              </label>
            )}
            <div className="pt-2 flex justify-end gap-2">
              <button type="button" onClick={() => setStockModal(null)} className="px-4 py-2 rounded-lg border border-[#242424]/20">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#861319] text-[#F8F0D9] font-semibold">Apply</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
