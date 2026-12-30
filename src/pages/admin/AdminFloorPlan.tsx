import React, { useRef, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { RestaurantTable, TableStatus, TableZone } from '../../types';
import { PageHeader } from '../../components/ui';

export function AdminFloorPlan() {
  const { tables, layoutMeta, saveFloorPlan } = useApp();
  const [draft, setDraft] = useState<RestaurantTable[]>(tables);
  const [layoutName, setLayoutName] = useState(layoutMeta.name);
  const [selectedId, setSelectedId] = useState<string | null>(tables[0]?.id ?? null);
  const dragRef = useRef<{ id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);

  const selected = draft.find((t) => t.id === selectedId) ?? null;

  const updateTable = (id: string, patch: Partial<RestaurantTable>) => {
    setDraft((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const addTable = () => {
    const num = draft.length + 1;
    const newTbl: RestaurantTable = {
      id: `tbl-${Date.now().toString(36)}`,
      label: `T${num}`,
      zone: 'Main Hall',
      capacity: 4,
      shape: 'rect',
      x: 180,
      y: 120,
      width: 108,
      height: 80,
      status: 'available',
    };
    setDraft((prev) => [...prev, newTbl]);
    setSelectedId(newTbl.id);
  };

  const removeTable = (id: string) => {
    setDraft((prev) => prev.filter((t) => t.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const handlePointerDown = (e: React.PointerEvent, tbl: RestaurantTable) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setSelectedId(tbl.id);
    dragRef.current = {
      id: tbl.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: tbl.x,
      origY: tbl.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const nextX = Math.max(10, Math.min(600, Math.round(d.origX + (e.clientX - d.startX))));
    const nextY = Math.max(30, Math.min(410, Math.round(d.origY + (e.clientY - d.startY))));
    updateTable(d.id, { x: nextX, y: nextY });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Floor Plan Editor"
        description={
          layoutMeta.isSample
            ? 'Starting from a clearly labeled sample floor plan. Drag tables to arrange, edit capacities or statuses, then click Save Layout.'
            : `Custom saved layout: ${layoutMeta.name}`
        }
        actions={
          <>
            <button
              type="button"
              onClick={addTable}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#242424]/20 bg-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4" />
              Add Table
            </button>
            <button
              type="button"
              onClick={() => saveFloorPlan(draft, layoutName)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#861319] text-[#F8F0D9] text-xs font-semibold"
            >
              <Save className="w-4 h-4" />
              Save Layout
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 bg-white rounded-xl border border-[#242424]/10 p-5 space-y-3 overflow-x-auto">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              value={layoutName}
              onChange={(e) => setLayoutName(e.target.value)}
              aria-label="Floor plan layout name"
              className="px-3 py-1.5 rounded-lg border border-[#242424]/20 text-sm font-medium w-72"
            />
            <div className="flex flex-wrap gap-3 text-xs text-[#5C534A]">
              <span>Available (White)</span>
              <span>· Reserved (Amber)</span>
              <span>· Occupied (Blue)</span>
              <span>· Unavailable (Gray)</span>
            </div>
          </div>

          <div
            className="relative w-[680px] h-[490px] rounded-xl border border-[#242424]/15 bg-[#FBF7EC]"
            style={{
              backgroundImage:
                'radial-gradient(rgba(36,36,36,0.12) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
          >
            {draft.map((tbl) => {
              const isSelected = tbl.id === selectedId;
              const statusStyle: Record<TableStatus, string> = {
                available: 'bg-white border-[#242424]/30 text-[#242424]',
                reserved: 'bg-[#FDF1D6] border-[#D9A441] text-[#7A5000]',
                occupied: 'bg-[#E6EFF8] border-[#1D4E89] text-[#1D4E89]',
                unavailable: 'bg-[#E5E2DC] border-[#242424]/20 text-[#5C534A]',
              };
              return (
                <button
                  key={tbl.id}
                  type="button"
                  onPointerDown={(e) => handlePointerDown(e, tbl)}
                  aria-label={`Table ${tbl.label}, ${tbl.capacity} seats, ${tbl.status}`}
                  style={{
                    left: tbl.x,
                    top: tbl.y,
                    width: tbl.width,
                    height: tbl.height,
                  }}
                  className={`absolute border-2 flex flex-col items-center justify-center cursor-grab active:cursor-grabbing select-none ${
                    tbl.shape === 'round' ? 'rounded-full' : 'rounded-xl'
                  } ${statusStyle[tbl.status]} ${isSelected ? 'ring-2 ring-[#861319] ring-offset-2' : ''}`}
                >
                  <span className="text-sm font-semibold">{tbl.label}</span>
                  <span className="text-[10px] tabular-nums">{tbl.capacity} seats</span>
                </button>
              );
            })}
          </div>
        </div>

        <aside className="xl:col-span-4 bg-white rounded-xl border border-[#242424]/10 p-5 space-y-4">
          <h2 className="font-display text-lg font-semibold">Table Properties</h2>
          {!selected ? (
            <p className="text-sm text-[#5C534A]">Select a table on the canvas to move, resize, or edit its capacity and state.</p>
          ) : (
            <div className="space-y-3 text-sm">
              <label className="block">
                <span className="font-medium">Label</span>
                <input
                  type="text"
                  value={selected.label}
                  onChange={(e) => updateTable(selected.id, { label: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="font-medium">Zone</span>
                  <select
                    value={selected.zone}
                    onChange={(e) => updateTable(selected.id, { zone: e.target.value as TableZone })}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 bg-white"
                  >
                    {['Window', 'Main Hall', 'Family Booth', 'Terrace'].map((z) => (
                      <option key={z} value={z}>{z}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="font-medium">Capacity</span>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={selected.capacity}
                    onChange={(e) => updateTable(selected.id, { capacity: Math.max(1, Number(e.target.value) || 1) })}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 tabular-nums"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="font-medium">Status</span>
                  <select
                    value={selected.status}
                    onChange={(e) => updateTable(selected.id, { status: e.target.value as TableStatus })}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 bg-white"
                  >
                    {['available', 'reserved', 'occupied', 'unavailable'].map((s) => (
                      <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="font-medium">Shape</span>
                  <select
                    value={selected.shape}
                    onChange={(e) => updateTable(selected.id, { shape: e.target.value as 'rect' | 'round' })}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 bg-white"
                  >
                    <option value="rect">Rectangle</option>
                    <option value="round">Round</option>
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="font-medium">Width (px)</span>
                  <input
                    type="number"
                    min={56}
                    max={240}
                    value={selected.width}
                    onChange={(e) => updateTable(selected.id, { width: Math.max(56, Math.min(240, Number(e.target.value) || 80)) })}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 tabular-nums"
                  />
                </label>
                <label className="block">
                  <span className="font-medium">Height (px)</span>
                  <input
                    type="number"
                    min={56}
                    max={180}
                    value={selected.height}
                    onChange={(e) => updateTable(selected.id, { height: Math.max(56, Math.min(180, Number(e.target.value) || 80)) })}
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-[#242424]/20 tabular-nums"
                  />
                </label>
              </div>
              <button
                type="button"
                onClick={() => removeTable(selected.id)}
                className="w-full py-2 rounded-lg border border-[#861319]/30 text-[#861319] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#861319]/5"
              >
                <Trash2 className="w-4 h-4" />
                Remove Table
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
