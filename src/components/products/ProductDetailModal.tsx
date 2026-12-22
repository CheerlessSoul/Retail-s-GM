import React, { useState } from 'react';
import { X, Plus, Trash2, Edit2, Check, Layers, Tag } from 'lucide-react';
import type { Product, ProductBatch } from '../../types';

interface ProductDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  batches: ProductBatch[];
  currency: string;
  onAddBatch: (
    productId: string,
    batchData: {
      batchNumber: string;
      expiryDate: string;
      mfgDate?: string;
      quantity: number;
      notes?: string;
    }
  ) => Promise<void>;
  onUpdateProduct: (product: Product) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  isOpen,
  onClose,
  product,
  batches,
  currency,
  onAddBatch,
  onUpdateProduct,
  onDeleteProduct,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [showAddBatch, setShowAddBatch] = useState(false);

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState('');
  const [barcode, setBarcode] = useState('');
  const [costPrice, setCostPrice] = useState(0);
  const [sellingPrice, setSellingPrice] = useState(0);
  const [minStockThreshold, setMinStockThreshold] = useState(5);

  const [newBatchNo, setNewBatchNo] = useState('');
  const [newExpiryDate, setNewExpiryDate] = useState('');
  const [newMfgDate, setNewMfgDate] = useState('');
  const [newQuantity, setNewQuantity] = useState(10);
  const [batchNotes, setBatchNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !product) return null;

  const startEdit = () => {
    setName(product.name);
    setBrand(product.brand);
    setCategory(product.category);
    setBarcode(product.barcode);
    setCostPrice(product.costPrice);
    setSellingPrice(product.sellingPrice);
    setMinStockThreshold(product.minStockThreshold);
    setIsEditing(true);
  };

  const saveEdit = async () => {
    if (!name.trim()) {
      alert('Product name cannot be empty.');
      return;
    }
    const cPrice = Number(costPrice) || 0;
    const sPrice = Number(sellingPrice) || 0;
    if (cPrice < 0 || sPrice < 0) {
      alert('Prices cannot be negative.');
      return;
    }
    try {
      setIsSubmitting(true);
      await onUpdateProduct({
        ...product,
        name: name.trim(),
        brand: brand.trim(),
        category,
        barcode: barcode.trim(),
        costPrice: cPrice,
        sellingPrice: sPrice,
        minStockThreshold: Math.max(1, Number(minStockThreshold) || 5),
        updatedAt: new Date().toISOString(),
      });
      setIsEditing(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddNewBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExpiryDate) return;
    try {
      setIsSubmitting(true);
      await onAddBatch(product.id, {
        batchNumber: newBatchNo.trim() || `B-${Date.now().toString().slice(-4)}`,
        expiryDate: newExpiryDate,
        mfgDate: newMfgDate || undefined,
        quantity: Number(newQuantity) || 1,
        notes: batchNotes.trim() || undefined,
      });
      setShowAddBatch(false);
      setNewBatchNo('');
      setNewExpiryDate('');
      setNewMfgDate('');
      setNewQuantity(10);
      setBatchNotes('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const getDaysRemaining = (expStr: string) => {
    const parts = expStr.split(/[-/]/).map(Number);
    const exp =
      parts.length === 3 && parts[0] > 1900
        ? new Date(parts[0], parts[1] - 1, parts[2])
        : new Date(expStr);
    exp.setHours(0, 0, 0, 0);
    return Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  };

  const profitMargin =
    product.sellingPrice > 0
      ? Math.round(((product.sellingPrice - (product.costPrice || 0)) / product.sellingPrice) * 100)
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/65 backdrop-blur-xs modal-backdrop"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#111A2E] rounded-t-3xl sm:rounded-2xl w-full max-w-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[92dvh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/50 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] dark:bg-[#2563EB]/20 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
              <Tag className="w-4.5 h-4.5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 truncate">
                {product.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {product.brand || 'General'} • {product.category}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {!isEditing && (
              <button
                type="button"
                onClick={startEdit}
                aria-label="Edit Product"
                className="touch-target flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
              >
                <Edit2 className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Are you sure you want to delete ${product.name}?`)) {
                  onDeleteProduct(product.id);
                  onClose();
                }
              }}
              aria-label="Delete Product"
              className="touch-target flex items-center justify-center rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="touch-target flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5 pb-safe">
          {isEditing ? (
            <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                Edit Product Info
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-1.5 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Brand</label>
                  <input
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-1.5 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Barcode</label>
                  <input
                    type="text"
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-1.5 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-1.5 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value="Grocery">Grocery</option>
                    <option value="Dairy">Dairy</option>
                    <option value="Medicines">Medicines</option>
                    <option value="Snacks">Snacks</option>
                    <option value="Beverages">Beverages</option>
                    <option value="Personal Care">Personal Care</option>
                    <option value="General Store">General Store</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Cost Price ({currency})
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={costPrice}
                    onChange={(e) => setCostPrice(parseFloat(e.target.value) || 0)}
                    className="w-full min-h-[42px] px-3 py-1.5 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Selling Price ({currency})
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(parseFloat(e.target.value) || 0)}
                    className="w-full min-h-[42px] px-3 py-1.5 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:flex sm:justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="min-h-[40px] px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-200 dark:bg-slate-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveEdit}
                  disabled={isSubmitting}
                  className="min-h-[40px] px-4 py-1.5 text-xs font-bold bg-brand-600 text-white rounded-xl hover:bg-brand-700 flex items-center justify-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Save Changes</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
              <div className="p-3.5 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-[11px] text-slate-500 block">Total Stock</span>
                <span className="text-lg font-extrabold text-slate-900 dark:text-slate-100 num-tabular">
                  {product.currentStock} {product.unit}
                </span>
              </div>
              <div className="p-3.5 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-[11px] text-slate-500 block">Cost Price</span>
                <span className="text-lg font-extrabold text-slate-900 dark:text-slate-100 num-tabular">
                  {currency}{product.costPrice.toFixed(0)}
                </span>
              </div>
              <div className="p-3.5 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-[11px] text-slate-500 block">Selling Price</span>
                <span className="text-lg font-extrabold text-[#2563EB] dark:text-[#60A5FA] num-tabular">
                  {currency}{product.sellingPrice.toFixed(0)}
                </span>
              </div>
              <div className="p-3.5 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-[11px] text-slate-500 block">Profit Margin</span>
                <span className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 num-tabular">
                  {profitMargin}%
                </span>
              </div>
            </div>
          )}

          {/* Batches Header */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  Batches &amp; Expiry ({batches.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddBatch(!showAddBatch)}
                className="min-h-[38px] px-3 py-1.5 text-xs font-bold text-white bg-[#2563EB] hover:bg-blue-700 rounded-xl flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Batch</span>
              </button>
            </div>

            {showAddBatch && (
              <form
                onSubmit={handleAddNewBatch}
                className="p-4 bg-[#EFF6FF]/60 dark:bg-[#2563EB]/10 border border-blue-200 dark:border-blue-800/60 rounded-2xl space-y-3"
              >
                <h4 className="text-xs font-bold text-[#2563EB] dark:text-[#60A5FA]">
                  Restock New Batch
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                      Batch No
                    </label>
                    <input
                      type="text"
                      required
                      value={newBatchNo}
                      onChange={(e) => setNewBatchNo(e.target.value)}
                      placeholder="B-092"
                      className="w-full min-h-[42px] px-3 py-1.5 text-base sm:text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                      Expiry Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={newExpiryDate}
                      onChange={(e) => setNewExpiryDate(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-1.5 text-base sm:text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={newQuantity}
                      onChange={(e) => setNewQuantity(parseInt(e.target.value, 10) || 1)}
                      className="w-full min-h-[42px] px-3 py-1.5 text-base sm:text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-300 mb-1">
                      MFG Date
                    </label>
                    <input
                      type="date"
                      value={newMfgDate}
                      onChange={(e) => setNewMfgDate(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-1.5 text-base sm:text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddBatch(false)}
                    className="px-3 py-1.5 text-xs text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="min-h-[38px] px-4 py-1.5 text-xs bg-brand-600 text-white rounded-xl hover:bg-brand-700 font-bold"
                  >
                    Save Batch
                  </button>
                </div>
              </form>
            )}

            {/* Mobile Batch Cards */}
            <div className="sm:hidden space-y-2">
              {batches.map((batch) => {
                const days = getDaysRemaining(batch.expiryDate);
                const isExpired = days <= 0;
                const isUrgent = days > 0 && days <= 7;
                return (
                  <div
                    key={batch.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-mono font-bold text-slate-900 dark:text-slate-100">
                        {batch.batchNumber}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Exp: {batch.expiryDate} • Qty: {batch.quantity}
                      </div>
                    </div>
                    {isExpired ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700">
                        Expired
                      </span>
                    ) : isUrgent ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700">
                        {days}d left
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {days}d left
                      </span>
                    )}
                  </div>
                );
              })}
              {batches.length === 0 && (
                <div className="text-center py-6 text-xs text-slate-400">
                  No batch data available
                </div>
              )}
            </div>

            {/* Desktop Batch Table */}
            <div className="hidden sm:block border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-3 py-2.5">Batch</th>
                    <th className="px-3 py-2.5">Expiry Date</th>
                    <th className="px-3 py-2.5">Days Left</th>
                    <th className="px-3 py-2.5">Quantity</th>
                    <th className="px-3 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {batches.map((batch) => {
                    const days = getDaysRemaining(batch.expiryDate);
                    const isExpired = days <= 0;
                    const isUrgent = days > 0 && days <= 7;
                    const isUpcoming = days > 7 && days <= 30;
                    return (
                      <tr key={batch.id}>
                        <td className="px-3 py-2.5 font-mono font-semibold text-slate-800 dark:text-slate-200">
                          {batch.batchNumber}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600 dark:text-slate-400 num-tabular">
                          {batch.expiryDate}
                        </td>
                        <td className="px-3 py-2.5 num-tabular">
                          {isExpired ? (
                            <span className="font-bold text-red-600">Expired ({Math.abs(days)}d)</span>
                          ) : isUrgent ? (
                            <span className="font-bold text-amber-600">{days}d left</span>
                          ) : isUpcoming ? (
                            <span className="font-semibold text-[#2563EB]">{days}d left</span>
                          ) : (
                            <span className="text-slate-600 dark:text-slate-400">{days}d left</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 font-bold num-tabular">{batch.quantity}</td>
                        <td className="px-3 py-2.5">
                          {isExpired ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700">
                              Expired
                            </span>
                          ) : isUrgent ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700">
                              Urgent
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              OK
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {batches.length === 0 && (
                    <tr>
                      <td colSpan={5} className="text-center py-6 text-slate-400">
                        No batch data available
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
