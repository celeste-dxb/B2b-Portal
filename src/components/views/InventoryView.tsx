import React, { useState } from 'react';
import { Package, Plus, X } from 'lucide-react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import { InventoryItem } from '../../types';

export const InventoryView: React.FC = () => {
  const { inventory, adjustStock, addInventoryItem } = useCeleste();
  const { notifySuccess, notifyInfo } = useNotification();

  const [selectedVessel, setSelectedVessel] = useState<string>('All Vessels');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [category, setCategory] = useState<InventoryItem['category']>('Beverages');
  const [assignedVessel, setAssignedVessel] = useState<InventoryItem['assignedVesselOrBase']>('All Vessels');
  const [currentStock, setCurrentStock] = useState(50);
  const [minThreshold, setMinThreshold] = useState(20);
  const [unit, setUnit] = useState<InventoryItem['unit']>('Cartons');
  const [costPerUnitAED, setCostPerUnitAED] = useState(35);

  const vessels = [
    'All Vessels',
    'Lotus Dinner Megayacht',
    '64ft Sunseeker Yacht',
    '88ft Superyacht',
    'Central Marina Store'
  ];

  const categories = [
    'All',
    'Beverages',
    'Catering & Snacks',
    'Safety & Marine Gear',
    'Disposables & Cleaning',
    'Vessel Fuel & LPG'
  ];

  const filtered = inventory.filter((item) => {
    if (selectedVessel !== 'All Vessels' && item.assignedVesselOrBase !== selectedVessel && item.assignedVesselOrBase !== 'All Vessels') {
      return false;
    }
    if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
    if (searchTerm.trim() && !item.name.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    return true;
  });

  const totalValueAED = inventory.reduce((sum, item) => sum + item.currentStock * item.costPerUnitAED, 0);
  const lowStockCount = inventory.filter((i) => i.status !== 'Optimal').length;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    addInventoryItem({
      id: `inv-${Date.now()}`,
      name,
      category,
      assignedVesselOrBase: assignedVessel,
      currentStock,
      minThreshold,
      unit,
      costPerUnitAED,
      lastRestocked: new Date().toISOString().split('T')[0],
      status: currentStock <= minThreshold ? 'Low Stock' : 'Optimal'
    });

    setIsAddModalOpen(false);
    notifySuccess(`Added "${name.trim()}" (${currentStock} ${unit}) to inventory.`);
    setName('');
  };

  const optimalCount = inventory.filter((i) => i.status === 'Optimal').length;

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 p-5 rounded-[12px]">
        <div>
          <span className="text-xs font-semibold text-[#00388f] block mb-1">
            Fleet Provisioning & Supplies
          </span>
          <h1 className="text-xl sm:text-2xl font-display font-bold text-slate-900 tracking-tight">
            Cruise & Luxury Yacht Inventory
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Tracking mineral water, soft drinks, juices, BBQ meats, sparkling champagne, and SOLAS safety gear across the fleet.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="px-4 py-2 text-xs font-semibold text-white bg-[#00388f] hover:bg-[#002a6e] rounded-[8px] transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" strokeWidth={1.75} />
          <span>Add Supply Item</span>
        </button>
      </div>

      {/* Hairline KPI Summary Bar */}
      <div className="bg-white border border-slate-200 rounded-[12px] p-4 grid grid-cols-2 lg:grid-cols-4 gap-4 divide-y sm:divide-y-0 lg:divide-x divide-slate-200 text-xs">
        <div className="pt-2 sm:pt-0 lg:pr-4 space-y-0.5">
          <span className="text-slate-500 block">Tracked SKUs</span>
          <span className="text-lg font-bold text-slate-900 font-mono tabular-nums block">
            {inventory.length} Items
          </span>
        </div>
        <div className="pt-2 sm:pt-0 lg:px-4 space-y-0.5">
          <span className="text-slate-500 block">Stock Valuation</span>
          <span className="text-lg font-bold text-[#00388f] font-mono tabular-nums block">
            AED {totalValueAED.toLocaleString()}
          </span>
        </div>
        <div className="pt-2 lg:pt-0 lg:px-4 space-y-0.5">
          <span className="text-slate-500 block">Optimal Stock Items</span>
          <span className="text-lg font-bold text-emerald-700 font-mono tabular-nums block">
            {optimalCount} Nominal
          </span>
        </div>
        <div className="pt-2 lg:pt-0 lg:pl-4 space-y-0.5">
          <span className="text-slate-500 block">Low / Critical Alerts</span>
          <span
            className={`text-lg font-bold font-mono tabular-nums block ${
              lowStockCount > 0 ? 'text-amber-700' : 'text-slate-700'
            }`}
          >
            {lowStockCount} Alert{lowStockCount === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {/* Filter and Vessel Select Ribbon */}
      <div className="bg-white border border-slate-200 p-4 rounded-[12px] space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Vessel Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <span className="text-slate-500 font-medium mr-1">Vessel:</span>
            {vessels.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setSelectedVessel(v)}
                className={`px-3 py-1.5 rounded-[8px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  selectedVessel === v
                    ? 'bg-[#00388f] text-white'
                    : 'bg-[#f4f5f8] text-slate-700 hover:bg-slate-200/70 border border-slate-200'
                }`}
              >
                {v}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="w-full sm:w-64">
            <input
              type="text"
              placeholder="Search water, drinks, BBQ, safety..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[#f4f5f8] border border-slate-200 px-3 py-1.5 rounded-[8px] text-slate-900 outline-none placeholder-slate-400 focus:border-[#00388f] focus:bg-white transition-colors"
            />
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 pt-2.5 border-t border-slate-200 overflow-x-auto">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setSelectedCategory(c)}
              className={`px-2.5 py-1 rounded-[6px] text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory === c
                  ? 'bg-[#e8f0fe] text-[#00388f] border border-[#c2d7fa]'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-white border border-slate-200 rounded-[12px] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-3">
            <Package className="w-6 h-6 text-slate-400 mx-auto" strokeWidth={1.75} />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-800">No inventory supplies match your filter</p>
              <p className="text-xs text-slate-500">
                Reset vessel, category, or search filters to view all tracked provisions.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedVessel('All Vessels');
                setSelectedCategory('All');
                setSearchTerm('');
              }}
              className="px-3.5 py-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-xs font-semibold text-[#00388f] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#f4f5f8] text-[11px] font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Item Name / Supply</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4">Vessel Location</th>
                  <th className="py-2.5 px-4 text-center">Current Stock</th>
                  <th className="py-2.5 px-4 text-center">Min Threshold</th>
                  <th className="py-2.5 px-4">Unit Cost</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Quick Stock Adjustment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-sans">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-[#f4f5f8]/60 transition-colors">
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-900 text-xs sm:text-sm block">{item.name}</span>
                      <span className="text-[11px] text-slate-500 font-mono">ID: {item.id}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-slate-700 font-medium text-xs">
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700">
                      {item.assignedVesselOrBase}
                    </td>
                    <td className="py-3 px-4 text-center font-mono tabular-nums">
                      <span className="text-sm font-bold text-slate-900">{item.currentStock}</span>
                      <span className="text-[11px] text-slate-500 block">{item.unit}</span>
                    </td>
                    <td className="py-3 px-4 text-center font-mono tabular-nums text-slate-500">
                      {item.minThreshold} {item.unit}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums font-semibold text-slate-900">
                      AED {item.costPerUnitAED}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[11px] font-medium px-2 py-0.5 rounded-[6px] border ${
                          item.status === 'Optimal'
                            ? 'bg-[#edf7ed] text-[#1e4620] border-[#cce8cd]'
                            : item.status === 'Low Stock'
                            ? 'bg-[#fff8e6] text-[#5f3b07] border-[#fde2a4]'
                            : 'bg-[#fdeded] text-[#5f2120] border-[#f8c4c4]'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            adjustStock(item.id, -1);
                            notifyInfo(`Adjusted ${item.name} (-1 ${item.unit}).`);
                          }}
                          className="w-7 h-7 bg-[#f4f5f8] hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-[6px] flex items-center justify-center font-medium font-mono tabular-nums transition-colors cursor-pointer"
                        >
                          -1
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            adjustStock(item.id, 1);
                            notifyInfo(`Adjusted ${item.name} (+1 ${item.unit}).`);
                          }}
                          className="w-7 h-7 bg-[#f4f5f8] hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-[6px] flex items-center justify-center font-medium font-mono tabular-nums transition-colors cursor-pointer"
                        >
                          +1
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            adjustStock(item.id, 10);
                            notifySuccess(`Restocked ${item.name} (+10 ${item.unit}).`);
                          }}
                          className="px-2.5 py-1 bg-[#e8f0fe] hover:bg-blue-100 text-[#00388f] border border-[#c2d7fa] rounded-[6px] font-semibold font-mono text-[11px] transition-colors cursor-pointer"
                        >
                          +10 Restock
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Supply Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/45 flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
          <div className="relative bg-white border border-slate-200 text-slate-900 w-full max-w-md rounded-[12px] p-6">
            <div className="flex items-center justify-between mb-4 border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold font-sans text-slate-900">Add Cruise or Yacht Supply Item</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Item / Supply Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Masafi Mineral Water 500ml"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-[8px] p-2 text-slate-900 outline-none focus:border-[#00388f]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] p-2 text-slate-900 outline-none focus:border-[#00388f]"
                  >
                    <option value="Beverages">Beverages</option>
                    <option value="Catering & Snacks">Catering & Snacks</option>
                    <option value="Safety & Marine Gear">Safety & Marine Gear</option>
                    <option value="Disposables & Cleaning">Disposables & Cleaning</option>
                    <option value="Vessel Fuel & LPG">Vessel Fuel & LPG</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Assigned Vessel / Store</label>
                  <select
                    value={assignedVessel}
                    onChange={(e) => setAssignedVessel(e.target.value as any)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] p-2 text-slate-900 outline-none focus:border-[#00388f]"
                  >
                    <option value="All Vessels">All Vessels</option>
                    <option value="Lotus Dinner Megayacht">Lotus Dinner Megayacht</option>
                    <option value="64ft Sunseeker Yacht">64ft Sunseeker Yacht</option>
                    <option value="88ft Superyacht">88ft Superyacht</option>
                    <option value="Central Marina Store">Central Marina Store</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Stock Qty</label>
                  <input
                    type="number"
                    min={0}
                    value={currentStock}
                    onChange={(e) => setCurrentStock(Number(e.target.value))}
                    className="w-full bg-white border border-slate-200 rounded-[8px] p-1.5 text-slate-900 font-mono focus:border-[#00388f] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Min Threshold</label>
                  <input
                    type="number"
                    min={0}
                    value={minThreshold}
                    onChange={(e) => setMinThreshold(Number(e.target.value))}
                    className="w-full bg-white border border-slate-200 rounded-[8px] p-1.5 text-slate-900 font-mono focus:border-[#00388f] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Unit</label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as any)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] p-1.5 text-slate-900 focus:border-[#00388f] outline-none"
                  >
                    <option value="Cartons">Cartons</option>
                    <option value="Units">Units</option>
                    <option value="Bottles">Bottles</option>
                    <option value="Packs">Packs</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Cost Per Unit (AED)</label>
                <input
                  type="number"
                  min={1}
                  value={costPerUnitAED}
                  onChange={(e) => setCostPerUnitAED(Number(e.target.value))}
                  className="w-full bg-white border border-slate-200 rounded-[8px] p-2 text-slate-900 font-mono outline-none focus:border-[#00388f]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-3 py-1.5 text-slate-500 hover:text-slate-800 rounded-[8px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-semibold text-white bg-[#00388f] hover:bg-[#002a6e] rounded-[8px] cursor-pointer"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
