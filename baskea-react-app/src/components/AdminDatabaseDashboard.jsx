import React, { useMemo, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Search,
  Database,
  KeyRound,
  Trash2,
  AlertTriangle,
  Loader2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  X,
  MapPin,
  ExternalLink,
  Building2,
  Phone,
  Mail,
  MessageCircle,
  Package
} from 'lucide-react';
import { formatINR } from '../utils/formatters';
import ProductManagerPanel from './ProductManagerPanel';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
];

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec'
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getOrderId(order) {
  return order.docId || order._id || order.id || order.orderId;
}

function getOrderDate(order) {
  if (order.createdAtMs && Number.isFinite(Number(order.createdAtMs))) {
    const d = new Date(Number(order.createdAtMs));
    if (!Number.isNaN(d.getTime())) return d;
  }
  if (order.createdAt) {
    const d = new Date(order.createdAt);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return null;
}

function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function toMonthKey(year, monthIndex) {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

function formatOrderTimestamp(order) {
  const d = getOrderDate(order);
  if (!d) return order.createdAt || '';
  return d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatReadableDateKey(dateKey) {
  if (!dateKey) return '';
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

export default function AdminDatabaseDashboard({
  ownerProfile,
  onOpenOwnerSecurity,
  adminMetrics,
  exportDatabaseExcel,
  exportDatabaseJSON,
  adminSearch,
  setAdminSearch,
  adminStatusFilter,
  setAdminStatusFilter,
  dbLoading,
  allOrders = [],
  filteredAdminOrders,
  handleStatusChange,
  handleDeleteOrder,
  handleBulkDeleteOrders,
  corporateInquiries = [],
  handleCorporateStatusChange,
  handleDeleteCorporateInquiry,
  managedProducts = [],
  isUsingDefaultCatalog = true,
  handleSeedDefaultProducts,
  handleSaveProduct,
  handleDeleteProduct,
  handleToggleProductStock,
  setActiveView
}) {
  const [adminTab, setAdminTab] = useState('orders'); // 'orders' | 'corporate' | 'products'
  const today = new Date();
  const todayKey = toDateKey(today);

  // Calendar navigation & filtering state
  const [calendarOpen, setCalendarOpen] = useState(true);
  const [calendarYear, setCalendarYear] = useState(today.getFullYear());
  const [calendarMonth, setCalendarMonth] = useState(today.getMonth()); // 0..11
  const [dateFilterMode, setDateFilterMode] = useState('all'); // 'all' | 'month' | 'day'
  const [selectedDateKey, setSelectedDateKey] = useState('');

  // Selection & delete modal state
  const [selectedOrderIds, setSelectedOrderIds] = useState([]);
  const [deleteDialog, setDeleteDialog] = useState(null);
  // deleteDialog: null | { mode: 'single', order } | { mode: 'selected', ids } | { mode: 'all' }
  const [isDeleting, setIsDeleting] = useState(false);

  // Group all orders by YYYY-MM-DD and YYYY-MM for calendar insights
  const { ordersByDate, ordersByMonth } = useMemo(() => {
    const byDate = {};
    const byMonth = {};

    allOrders.forEach((order) => {
      const dt = getOrderDate(order);
      if (!dt) return;
      const dKey = toDateKey(dt);
      const mKey = toMonthKey(dt.getFullYear(), dt.getMonth());
      const amount = Number(order.totalAmount || 0);

      if (!byDate[dKey]) {
        byDate[dKey] = { count: 0, revenue: 0, orders: [] };
      }
      byDate[dKey].count += 1;
      byDate[dKey].revenue += amount;
      byDate[dKey].orders.push(order);

      if (!byMonth[mKey]) {
        byMonth[mKey] = { count: 0, revenue: 0, paidCount: 0, codCount: 0, activeDays: new Set(), orders: [] };
      }
      byMonth[mKey].count += 1;
      byMonth[mKey].revenue += amount;
      if (order.paymentStatus === 'PAID') {
        byMonth[mKey].paidCount += 1;
      } else {
        byMonth[mKey].codCount += 1;
      }
      byMonth[mKey].activeDays.add(dKey);
      byMonth[mKey].orders.push(order);
    });

    return { ordersByDate: byDate, ordersByMonth: byMonth };
  }, [allOrders]);

  const activeMonthKey = toMonthKey(calendarYear, calendarMonth);
  const activeMonthStats = ordersByMonth[activeMonthKey] || {
    count: 0,
    revenue: 0,
    paidCount: 0,
    codCount: 0,
    activeDays: new Set(),
    orders: []
  };

  // Build calendar cells for active month
  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(calendarYear, calendarMonth, 1).getDay();
    const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ empty: true, key: `empty-${i}` });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const key = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const stats = ordersByDate[key] || { count: 0, revenue: 0, orders: [] };
      cells.push({
        empty: false,
        day,
        key,
        count: stats.count,
        revenue: stats.revenue,
        isToday: key === todayKey
      });
    }
    return cells;
  }, [calendarYear, calendarMonth, ordersByDate, todayKey]);

  // Apply calendar date/month filter on top of search & status filter
  const displayedOrders = useMemo(() => {
    if (dateFilterMode === 'all') return filteredAdminOrders;
    return filteredAdminOrders.filter((order) => {
      const dt = getOrderDate(order);
      if (!dt) return false;
      if (dateFilterMode === 'day' && selectedDateKey) {
        return toDateKey(dt) === selectedDateKey;
      }
      if (dateFilterMode === 'month') {
        return toMonthKey(dt.getFullYear(), dt.getMonth()) === activeMonthKey;
      }
      return true;
    });
  }, [filteredAdminOrders, dateFilterMode, selectedDateKey, activeMonthKey]);

  // Keep selected IDs synced to currently displayed orders
  const visibleIds = useMemo(() => displayedOrders.map(getOrderId), [displayedOrders]);
  const activeSelectedIds = useMemo(
    () => selectedOrderIds.filter((id) => visibleIds.includes(id)),
    [selectedOrderIds, visibleIds]
  );
  const allVisibleSelected =
    visibleIds.length > 0 && activeSelectedIds.length === visibleIds.length;

  const toggleSelectOrder = (id) => {
    setSelectedOrderIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedOrderIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedOrderIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const goToPrevMonth = () => {
    if (calendarMonth === 0) {
      setCalendarMonth(11);
      setCalendarYear((y) => y - 1);
    } else {
      setCalendarMonth((m) => m - 1);
    }
    if (dateFilterMode === 'day') {
      setDateFilterMode('month');
      setSelectedDateKey('');
    }
  };

  const goToNextMonth = () => {
    if (calendarMonth === 11) {
      setCalendarMonth(0);
      setCalendarYear((y) => y + 1);
    } else {
      setCalendarMonth((m) => m + 1);
    }
    if (dateFilterMode === 'day') {
      setDateFilterMode('month');
      setSelectedDateKey('');
    }
  };

  const handleSelectMonthPill = (monthIdx) => {
    setCalendarMonth(monthIdx);
    setSelectedDateKey('');
    setDateFilterMode('month');
  };

  const handleClickCalendarDay = (dateKey) => {
    if (dateFilterMode === 'day' && selectedDateKey === dateKey) {
      setDateFilterMode('all');
      setSelectedDateKey('');
    } else {
      setSelectedDateKey(dateKey);
      setDateFilterMode('day');
    }
  };

  const clearCalendarFilter = () => {
    setDateFilterMode('all');
    setSelectedDateKey('');
  };

  const executeDelete = async (overrideAction) => {
    if (!deleteDialog) return;
    setIsDeleting(true);
    let ok = false;

    try {
      if (deleteDialog.mode === 'single' && handleDeleteOrder) {
        const order = deleteDialog.order;
        ok = await handleDeleteOrder(getOrderId(order), order.orderId);
        if (ok) {
          setSelectedOrderIds((prev) => prev.filter((id) => id !== getOrderId(order)));
        }
      } else if (deleteDialog.mode === 'selected' && handleBulkDeleteOrders) {
        ok = await handleBulkDeleteOrders({
          ids: deleteDialog.ids,
          deleteAll: false,
          label: `${deleteDialog.ids.length} selected`
        });
        if (ok) {
          setSelectedOrderIds([]);
        }
      } else if (deleteDialog.mode === 'all' && handleBulkDeleteOrders) {
        if (overrideAction === 'month-only') {
          const monthIds = activeMonthStats.orders.map(getOrderId);
          ok = await handleBulkDeleteOrders({
            ids: monthIds,
            deleteAll: false,
            label: `${MONTH_NAMES[calendarMonth]} ${calendarYear}`
          });
        } else {
          ok = await handleBulkDeleteOrders({
            deleteAll: true,
            label: 'all orders'
          });
        }
        if (ok) {
          setSelectedOrderIds([]);
        }
      }
    } finally {
      setIsDeleting(false);
      if (ok) {
        setDeleteDialog(null);
      }
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#8E6D2F]">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-ping" />
            Live Cloud Database Synced
            {ownerProfile?.loginId && (
              <span className="normal-case tracking-normal text-[#1B3B2B] bg-[#EFE9DC] border border-[#D8CEB8] px-2.5 py-0.5 rounded-full font-semibold">
                @{ownerProfile.loginId}
              </span>
            )}
          </div>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-bold text-[#1B3B2B] mt-1">
            Báskea Automated Order Database
          </h1>
          <p className="text-sm text-[#5A5F5C] mt-1">
            Every storefront checkout automatically populates a structured record here
            with Razorpay transaction IDs and customer shipping details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={onOpenOwnerSecurity}
            className="inline-flex items-center gap-2 bg-[#F4EFE4] hover:bg-[#EAE1CE] text-[#1B3B2B] border border-[#C5A059]/70 text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition"
          >
            <KeyRound className="w-4 h-4 text-[#8E6D2F]" />
            Login &amp; Password
          </button>
          <button
            onClick={exportDatabaseExcel}
            className="inline-flex items-center gap-2 bg-[#1B3B2B] hover:bg-[#28533E] text-[#FAF7F2] text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition shadow-sm"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#C5A059]" />
            Export Excel (.xlsx)
          </button>
          <button
            onClick={exportDatabaseJSON}
            className="inline-flex items-center gap-2 bg-white hover:bg-[#F3EDE0] text-[#1B3B2B] border border-[#D4C9B2] text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition"
          >
            <FileText className="w-4 h-4 text-[#8E6D2F]" />
            Export JSON
          </button>
          <button
            type="button"
            disabled={allOrders.length === 0}
            onClick={() => setDeleteDialog({ mode: 'all' })}
            className="inline-flex items-center gap-2 bg-rose-50 hover:bg-rose-100 disabled:opacity-45 disabled:cursor-not-allowed text-rose-700 border border-rose-200 text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition"
          >
            <Trash2 className="w-4 h-4" />
            Delete All Orders
          </button>
        </div>
      </div>

      {/* Top Portal Section Switcher: Orders vs Products vs Corporate Inquiries */}
      <div className="inline-flex flex-wrap items-center bg-[#EFE9DC] p-1.5 rounded-2xl border border-[#DCD2BC] mb-6 gap-1">
        <button
          type="button"
          onClick={() => setAdminTab('orders')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
            adminTab === 'orders'
              ? 'bg-[#1B3B2B] text-[#FAF7F2] shadow-sm'
              : 'text-[#4F5451] hover:text-[#1B3B2B]'
          }`}
        >
          <Database className="w-4 h-4 text-[#C5A059]" />
          Storefront Orders
          <span
            className={`text-[11px] px-2 py-0.5 rounded-full ${
              adminTab === 'orders'
                ? 'bg-[#C5A059] text-[#1B3B2B]'
                : 'bg-white text-[#1B3B2B]'
            }`}
          >
            {allOrders.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setAdminTab('products')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
            adminTab === 'products'
              ? 'bg-[#1B3B2B] text-[#FAF7F2] shadow-sm'
              : 'text-[#4F5451] hover:text-[#1B3B2B]'
          }`}
        >
          <Package className="w-4 h-4 text-[#C5A059]" />
          Product Manager
          <span
            className={`text-[11px] px-2 py-0.5 rounded-full ${
              adminTab === 'products'
                ? 'bg-[#C5A059] text-[#1B3B2B]'
                : 'bg-white text-[#1B3B2B]'
            }`}
          >
            {managedProducts.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setAdminTab('corporate')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
            adminTab === 'corporate'
              ? 'bg-[#1B3B2B] text-[#FAF7F2] shadow-sm'
              : 'text-[#4F5451] hover:text-[#1B3B2B]'
          }`}
        >
          <Building2 className="w-4 h-4 text-[#C5A059]" />
          Catalogue Requests
          <span
            className={`text-[11px] px-2 py-0.5 rounded-full ${
              adminTab === 'corporate'
                ? 'bg-[#C5A059] text-[#1B3B2B]'
                : 'bg-white text-[#1B3B2B]'
            }`}
          >
            {corporateInquiries.length}
          </span>
        </button>
      </div>

      {adminTab === 'products' ? (
        <ProductManagerPanel
          products={managedProducts}
          isUsingDefaultCatalog={isUsingDefaultCatalog}
          onSeedDefaultProducts={handleSeedDefaultProducts}
          onSaveProduct={handleSaveProduct}
          onDeleteProduct={handleDeleteProduct}
          onToggleStock={handleToggleProductStock}
        />
      ) : adminTab === 'corporate' ? (
        <div className="bg-white rounded-2xl border border-[#E5DEC9] shadow-sm overflow-hidden">
          {corporateInquiries.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <Building2 className="w-10 h-10 text-[#C5A059] mx-auto" />
              <h3 className="font-serif-editorial text-2xl font-bold text-[#1B3B2B]">
                No Corporate Catalogue Requests Yet
              </h3>
              <p className="text-sm text-[#5A5F5C] max-w-md mx-auto">
                Whenever someone submits the Request Corporate Catalogue form on
                your storefront, their company details, quantity, and requirement
                will appear right here and be emailed to you.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F4EFE4] border-b border-[#E5DEC9] text-[11px] uppercase tracking-wider text-[#524B3E] font-bold">
                    <th className="py-3.5 px-4">Inquiry ID &amp; Date</th>
                    <th className="py-3.5 px-4">Company &amp; Enquirer</th>
                    <th className="py-3.5 px-4">Address</th>
                    <th className="py-3.5 px-4">Quantity &amp; Requirement</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8D8] text-xs">
                  {corporateInquiries.map((inq) => (
                    <tr key={inq._id || inq.inquiryId} className="hover:bg-[#FAF7F2]/70 align-top">
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span className="font-bold text-[#1B3B2B] text-sm block">
                          {inq.inquiryId}
                        </span>
                        <span className="text-[11px] text-[#78756E] block mt-0.5">
                          {formatOrderTimestamp(inq)}
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        <span className="font-bold text-[#1B3B2B] text-sm block">
                          {inq.corporateName}
                        </span>
                        <span className="font-semibold text-[#2F3632] block mt-0.5">
                          {inq.personName}
                        </span>
                        <div className="flex flex-wrap items-center gap-2 mt-1.5">
                          <a
                            href={`tel:+91${inq.phone}`}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1B3B2B] hover:underline"
                          >
                            <Phone className="w-3 h-3 text-[#8E6D2F]" />
                            +91 {inq.phone}
                          </a>
                          <a
                            href={`https://wa.me/91${inq.phone}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                          >
                            <MessageCircle className="w-3 h-3" />
                            WhatsApp
                          </a>
                        </div>
                        <a
                          href={`mailto:${inq.email}`}
                          className="inline-flex items-center gap-1 text-[11px] text-[#6E7370] hover:text-[#1B3B2B] mt-0.5"
                        >
                          <Mail className="w-3 h-3" />
                          {inq.email}
                        </a>
                      </td>

                      <td className="py-4 px-4 max-w-[200px] text-[#2F3632]">
                        {inq.address}
                      </td>

                      <td className="py-4 px-4 max-w-[280px]">
                        <span className="inline-block bg-[#F4EFE4] border border-[#DFD5BE] text-[#1B3B2B] font-bold text-[11px] px-2.5 py-0.5 rounded-full mb-1.5">
                          Qty: {inq.quantity}
                        </span>
                        <p className="text-[#2F3632] leading-relaxed">
                          {inq.requirement}
                        </p>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <select
                          value={inq.status || 'New'}
                          onChange={(e) =>
                            handleCorporateStatusChange &&
                            handleCorporateStatusChange(inq._id, e.target.value)
                          }
                          className="bg-white border border-[#D4C9B2] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#1B3B2B] focus:outline-none focus:border-[#1B3B2B]"
                        >
                          <option value="New">New</option>
                          <option value="Contacted">Contacted</option>
                          <option value="Quoted">Quoted</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="Closed">Closed</option>
                        </select>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap text-right">
                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteCorporateInquiry &&
                            handleDeleteCorporateInquiry(inq._id, inq.inquiryId)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <>
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <div className="bg-white p-5 rounded-2xl border border-[#E5DEC9] shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#6E7370]">
            Total Orders Prepared
          </span>
          <div className="text-3xl font-bold text-[#1B3B2B] mt-2">
            {adminMetrics.totalOrders}
          </div>
          <span className="text-xs text-emerald-700 font-medium mt-1 inline-block">
            Auto-logged from checkout
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E5DEC9] shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#6E7370]">
            Gross Order Value
          </span>
          <div className="text-3xl font-bold text-[#1B3B2B] mt-2">
            {formatINR(adminMetrics.totalRevenue)}
          </div>
          <span className="text-xs text-[#8E6D2F] font-medium mt-1 inline-block">
            Including shipping &amp; taxes
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E5DEC9] shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#6E7370]">
            Razorpay Verified Paid
          </span>
          <div className="text-3xl font-bold text-emerald-800 mt-2">
            {formatINR(adminMetrics.paidRevenue)}
          </div>
          <span className="text-xs text-[#5A5F5C] mt-1 inline-block">
            {adminMetrics.paidCount} online payment(s)
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E5DEC9] shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#6E7370]">
            Cash on Delivery (COD)
          </span>
          <div className="text-3xl font-bold text-amber-800 mt-2">
            {adminMetrics.codOrdersCount}
          </div>
          <span className="text-xs text-[#5A5F5C] mt-1 inline-block">
            Pending collection on delivery
          </span>
        </div>
      </div>

      {/* Interactive Monthly Order Calendar */}
      <section className="bg-white rounded-2xl border border-[#E5DEC9] shadow-sm mb-6 overflow-hidden">
        <div className="bg-[#FAF7F2] px-5 py-4 border-b border-[#E5DEC9] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#1B3B2B] text-[#C5A059] flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif-editorial text-xl font-bold text-[#1B3B2B] leading-tight">
                Monthly Order Calendar
              </h2>
              <p className="text-xs text-[#6E7370]">
                Browse orders month by month or click any date to inspect that day&apos;s orders
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center bg-white border border-[#D8CEB8] rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={goToPrevMonth}
                className="p-2 hover:bg-[#F4EFE4] text-[#1B3B2B] transition"
                title="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-3 text-xs sm:text-sm font-bold text-[#1B3B2B] min-w-[132px] text-center">
                {MONTH_NAMES[calendarMonth]} {calendarYear}
              </span>
              <button
                type="button"
                onClick={goToNextMonth}
                className="p-2 hover:bg-[#F4EFE4] text-[#1B3B2B] transition"
                title="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setCalendarYear(today.getFullYear());
                setCalendarMonth(today.getMonth());
              }}
              className="px-3 py-2 rounded-xl text-xs font-semibold bg-white border border-[#D8CEB8] text-[#1B3B2B] hover:bg-[#F4EFE4] transition"
            >
              Today
            </button>

            <button
              type="button"
              onClick={() => setCalendarOpen((prev) => !prev)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold bg-[#EFE9DC] text-[#1B3B2B] hover:bg-[#E4DAC7] transition"
            >
              {calendarOpen ? (
                <>
                  Hide <ChevronUp className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  Show <ChevronDown className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </div>

        {calendarOpen && (
          <div className="p-5 space-y-5">
            {/* 12-Month Strip for the Active Year */}
            <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-1.5">
              {SHORT_MONTHS.map((label, idx) => {
                const mKey = toMonthKey(calendarYear, idx);
                const mData = ordersByMonth[mKey];
                const isSelectedMonth = idx === calendarMonth;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => handleSelectMonthPill(idx)}
                    title={
                      mData
                        ? `${MONTH_NAMES[idx]} ${calendarYear}: ${mData.count} order(s) • ${formatINR(mData.revenue)}`
                        : `${MONTH_NAMES[idx]} ${calendarYear}: No orders`
                    }
                    className={`px-2 py-2 rounded-xl text-xs font-semibold border transition flex flex-col items-center justify-center gap-0.5 ${
                      isSelectedMonth
                        ? 'bg-[#1B3B2B] text-[#FAF7F2] border-[#1B3B2B] shadow-sm'
                        : mData
                          ? 'bg-[#F4EFE4] text-[#1B3B2B] border-[#C5A059]/60 hover:bg-[#EAE1CE]'
                          : 'bg-[#FAF7F2] text-[#6E7370] border-[#E5DEC9] hover:border-[#C5A059]/60'
                    }`}
                  >
                    <span>{label}</span>
                    <span
                      className={`text-[10px] font-bold px-1.5 rounded-full ${
                        isSelectedMonth
                          ? 'bg-[#C5A059] text-[#1B3B2B]'
                          : mData
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'text-[#A09B90]'
                      }`}
                    >
                      {mData ? mData.count : 0}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Month Metrics & Filter Bar */}
            <div className="bg-[#FAF7F2] border border-[#E5DEC9] rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <div>
                  <span className="text-[#6E7370] block text-[11px]">
                    {MONTH_NAMES[calendarMonth]} {calendarYear} Orders
                  </span>
                  <span className="font-bold text-base text-[#1B3B2B]">
                    {activeMonthStats.count}
                  </span>
                </div>
                <div className="h-7 w-px bg-[#DFD6C3]" />
                <div>
                  <span className="text-[#6E7370] block text-[11px]">
                    Monthly Revenue
                  </span>
                  <span className="font-bold text-base text-emerald-800">
                    {formatINR(activeMonthStats.revenue)}
                  </span>
                </div>
                <div className="h-7 w-px bg-[#DFD6C3] hidden sm:block" />
                <div className="hidden sm:block">
                  <span className="text-[#6E7370] block text-[11px]">
                    Active Order Days
                  </span>
                  <span className="font-bold text-base text-[#8E6D2F]">
                    {activeMonthStats.activeDays.size}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {dateFilterMode === 'month' ? (
                  <button
                    type="button"
                    onClick={clearCalendarFilter}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#1B3B2B] text-[#FAF7F2]"
                  >
                    Filtering: {SHORT_MONTHS[calendarMonth]} {calendarYear}
                    <X className="w-3.5 h-3.5 text-[#C5A059]" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDateKey('');
                      setDateFilterMode('month');
                    }}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold bg-white border border-[#D4C9B2] text-[#1B3B2B] hover:bg-[#EFE9DC] transition"
                  >
                    Filter Table to {SHORT_MONTHS[calendarMonth]} {calendarYear}
                  </button>
                )}

                {dateFilterMode !== 'all' && (
                  <button
                    type="button"
                    onClick={clearCalendarFilter}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold text-[#8E6D2F] hover:text-[#1B3B2B] underline"
                  >
                    Show All Months
                  </button>
                )}
              </div>
            </div>

            {/* 7-Column Calendar Grid */}
            <div>
              <div className="grid grid-cols-7 gap-1.5 mb-1.5">
                {WEEKDAYS.map((wd) => (
                  <div
                    key={wd}
                    className="text-center text-[11px] font-bold uppercase tracking-wider text-[#6E7370] py-1"
                  >
                    {wd}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {calendarCells.map((cell) => {
                  if (cell.empty) {
                    return (
                      <div
                        key={cell.key}
                        className="min-h-[68px] sm:min-h-[78px] rounded-xl bg-[#FAF7F2]/40 border border-transparent"
                      />
                    );
                  }

                  const isSelectedDay =
                    dateFilterMode === 'day' && selectedDateKey === cell.key;
                  const hasOrders = cell.count > 0;

                  return (
                    <button
                      key={cell.key}
                      type="button"
                      onClick={() => handleClickCalendarDay(cell.key)}
                      className={`min-h-[68px] sm:min-h-[78px] rounded-xl p-2 text-left border transition flex flex-col justify-between ${
                        isSelectedDay
                          ? 'bg-[#1B3B2B] text-[#FAF7F2] border-[#1B3B2B] shadow-md'
                          : hasOrders
                            ? 'bg-emerald-50/70 hover:bg-emerald-50 border-emerald-200 text-[#1B3B2B]'
                            : 'bg-white hover:bg-[#FAF7F2] border-[#ECE5D5] text-[#5A5F5C]'
                      } ${cell.isToday && !isSelectedDay ? 'ring-2 ring-[#C5A059]' : ''}`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span
                          className={`text-xs font-bold ${
                            isSelectedDay
                              ? 'text-[#C5A059]'
                              : cell.isToday
                                ? 'text-[#1B3B2B]'
                                : ''
                          }`}
                        >
                          {cell.day}
                        </span>
                        {cell.isToday && (
                          <span
                            className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full ${
                              isSelectedDay
                                ? 'bg-[#C5A059] text-[#1B3B2B]'
                                : 'bg-[#F4EFE4] text-[#8E6D2F]'
                            }`}
                          >
                            Today
                          </span>
                        )}
                      </div>

                      {hasOrders ? (
                        <div className="mt-1 space-y-0.5">
                          <span
                            className={`inline-block text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                              isSelectedDay
                                ? 'bg-white/15 text-[#FAF7F2]'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {cell.count} {cell.count === 1 ? 'order' : 'orders'}
                          </span>
                          <span
                            className={`block text-[10px] font-semibold truncate ${
                              isSelectedDay ? 'text-[#E5D5B0]' : 'text-[#1B3B2B]'
                            }`}
                          >
                            {formatINR(cell.revenue)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[10px] opacity-35 hidden sm:block">
                          —
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Search & Status Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-[#E5DEC9] mb-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center bg-[#FAF7F2] border border-[#E2DAC6] rounded-xl px-3.5 py-2 w-full sm:w-80">
          <Search className="w-4 h-4 text-[#78756E] mr-2" />
          <input
            type="text"
            value={adminSearch}
            onChange={(e) => setAdminSearch(e.target.value)}
            placeholder="Search order ID, name, phone, city..."
            className="bg-transparent text-xs sm:text-sm focus:outline-none w-full"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {['ALL', 'PAID', 'COD_PENDING', 'Confirmed', 'Dispatched', 'Delivered'].map(
            (status) => (
              <button
                key={status}
                onClick={() => setAdminStatusFilter(status)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                  adminStatusFilter === status
                    ? 'bg-[#1B3B2B] text-[#FAF7F2]'
                    : 'bg-[#F4EFE4] text-[#4E5350] hover:bg-[#E7DEC9]'
                }`}
              >
                {status === 'ALL' ? 'All Records' : status}
              </button>
            )
          )}
        </div>
      </div>

      {/* Active Calendar Filter Banner / Bulk Selection Bar */}
      {(dateFilterMode !== 'all' || activeSelectedIds.length > 0) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {dateFilterMode !== 'all' ? (
            <div className="inline-flex items-center gap-2 bg-[#F4EFE4] border border-[#C5A059]/60 text-[#1B3B2B] text-xs font-semibold px-3.5 py-2 rounded-xl">
              <Calendar className="w-3.5 h-3.5 text-[#8E6D2F]" />
              <span>
                {dateFilterMode === 'day'
                  ? `Showing orders for ${formatReadableDateKey(selectedDateKey)} (${displayedOrders.length})`
                  : `Showing orders for ${MONTH_NAMES[calendarMonth]} ${calendarYear} (${displayedOrders.length})`}
              </span>
              <button
                type="button"
                onClick={clearCalendarFilter}
                className="ml-1 text-[#8E6D2F] hover:text-[#1B3B2B] underline font-bold"
              >
                Clear
              </button>
            </div>
          ) : (
            <div />
          )}

          {activeSelectedIds.length > 0 && (
            <div className="inline-flex items-center gap-3 bg-rose-50 border border-rose-200 text-rose-900 text-xs font-semibold px-4 py-2 rounded-xl">
              <span>{activeSelectedIds.length} order(s) selected</span>
              <button
                type="button"
                onClick={() =>
                  setDeleteDialog({ mode: 'selected', ids: activeSelectedIds })
                }
                className="inline-flex items-center gap-1.5 bg-rose-700 hover:bg-rose-800 text-white font-bold px-3 py-1.5 rounded-lg transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Selected ({activeSelectedIds.length})
              </button>
              <button
                type="button"
                onClick={() => setSelectedOrderIds([])}
                className="text-rose-700 hover:text-rose-900 underline"
              >
                Clear
              </button>
            </div>
          )}
        </div>
      )}

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-[#E5DEC9] shadow-sm overflow-hidden">
        {dbLoading ? (
          <div className="p-12 text-center text-sm text-[#6E7370]">
            Connecting to Báskea cloud database...
          </div>
        ) : displayedOrders.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Database className="w-10 h-10 text-[#C5A059] mx-auto" />
            <h3 className="font-serif-editorial text-2xl font-bold text-[#1B3B2B]">
              {dateFilterMode === 'day'
                ? `No Orders on ${formatReadableDateKey(selectedDateKey)}`
                : dateFilterMode === 'month'
                  ? `No Orders in ${MONTH_NAMES[calendarMonth]} ${calendarYear}`
                  : 'No Orders Recorded Yet'}
            </h3>
            <p className="text-sm text-[#5A5F5C] max-w-md mx-auto">
              {dateFilterMode !== 'all'
                ? 'Select another date or month in the calendar above, or clear the date filter to view all orders.'
                : 'Place a test order from the storefront using Razorpay or Cash on Delivery to watch your order database populate automatically in real time.'}
            </p>
            {dateFilterMode !== 'all' ? (
              <button
                type="button"
                onClick={clearCalendarFilter}
                className="mt-2 bg-[#1B3B2B] text-white text-xs font-semibold px-5 py-2.5 rounded-full"
              >
                Show All Orders
              </button>
            ) : (
              <button
                onClick={() => setActiveView('storefront')}
                className="mt-2 bg-[#1B3B2B] text-white text-xs font-semibold px-5 py-2.5 rounded-full"
              >
                Go to Storefront &amp; Place Test Order
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F4EFE4] border-b border-[#E5DEC9] text-[11px] uppercase tracking-wider text-[#524B3E] font-bold">
                  <th className="py-3.5 pl-4 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAllVisible}
                      aria-label="Select all visible orders"
                      className="w-4 h-4 accent-[#1B3B2B] rounded cursor-pointer"
                    />
                  </th>
                  <th className="py-3.5 px-4">Order ID &amp; Time</th>
                  <th className="py-3.5 px-4">Customer &amp; Contact</th>
                  <th className="py-3.5 px-4">Delivery Address</th>
                  <th className="py-3.5 px-4">Hampers &amp; Gift Note</th>
                  <th className="py-3.5 px-4">Amount &amp; Payment</th>
                  <th className="py-3.5 px-4">Fulfillment Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE8D8] text-xs">
                {displayedOrders.map((order) => {
                  const rowId = getOrderId(order);
                  const isChecked = activeSelectedIds.includes(rowId);
                  return (
                    <tr
                      key={rowId}
                      className={`align-top transition ${
                        isChecked ? 'bg-rose-50/40' : 'hover:bg-[#FAF7F2]/70'
                      }`}
                    >
                      <td className="py-4 pl-4 pr-2">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectOrder(rowId)}
                          aria-label={`Select order ${order.orderId}`}
                          className="w-4 h-4 accent-[#1B3B2B] rounded cursor-pointer mt-0.5"
                        />
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <span className="font-bold text-[#1B3B2B] text-sm block">
                          {order.orderId}
                        </span>
                        <span className="text-[11px] text-[#78756E] block mt-0.5">
                          {formatOrderTimestamp(order)}
                        </span>
                        {order.razorpayPaymentId &&
                          order.razorpayPaymentId !== 'N/A' && (
                            <span className="inline-block mt-1.5 font-mono text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded">
                              {order.razorpayPaymentId}
                            </span>
                          )}
                      </td>

                      <td className="py-4 px-4">
                        <span className="font-semibold text-[#1F2421] text-sm block">
                          {order.customerName}
                        </span>
                        <span className="text-[#5A5F5C] block mt-0.5">
                          +91 {order.phone}
                        </span>
                        <span className="text-[#78756E] block">{order.email}</span>
                      </td>

                      <td className="py-4 px-4 max-w-[220px]">
                        <span className="text-[#2F3632] block">{order.address}</span>
                        {order.landmark && (
                          <span className="text-[11px] text-[#8E6D2F] font-medium block mt-0.5">
                            Landmark: {order.landmark}
                          </span>
                        )}
                        <span className="font-semibold text-[#1B3B2B] block mt-0.5">
                          {order.city} — {order.pincode}
                        </span>
                        {order.liveLocation?.lat != null && (
                          <a
                            href={
                              order.liveLocation.mapUrl ||
                              `https://www.google.com/maps?q=${order.liveLocation.lat},${order.liveLocation.lng}`
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[10px] font-bold transition"
                          >
                            <MapPin className="w-3 h-3" />
                            Live GPS Pin
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                      </td>

                      <td className="py-4 px-4 max-w-[240px]">
                        <div className="space-y-1.5">
                          {(order.items || []).map((it, i) => (
                            <div key={i}>
                              <div className="font-medium text-[#1F2421]">
                                {it.quantity}× {it.name}
                              </div>
                              {it.customNote && (
                                <div className="text-[11px] text-rose-800 bg-rose-50/70 border border-rose-200/80 rounded-md px-2 py-1 mt-0.5 leading-snug">
                                  {it.customNote}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                        {order.giftMessage &&
                          order.giftMessage !== 'No gift card message' && (
                            <div className="mt-2 bg-[#FAF7F2] border border-[#E2DAC6] rounded-lg p-2 text-[11px] italic text-[#5C4D32]">
                              “{order.giftMessage}”
                            </div>
                          )}
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <span className="font-bold text-sm text-[#1B3B2B] block">
                          {formatINR(order.totalAmount)}
                        </span>
                        <span
                          className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            order.paymentStatus === 'PAID'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {order.paymentStatus === 'PAID'
                            ? 'PAID (RAZORPAY)'
                            : 'COD PENDING'}
                        </span>
                        <span className="text-[11px] text-[#78756E] block mt-1">
                          {order.paymentChannel}
                        </span>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <select
                          value={order.fulfillmentStatus || 'Confirmed'}
                          onChange={(e) =>
                            handleStatusChange(
                              order.docId || order._id || order.id,
                              e.target.value
                            )
                          }
                          className="bg-white border border-[#D4C9B2] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#1B3B2B] focus:outline-none focus:border-[#1B3B2B]"
                        >
                          <option value="Confirmed">Confirmed</option>
                          <option value="Packed">Packed</option>
                          <option value="Dispatched">Dispatched</option>
                          <option value="Delivered">Delivered</option>
                        </select>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap text-right">
                        <button
                          type="button"
                          onClick={() => setDeleteDialog({ mode: 'single', order })}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition"
                          title="Delete order"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
        </>
      )}

      {/* Delete Confirmation Modal (Single / Selected / All) */}
      {deleteDialog && (
        <div className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF7F2] rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-rose-200 p-6 space-y-5">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif-editorial text-2xl font-bold text-[#1B3B2B]">
                  {deleteDialog.mode === 'single' && 'Delete Order Record?'}
                  {deleteDialog.mode === 'selected' &&
                    `Delete ${deleteDialog.ids.length} Selected Order(s)?`}
                  {deleteDialog.mode === 'all' && 'Delete All Orders?'}
                </h3>
                <p className="text-xs text-[#5A5F5C] mt-1 leading-relaxed">
                  {deleteDialog.mode === 'single' &&
                    'This will permanently remove this order from your MongoDB database. This action cannot be undone.'}
                  {deleteDialog.mode === 'selected' &&
                    `This will permanently remove ${deleteDialog.ids.length} selected order(s) from your MongoDB database. This action cannot be undone.`}
                  {deleteDialog.mode === 'all' &&
                    `This will permanently delete all ${allOrders.length} order(s) from your MongoDB database. Consider exporting Excel/JSON first.`}
                </p>
              </div>
            </div>

            {deleteDialog.mode === 'single' && (
              <div className="bg-white rounded-2xl border border-[#E5DEC9] p-4 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#6E7370]">Order ID:</span>
                  <span className="font-bold text-[#1B3B2B]">
                    {deleteDialog.order.orderId}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6E7370]">Customer:</span>
                  <span className="font-semibold text-[#1F2421]">
                    {deleteDialog.order.customerName || '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6E7370]">Amount:</span>
                  <span className="font-bold text-[#1B3B2B]">
                    {formatINR(deleteDialog.order.totalAmount)}
                  </span>
                </div>
              </div>
            )}

            {deleteDialog.mode === 'all' && (
              <div className="bg-white rounded-2xl border border-[#E5DEC9] p-4 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#6E7370]">Total Orders in Database:</span>
                  <span className="font-bold text-rose-700">
                    {allOrders.length} order(s)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6E7370]">
                    {MONTH_NAMES[calendarMonth]} {calendarYear}:
                  </span>
                  <span className="font-semibold text-[#1B3B2B]">
                    {activeMonthStats.count} order(s)
                  </span>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteDialog(null)}
                className="px-4 py-2.5 rounded-full text-xs font-semibold bg-white border border-[#D4C9B2] text-[#1B3B2B] hover:bg-[#F4EFE4] transition"
              >
                Cancel
              </button>

              {deleteDialog.mode === 'all' &&
                activeMonthStats.count > 0 &&
                activeMonthStats.count < allOrders.length && (
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => executeDelete('month-only')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white transition"
                  >
                    Delete {SHORT_MONTHS[calendarMonth]} Only ({activeMonthStats.count})
                  </button>
                )}

              <button
                type="button"
                disabled={isDeleting}
                onClick={() => executeDelete()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-white transition shadow-sm"
              >
                {isDeleting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                {isDeleting
                  ? 'Deleting...'
                  : deleteDialog.mode === 'all'
                    ? `Delete All (${allOrders.length})`
                    : deleteDialog.mode === 'selected'
                      ? `Delete Selected (${deleteDialog.ids.length})`
                      : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
