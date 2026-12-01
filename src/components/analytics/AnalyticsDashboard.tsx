import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  DollarSign,
  Award,
  BarChart3,
  PieChart,
  Boxes,
  Download,
  CheckCircle2,
  Receipt,
  Upload,
  Barcode,
} from 'lucide-react';
import {
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart as RechartsPie,
  Pie,
  Cell,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import type { SaleTransaction, Product, ProductBatch } from '../../types';
import { useLanguage } from '../../i18n/LanguageContext';
import { AiBusinessAdvisor } from './AiBusinessAdvisor';

interface AnalyticsDashboardProps {
  sales: SaleTransaction[];
  products: Product[];
  batches: ProductBatch[];
  currency: string;
  onOpenImportSoldSheet?: () => void;
  onOpenScannerHub?: () => void;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  sales,
  products,
  batches,
  currency,
  onOpenImportSoldSheet,
  onOpenScannerHub,
}) => {
  const { strings } = useLanguage();
  const [timeRange, setTimeRange] = useState<'today' | '7days' | 'month' | 'all'>('today');

  const filteredSales = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    return sales.filter((s) => {
      const saleDate = new Date(s.timestamp);
      if (timeRange === 'today') return saleDate >= startOfToday;
      if (timeRange === '7days') {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        sevenDaysAgo.setHours(0, 0, 0, 0);
        return saleDate >= sevenDaysAgo;
      }
      if (timeRange === 'month') {
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        return saleDate >= startOfMonth;
      }
      return true;
    });
  }, [sales, timeRange]);

  const totalSalesRevenue = filteredSales.reduce((acc, s) => acc + s.totalAmount, 0);
  const totalCostExpenses = filteredSales.reduce((acc, s) => acc + s.totalCost, 0);
  const totalEstimatedProfit = filteredSales.reduce((acc, s) => acc + s.totalProfit, 0);
  const totalOrders = filteredSales.length;
  const avgOrderValue = totalOrders > 0 ? totalSalesRevenue / totalOrders : 0;
  const profitMarginPercent =
    totalSalesRevenue > 0 ? Math.round((totalEstimatedProfit / totalSalesRevenue) * 100) : 0;

  const todayMetrics = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todaySales = sales.filter((s) => new Date(s.timestamp) >= startOfToday);
    const revenue = todaySales.reduce((acc, s) => acc + s.totalAmount, 0);
    const profit = todaySales.reduce((acc, s) => acc + s.totalProfit, 0);
    const bills = todaySales.length;
    return { revenue, profit, bills };
  }, [sales]);

  const { totalInventoryValue, totalStockUnits } = useMemo(() => {
    let value = 0;
    let units = 0;
    batches.forEach((b) => {
      if (b.quantity <= 0 || b.status === 'disposed') return;
      const p = products.find((prod) => prod.id === b.productId);
      if (p) value += p.sellingPrice * b.quantity;
      units += b.quantity;
    });
    return { totalInventoryValue: value, totalStockUnits: units };
  }, [batches, products]);

  const bestSellers = useMemo(() => {
    const map: Record<string, { name: string; quantity: number; revenue: number; profit: number }> = {};

    filteredSales.forEach((sale) => {
      sale.items.forEach((item) => {
        if (!map[item.productId]) {
          map[item.productId] = {
            name: item.productName,
            quantity: 0,
            revenue: 0,
            profit: 0,
          };
        }
        map[item.productId].quantity += item.quantity;
        map[item.productId].revenue += item.totalPrice;
        map[item.productId].profit += item.profit;
      });
    });

    return Object.values(map)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);
  }, [filteredSales]);

  const trendData = useMemo(() => {
    const dateMap: Record<
      string,
      { date: string; displayDate: string; revenue: number; profit: number; cost: number }
    > = {};

    filteredSales.forEach((sale) => {
      const d = new Date(sale.timestamp);
      const key = d.toISOString().split('T')[0];
      const displayDate = d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });

      if (!dateMap[key]) {
        dateMap[key] = { date: key, displayDate, revenue: 0, profit: 0, cost: 0 };
      }
      dateMap[key].revenue += sale.totalAmount;
      dateMap[key].profit += sale.totalProfit;
      dateMap[key].cost += sale.totalCost;
    });

    return Object.values(dateMap).sort((a, b) => a.date.localeCompare(b.date));
  }, [filteredSales]);

  const categoryData = useMemo(() => {
    const catMap: Record<string, number> = {};

    filteredSales.forEach((sale) => {
      sale.items.forEach((item) => {
        const prod = products.find((p) => p.id === item.productId);
        const cat = prod?.category || 'General';
        catMap[cat] = (catMap[cat] || 0) + item.totalPrice;
      });
    });

    const colors = ['#047857', '#10B981', '#0EA5E9', '#F59E0B', '#64748B', '#3B82F6'];
    return Object.entries(catMap).map(([name, value], i) => ({
      name,
      value,
      color: colors[i % colors.length],
    }));
  }, [filteredSales, products]);

  const handleExportSalesCsv = () => {
    if (filteredSales.length === 0) return;
    const headers = [
      'Sale ID',
      'Date & Time',
      'Receipt #',
      'Customer Name',
      'Payment Method',
      'Items Count',
      'Total Sales Amount',
      'Cost of Goods',
      'Estimated Profit',
    ];
    const rows = filteredSales.map((s) => [
      `"${s.id}"`,
      `"${new Date(s.timestamp).toLocaleString('en-IN')}"`,
      `"${s.receiptNumber}"`,
      `"${s.customerName || 'Walk-in'}"`,
      `"${s.paymentMethod.toUpperCase()}"`,
      s.items.reduce((acc, i) => acc + i.quantity, 0),
      s.totalAmount.toFixed(2),
      s.totalCost.toFixed(2),
      s.totalProfit.toFixed(2),
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `retails_gm_sales_report_${timeRange}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const getTimeRangeLabel = () => {
    switch (timeRange) {
      case 'today':
        return strings.analytics.rangeToday;
      case '7days':
        return strings.analytics.range7days;
      case 'month':
        return strings.analytics.rangeMonth;
      case 'all':
        return strings.analytics.rangeAll;
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. Structured Header, Timeframe Bar & Quick Sync Actions */}
      <div className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
              {strings.analytics.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {strings.analytics.subtitle}
            </p>
          </div>

          {/* Balanced Segmented Time Period Switcher */}
          <div
            role="tablist"
            aria-label="Analytics Time Range"
            className="grid grid-cols-4 sm:inline-flex items-center gap-1 bg-slate-200/70 dark:bg-slate-800 p-1 rounded-xl shrink-0"
          >
            {[
              { id: 'today', label: strings.analytics.rangeToday },
              { id: '7days', label: strings.analytics.range7days },
              { id: 'month', label: strings.analytics.rangeMonth },
              { id: 'all', label: strings.analytics.rangeAll },
            ].map((tab) => {
              const active = timeRange === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTimeRange(tab.id as typeof timeRange)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                    active
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean Action Strip for Bulk Sales Sheet, Scanner Hub & CSV Export */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          {onOpenImportSoldSheet && (
            <button
              type="button"
              onClick={onOpenImportSoldSheet}
              className="col-span-2 sm:col-span-1 min-h-[42px] flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-xs transition-colors"
            >
              <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{strings.analytics.importSoldSheet || 'Drop Sold Sheet'}</span>
            </button>
          )}

          {onOpenScannerHub && (
            <button
              type="button"
              onClick={onOpenScannerHub}
              className="min-h-[42px] flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131b24] text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50"
            >
              <Barcode className="w-4 h-4 text-brand-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span className="truncate">{strings.analytics.connectScanner || 'Scanner Sync'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExportSalesCsv}
            disabled={filteredSales.length === 0}
            className="min-h-[42px] flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131b24] text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4 text-brand-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span className="truncate">{strings.analytics.exportCsv}</span>
          </button>
        </div>
      </div>

      {/* 2. Today's High-Contrast Ledger Hero Card */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-brand-700 to-brand-950 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5 text-emerald-200" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-extrabold tracking-tight">
                {strings.analytics.todaySummaryTitle}
              </h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-100 border border-emerald-400/30">
                {strings.analytics.liveCounter}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-emerald-100/90 mt-1 leading-relaxed">
              {todayMetrics.revenue > 0 ? (
                <>
                  {strings.analytics.todaySummarySales}
                  <strong className="font-extrabold text-white num-tabular">
                    {currency}{todayMetrics.revenue.toFixed(0)}
                  </strong>
                  {strings.analytics.todaySummaryProfit}
                  <strong className="font-extrabold text-emerald-300 num-tabular">
                    +{currency}{todayMetrics.profit.toFixed(0)}
                  </strong>
                  {strings.analytics.todaySummaryBills.replace('{bills}', String(todayMetrics.bills))}
                </>
              ) : (
                <>{strings.analytics.todaySummaryEmpty}</>
              )}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 shrink-0">
          <div className="px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-center">
            <div className="text-[10px] text-emerald-100 font-medium">
              {strings.analytics.todaySalesPill}
            </div>
            <div className="text-sm sm:text-base font-extrabold num-tabular mt-0.5">
              {currency}{todayMetrics.revenue.toFixed(0)}
            </div>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 text-center shadow-xs">
            <div className="text-[10px] font-bold opacity-80">
              {strings.analytics.todayProfitPill}
            </div>
            <div className="text-sm sm:text-base font-extrabold num-tabular mt-0.5">
              +{currency}{todayMetrics.profit.toFixed(0)}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Four Financial KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="app-card p-3.5 sm:p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                {strings.analytics.cardTotalSales}
              </span>
              <DollarSign className="w-4 h-4 text-brand-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 num-tabular">
              {currency}{totalSalesRevenue.toFixed(0)}
            </div>
          </div>
          <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 flex items-center justify-between gap-1">
            <span className="truncate">{getTimeRangeLabel()}</span>
            <span className="font-bold text-slate-700 dark:text-slate-300 shrink-0 num-tabular">
              {strings.analytics.fromBills.replace('{orders}', String(totalOrders))}
            </span>
          </div>
        </div>

        <div className="app-card p-3.5 sm:p-4 flex flex-col justify-between border-emerald-200 dark:border-emerald-900/70">
          <div>
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-brand-700 dark:text-emerald-400 truncate">
                {strings.analytics.cardNetProfit}
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 shrink-0 num-tabular">
                {profitMarginPercent}%
              </span>
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1 num-tabular">
              +{currency}{totalEstimatedProfit.toFixed(0)}
            </div>
          </div>
          <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-emerald-700 dark:text-emerald-400 flex items-center justify-between gap-1">
            <span className="truncate">{strings.analytics.cardNetProfitSub}</span>
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </div>
        </div>

        <div className="app-card p-3.5 sm:p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                {strings.analytics.cardTotalBills}
              </span>
              <Receipt className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 num-tabular">
              {totalOrders}{' '}
              <span className="text-xs font-medium text-slate-500">
                {strings.analytics.receiptsUnit}
              </span>
            </div>
          </div>
          <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 flex items-center justify-between gap-1">
            <span className="truncate">{strings.analytics.avgBillSize}</span>
            <span className="font-bold text-slate-800 dark:text-slate-200 shrink-0 num-tabular">
              {currency}{avgOrderValue.toFixed(0)}
            </span>
          </div>
        </div>

        <div className="app-card p-3.5 sm:p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                {strings.analytics.cardShelfStock}
              </span>
              <Boxes className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 num-tabular">
              {currency}{totalInventoryValue.toFixed(0)}
            </div>
          </div>
          <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 flex items-center justify-between gap-1">
            <span className="truncate">{strings.analytics.itemsOnCounter}</span>
            <span className="font-bold text-slate-800 dark:text-slate-200 shrink-0 num-tabular">
              {totalStockUnits} {strings.common.pieces}
            </span>
          </div>
        </div>
      </div>

      {/* 4. Smart Business Advisor */}
      <AiBusinessAdvisor products={products} batches={batches} sales={sales} currency={currency} />

      {/* 5. Wholesale Cost vs Net Profit Split */}
      <div className="app-card p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-brand-600 dark:text-emerald-400" aria-hidden="true" />
              <span>{strings.analytics.breakdownTitle}</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {strings.analytics.breakdownSub}
            </p>
          </div>
          <span className="text-xs font-bold text-brand-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800 self-start sm:self-auto num-tabular">
            {strings.analytics.profitMarginLabel} {profitMarginPercent}%
          </span>
        </div>

        {totalSalesRevenue > 0 ? (
          <div className="space-y-3">
            {/* Clean proportion bar without cramped text inside */}
            <div className="w-full h-3.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
              <div
                className="bg-slate-500 dark:bg-slate-600 h-full transition-all"
                style={{ width: `${Math.max(5, Math.min(95, 100 - profitMarginPercent))}%` }}
              />
              <div
                className="bg-brand-600 dark:bg-emerald-500 h-full transition-all"
                style={{ width: `${Math.max(5, Math.min(95, profitMarginPercent))}%` }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800">
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 font-semibold">
                  <span>{strings.analytics.wholesaleCostCard}</span>
                  <span className="num-tabular font-bold">{100 - profitMarginPercent}%</span>
                </div>
                <div className="text-lg font-extrabold text-slate-800 dark:text-slate-200 mt-1 num-tabular">
                  {currency}{totalCostExpenses.toFixed(0)}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">{strings.analytics.wholesaleCostSub}</div>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-800">
                <div className="flex items-center justify-between text-brand-800 dark:text-emerald-300 font-semibold">
                  <span>{strings.analytics.netProfitCard}</span>
                  <span className="num-tabular font-bold">{profitMarginPercent}%</span>
                </div>
                <div className="text-lg font-extrabold text-brand-700 dark:text-emerald-400 mt-1 num-tabular">
                  +{currency}{totalEstimatedProfit.toFixed(0)}
                </div>
                <div className="text-[11px] text-brand-800/80 dark:text-emerald-300/80 mt-0.5">
                  {strings.analytics.netProfitSub}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-6 text-center text-xs text-slate-400">
            {strings.analytics.noSalesForRange}
          </div>
        )}
      </div>

      {/* 6. Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 app-card p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                {strings.analytics.trendTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {strings.analytics.trendSub}
              </p>
            </div>
            <BarChart3 className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
          </div>

          <div className="h-56 sm:h-64 w-full">
            {trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                  <XAxis dataKey="displayDate" fontSize={11} stroke="#64748b" tickLine={false} />
                  <YAxis width={45} fontSize={11} stroke="#64748b" tickLine={false} />
                  <Tooltip
                    formatter={(val: any) => [`${currency}${Number(val || 0).toFixed(2)}`]}
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '0.75rem',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name={strings.analytics.cardTotalSales}
                    stroke="#047857"
                    fill="#d1fae5"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="profit"
                    name={strings.analytics.cardNetProfit}
                    stroke="#10B981"
                    fill="#ecfdf5"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                {strings.analytics.noSalesForRange}
              </div>
            )}
          </div>
        </div>

        <div className="app-card p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                {strings.analytics.categoryTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {strings.analytics.categorySub}
              </p>
            </div>
            <PieChart className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
          </div>

          <div className="h-56 sm:h-64 w-full flex items-center justify-center">
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPie>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={42}
                    outerRadius={72}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: any) => [`${currency}${Number(val || 0).toFixed(2)}`, 'Sales']}
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderRadius: '0.75rem',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '10px' }} />
                </RechartsPie>
              </ResponsiveContainer>
            ) : (
              <span className="text-xs text-slate-400">{strings.analytics.noSalesForRange}</span>
            )}
          </div>
        </div>
      </div>

      {/* 7. Best-Selling Products (Mobile Cards + Desktop Table) */}
      <div className="app-card overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-brand-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              {strings.analytics.topProductsTitle}
            </h3>
          </div>
          <span className="text-xs text-slate-500 hidden sm:inline">
            {strings.analytics.topProductsSub}
          </span>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
          {bestSellers.map((item, idx) => {
            const margin = item.revenue > 0 ? Math.round((item.profit / item.revenue) * 100) : 0;
            return (
              <div key={idx} className="p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-extrabold text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0 num-tabular">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                      {item.name}
                    </div>
                    <div className="text-[11px] text-slate-500 num-tabular">
                      {item.quantity} {strings.analytics.piecesUnit} sold • {margin}% margin
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-bold text-xs text-slate-900 dark:text-slate-100 num-tabular">
                    {currency}{item.revenue.toFixed(0)}
                  </div>
                  <div className="font-bold text-[11px] text-emerald-600 dark:text-emerald-400 num-tabular">
                    +{currency}{item.profit.toFixed(0)}
                  </div>
                </div>
              </div>
            );
          })}
          {bestSellers.length === 0 && (
            <div className="py-8 text-center text-xs text-slate-400">
              {strings.analytics.noSalesForRange}
            </div>
          )}
        </div>

        {/* Desktop Table */}
        <div tabIndex={0} role="region" aria-label="Best Selling Products" className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">{strings.analytics.rankCol}</th>
                <th className="px-4 py-3">{strings.analytics.nameCol}</th>
                <th className="px-4 py-3">{strings.analytics.soldCol}</th>
                <th className="px-4 py-3">{strings.analytics.revCol}</th>
                <th className="px-4 py-3">{strings.analytics.profCol}</th>
                <th className="px-4 py-3">{strings.analytics.marginCol}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {bestSellers.map((item, index) => {
                const margin = item.revenue > 0 ? Math.round((item.profit / item.revenue) * 100) : 0;
                return (
                  <tr key={index} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono font-bold text-slate-500">#{index + 1}</td>
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100">
                      {item.name}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-800 dark:text-slate-200 num-tabular">
                      {item.quantity} {strings.analytics.piecesUnit}
                    </td>
                    <td className="px-4 py-3 font-bold text-brand-700 dark:text-emerald-400 num-tabular">
                      {currency}{item.revenue.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 font-bold text-emerald-600 dark:text-emerald-400 num-tabular">
                      +{currency}{item.profit.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-700 dark:text-slate-300 num-tabular">
                      {margin}%
                    </td>
                  </tr>
                );
              })}

              {bestSellers.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-6 text-slate-400">
                    {strings.analytics.noSalesForRange}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
