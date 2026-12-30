import React, { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatIDR } from '../../lib/businessLogic';
import type { MenuItem, SpiceLevel } from '../../types';
import { Modal, PageHeader, StatusText } from '../../components/ui';

export function AdminMenu() {
  const { categories, menuItems, saveMenuItem, deleteMenuItem } = useApp();
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const openNew = () => {
    setEditing({
      id: `menu-${Date.now().toString(36)}`,
      categoryId: categories[0]?.id ?? 'cat-penyet',
      name: '',
      description: '',
      price: 25000,
      costEstimate: 10000,
      spiceLevel: 'Medium',
      available: true,
      featured: false,
      accentColor: '#861319',
      prepMinutes: 12,
      dishIcon: 'chicken',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    await saveMenuItem(editing);
    setModalOpen(false);
    setEditing(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Menu Management"
        description="Manage categories, prices, preparation estimates, and dish availability. AI agents cannot change prices."
        actions={
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#861319] text-[#F8F0D9] text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            Add Dish
          </button>
        }
      />

      <div className="bg-white rounded-xl border border-[#242424]/10 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-[#242424]/10 text-xs text-[#5C534A] bg-[#FAF9F6]">
            <tr>
              <th className="px-4 py-3 font-medium">Dish</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Spice</th>
              <th className="px-4 py-3 font-medium text-right">Price</th>
              <th className="px-4 py-3 font-medium text-right">Est. Cost</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#242424]/10">
            {menuItems.map((item) => {
              const cat = categories.find((c) => c.id === item.categoryId)?.name ?? '—';
              return (
                <tr key={item.id} className="hover:bg-[#FAF9F6]">
                  <td className="px-4 py-3 font-medium text-[#242424]">{item.name}</td>
                  <td className="px-4 py-3 text-[#5C534A]">{cat}</td>
                  <td className="px-4 py-3 text-[#5C534A]">{item.spiceLevel}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatIDR(item.price)}</td>
                  <td className="px-4 py-3 text-right text-[#5C534A] tabular-nums">{formatIDR(item.costEstimate)}</td>
                  <td className="px-4 py-3">
                    <StatusText status={item.available ? 'AVAILABLE' : 'UNAVAILABLE'} />
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing({ ...item });
                        setModalOpen(true);
                      }}
                      aria-label={`Edit ${item.name}`}
                      className="p-1.5 text-[#5C534A] hover:text-[#242424] mr-1"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMenuItem(item.id)}
                      aria-label={`Delete ${item.name}`}
                      className="p-1.5 text-[#5C534A] hover:text-[#861319]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Menu Item Details">
        {editing && (
          <form onSubmit={handleSave} className="space-y-4 text-sm">
            <label className="block">
              <span className="font-medium">Name</span>
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="font-medium">Category</span>
                <select
                  value={editing.categoryId}
                  onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="font-medium">Spice Level</span>
                <select
                  value={editing.spiceLevel}
                  onChange={(e) => setEditing({ ...editing, spiceLevel: e.target.value as SpiceLevel })}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 bg-white"
                >
                  {['None', 'Mild', 'Medium', 'Hot', 'Extra Hot'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="font-medium">Price (IDR)</span>
                <input
                  type="number"
                  min={0}
                  required
                  value={editing.price}
                  onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) || 0 })}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 tabular-nums"
                />
              </label>
              <label className="block">
                <span className="font-medium">Cost Estimate (IDR)</span>
                <input
                  type="number"
                  min={0}
                  value={editing.costEstimate}
                  onChange={(e) => setEditing({ ...editing, costEstimate: Number(e.target.value) || 0 })}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 tabular-nums"
                />
              </label>
            </div>
            <label className="block">
              <span className="font-medium">Description</span>
              <textarea
                rows={3}
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20"
              />
            </label>
            <div className="flex items-center gap-6">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editing.available}
                  onChange={(e) => setEditing({ ...editing, available: e.target.checked })}
                />
                Available
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editing.featured}
                  onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                />
                Featured on home
              </label>
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-[#242424]/20">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#861319] text-[#F8F0D9] font-semibold">
                Save Dish
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
