import React, { useState, useMemo } from "react";
import { Link } from "wouter";
import {
  Search,
  Share2,
  Copy,
  Check,
  Printer,
  Phone,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Grid,
  List,
  Building2,
  CreditCard,
  Award,
  CheckCircle2,
  AlertCircle,
  X,
  Percent,
  Eye,
  SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import {
  SPARE_PARTS_CATALOG,
  SPARE_PARTS_CATEGORIES,
  SparePartItem,
  SparePartsCategory,
} from "@/data/sparePartsCatalog";
import { useSiteContacts, useSiteBankDetails } from "@/lib/siteSettings";

export default function SparePartsCatalog() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<SparePartsCategory>("All Items");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  // Default to FALSE: real price is NOT struck through unless the user turns on the 25% discount
  const [showCashDiscount, setShowCashDiscount] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [activeItem, setActiveItem] = useState<SparePartItem | null>(null);

  const { contacts } = useSiteContacts();
  const { bankDetails } = useSiteBankDetails();

  /**
   * Format phone number using Seven Waves ERP notification gateway protocol
   * (e.g. 0717462205 -> 94717462205, +94 71 746 2205 -> 94717462205)
   */
  const formatWhatsAppPhone = (phone?: string): string => {
    if (!phone) return "94717462205";
    let cleaned = phone.replace(/[^0-9]/g, "");
    if (cleaned.startsWith("0")) {
      cleaned = "94" + cleaned.substring(1);
    }
    if (!cleaned.startsWith("94") && cleaned.length === 9) {
      cleaned = "94" + cleaned;
    }
    // Fallback to official owner WhatsApp if empty or demo placeholder
    if (cleaned === "94771234567" || cleaned.length < 9) {
      return "94717462205";
    }
    return cleaned;
  };

  const targetWhatsAppPhone = useMemo(() => {
    return formatWhatsAppPhone(contacts.whatsappNumber);
  }, [contacts.whatsappNumber]);

  /**
   * Direct WhatsApp Dispatch (Seven Waves ERP wa.me universal protocol)
   * Directly opens the native WhatsApp app without landing page delays
   */
  const openWhatsAppDirect = (phone: string, message: string) => {
    const clean = formatWhatsAppPhone(phone);
    const waUrl = `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;

    if (typeof window !== "undefined") {
      const isMobile =
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
          navigator.userAgent
        );

      if (isMobile) {
        window.location.href = waUrl;
      } else {
        const link = document.createElement("a");
        link.href = waUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    }
  };

  // Filter items
  const filteredItems = useMemo(() => {
    return SPARE_PARTS_CATALOG.filter((item) => {
      const matchCat =
        selectedCategory === "All Items" || item.category === selectedCategory;
      if (!matchCat) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        item.name.toLowerCase().includes(q) ||
        item.originalName.toLowerCase().includes(q) ||
        item.itemNo.toString().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, searchQuery]);

  // Copy catalog page URL
  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      toast.success("Catalog link copied to clipboard!", {
        description: "You can now paste and send it to customers via WhatsApp or Email.",
        icon: "📋",
      });
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  // Copy bank account number
  const handleCopyAccount = (accNo: string) => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(accNo.replace(/\s+/g, ""));
      setCopiedAccount(true);
      toast.success("Bank account number copied!", {
        description: accNo,
        icon: "💳",
      });
      setTimeout(() => setCopiedAccount(false), 2500);
    }
  };

  // Share via WhatsApp (wa.me direct picker)
  const handleShareWhatsApp = () => {
    if (typeof window !== "undefined") {
      const discountText = showCashDiscount
        ? "\n🔥 *Special 25% Instant Cash Discount Active!*"
        : "";
      const message = `💧 *Manju Group (Pvt) Ltd — Official RO Spare Parts & Cash Repair Price List 2026*\n\nExplore all 52 certified RO water purifier spare parts, membranes, pumps, and filters.${discountText}\n\n👉 View Full Catalog & Order Online:\n${window.location.href}`;
      const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;

      const isMobile =
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
          navigator.userAgent
        );

      if (isMobile) {
        window.location.href = waUrl;
      } else {
        const link = document.createElement("a");
        link.href = waUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    }
  };

  // Order item via WhatsApp (Direct to company WhatsApp with prefilled order)
  const handleOrderWhatsApp = (item: SparePartItem) => {
    const unitPrice = showCashDiscount ? item.cashPrice : item.listPrice;
    const discountNote = showCashDiscount
      ? "\n• Payment Term: Cash Payment (25% Discount Applied! Regular: Rs. " +
        item.listPrice.toLocaleString() +
        ")"
      : "\n• Payment Term: Standard List Price";

    const message = `💧 *MANJU GROUP — SPARE PART ORDER*
━━━━━━━━━━━━━━━━━━━━━━━━
*Item #${item.itemNo.toString().padStart(2, "0")}: ${item.name}*
• Category: ${item.category}
• Order Price: Rs. ${unitPrice.toLocaleString()}${discountNote}
• Catalog Ref: MG-RO/PL-2026-07
━━━━━━━━━━━━━━━━━━━━━━━━
Hello Manju Group! 👋
I would like to order this spare part. Please confirm current stock availability and delivery details. Thank you!`;

    openWhatsAppDirect(targetWhatsAppPhone, message);
  };

  // Send bank deposit slip via WhatsApp
  const handleBankDepositSlipWhatsApp = () => {
    const message = `Hello Manju Group! 👋

I have transferred / deposited payment for my RO Spare Parts order to your People's Bank account:

• Bank: People's Bank
• Account Name: PRIDE PATH COMMERCIAL PVT LTD
• Account No: 147100480105889
• Branch: BUTTALA

Attached is my deposit slip / transaction receipt screenshot. Please confirm receipt and process the order dispatch. Thank you!`;

    openWhatsAppDirect(targetWhatsAppPhone, message);
  };

  // Format currency
  const formatLKR = (amount: number) => `Rs. ${amount.toLocaleString()}`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 print:bg-white print:text-black">
      {/* ── Official Document Header ────────────────────────────────────────── */}
      <header className="border-b border-slate-200 bg-white sticky top-0 z-30 shadow-sm print:static print:border-b-2 print:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            {/* Brand + Document Title */}
            <div className="flex items-center gap-3.5">
              <Link href="/">
                <a className="flex items-center gap-2.5 group">
                  <img
                    src="/manju-group-logo.webp"
                    alt="Manju Group"
                    className="h-10 sm:h-12 w-auto object-contain drop-shadow-sm group-hover:scale-105 transition-transform"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = "none";
                    }}
                  />
                  <div className="border-l border-slate-300 pl-3">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        Official Price List
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500 hidden sm:inline">
                        Ref: MG-RO/2026.07.20
                      </span>
                    </div>
                    <h1 className="text-base sm:text-lg md:text-xl font-black text-slate-900 tracking-tight leading-tight">
                      RO Spare Parts & Cash Repair Price List
                    </h1>
                    <p className="text-xs text-slate-500 font-medium hidden sm:block">
                      Manju Group (Pvt) Ltd — Water Purification & Technical Services
                    </p>
                  </div>
                </a>
              </Link>
            </div>

            {/* Quick Action Toolbar */}
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <button
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 transition-colors"
                title="Copy customer link"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Link Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>

              <button
                onClick={handleShareWhatsApp}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#25D366] hover:bg-[#20bd5a] text-white shadow-sm transition-all"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share via WhatsApp</span>
              </button>

              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white shadow-sm transition-all"
                title="Print or Save as PDF"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / PDF</span>
              </button>

              <a
                href={`tel:${contacts.hotline || "+9411234567"}`}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors"
              >
                <Phone className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Hotline:</span> {contacts.hotline || "+94 11 234 5678"}
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* ── Main Catalog Content Area ───────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
        {/* ── Controls, Search & Filter Bar ───────────────────────────────── */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm mb-5 print:hidden">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search spare parts (e.g., Sediment Filter, RO Membrane, Pump, UV, Elbow, TDS)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800 placeholder:text-slate-400"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* View Mode & 25% Cash Discount Interactive Button */}
            <div className="flex flex-wrap items-center gap-3">
              {/* 25% Discount Toggle: ONLY activates when clicked */}
              <button
                onClick={() => setShowCashDiscount(!showCashDiscount)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                  showCashDiscount
                    ? "bg-emerald-600 text-white border-emerald-700 shadow-md ring-2 ring-emerald-400/30"
                    : "bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200"
                }`}
                title="Click to apply or remove 25% Cash Payment Discount"
              >
                <Percent className={`w-3.5 h-3.5 ${showCashDiscount ? "text-white" : "text-slate-500"}`} />
                <span>
                  {showCashDiscount ? "25% Cash Discount Active ✓" : "Click for 25% Cash Discount"}
                </span>
              </button>

              {/* Grid / Table Toggle */}
              <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
                <button
                  onClick={() => setViewMode("grid")}
                  className={`p-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 ${
                    viewMode === "grid"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                  title="Grid Cards View"
                >
                  <Grid className="w-4 h-4" />
                  <span className="hidden sm:inline">Cards</span>
                </button>
                <button
                  onClick={() => setViewMode("table")}
                  className={`p-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 ${
                    viewMode === "table"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                  title="Spreadsheet Table View"
                >
                  <List className="w-4 h-4" />
                  <span className="hidden sm:inline">Table</span>
                </button>
              </div>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="mt-3.5 pt-3.5 border-t border-slate-100">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs no-scrollbar">
              <span className="text-slate-400 font-semibold uppercase tracking-wider text-[10px] shrink-0 flex items-center gap-1">
                <SlidersHorizontal className="w-3 h-3" /> Categories:
              </span>
              {SPARE_PARTS_CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat;
                const count =
                  cat === "All Items"
                    ? SPARE_PARTS_CATALOG.length
                    : SPARE_PARTS_CATALOG.filter((i) => i.category === cat).length;
                return (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg font-medium shrink-0 transition-all ${
                      isSelected
                        ? "bg-blue-600 text-white shadow-sm font-semibold"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                    }`}
                  >
                    {cat}{" "}
                    <span
                      className={`text-[10px] ml-1 px-1.5 py-0.2 rounded-full ${
                        isSelected ? "bg-blue-800 text-white" : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── Banner: Notice about 25% Cash Discount (So customers are informed immediately) ── */}
        <div className="mb-4 p-3.5 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50/60 to-emerald-50 border border-emerald-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm print:hidden">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 rounded-xl bg-emerald-600 text-white shrink-0 shadow-xs">
              <Percent className="w-4 h-4" />
            </span>
            <div className="text-xs sm:text-sm text-emerald-950 font-medium leading-snug">
              <strong className="font-bold text-emerald-900">25% Cash Payment Discount:</strong>{" "}
              Cash pay කරලා දාන orders සඳහා 25% ක විශේෂ වට්ටමක් හිමිවේ.
            </div>
          </div>

          <button
            onClick={() => {
              setShowCashDiscount(!showCashDiscount);
              if (!showCashDiscount) {
                toast.success("25% Cash Discount prices activated!", {
                  description: "Showing 25% OFF cash payment prices for all items.",
                  icon: "🔥",
                });
              }
            }}
            className={`text-xs font-bold px-3.5 py-1.5 rounded-xl transition-all cursor-pointer shrink-0 shadow-xs ${
              showCashDiscount
                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                : "bg-white text-emerald-800 border border-emerald-300 hover:bg-emerald-100"
            }`}
          >
            {showCashDiscount ? "25% Discount Active ✓" : "Click to View 25% Cash Prices"}
          </button>
        </div>

        {/* ── Result Count & Cash Discount Notice (Only appears when discount is active) ── */}
        <div className="flex items-center justify-between mb-4 text-xs sm:text-sm text-slate-500">
          <div>
            Showing <strong className="text-slate-900 font-bold">{filteredItems.length}</strong> items in{" "}
            <span className="font-semibold text-blue-700">{selectedCategory}</span>
            {searchQuery && (
              <span>
                {" "}
                matching &quot;<span className="text-slate-800 font-medium">{searchQuery}</span>&quot;
              </span>
            )}
          </div>
          {showCashDiscount && (
            <div className="text-emerald-700 font-semibold flex items-center gap-1 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200 text-xs animate-fade-in">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>25% Cash Payment Discount Applied</span>
            </div>
          )}
        </div>

        {/* ── VIEW 1: Clean Modern Cards Grid (Descriptions removed as requested) ── */}
        {viewMode === "grid" && (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {filteredItems.map((item) => {
              const savings = item.listPrice - item.cashPrice;

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col group relative"
                >
                  {/* Top Item No & Conditional 25% Badge */}
                  <div className="absolute top-2 left-2 z-10 flex items-center gap-1.5">
                    <span className="bg-slate-900/80 backdrop-blur-md text-white font-mono font-bold text-[10px] px-2 py-0.5 rounded-md">
                      #{item.itemNo.toString().padStart(2, "0")}
                    </span>
                    {showCashDiscount && (
                      <span className="bg-emerald-600 text-white font-black text-[10px] px-2 py-0.5 rounded-md shadow-sm">
                        25% OFF
                      </span>
                    )}
                  </div>

                  {/* Product Image Box */}
                  <div
                    onClick={() => setActiveItem(item)}
                    className="relative w-full aspect-square bg-slate-50 flex items-center justify-center p-3 cursor-pointer overflow-hidden border-b border-slate-100 group-hover:bg-blue-50/20 transition-colors"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300 drop-shadow-sm"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/10 transition-colors flex items-center justify-center">
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-white/95 text-slate-800 text-[11px] font-semibold px-2.5 py-1 rounded-full shadow-md flex items-center gap-1">
                        <Eye className="w-3 h-3" /> Zoom
                      </span>
                    </div>
                  </div>

                  {/* Details Area (Descriptions completely removed for clean simple look) */}
                  <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-blue-600 mb-1">
                        {item.category}
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug group-hover:text-blue-700 transition-colors line-clamp-2">
                        {item.name}
                      </h3>
                    </div>

                    {/* Price & Action */}
                    <div className="mt-3 pt-2.5 border-t border-slate-100">
                      <div>
                        {showCashDiscount ? (
                          /* Struck-through ONLY when 25% discount is turned on */
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-base sm:text-lg font-black text-emerald-700">
                                {formatLKR(item.cashPrice)}
                              </span>
                              <span className="text-xs text-slate-400 line-through">
                                {formatLKR(item.listPrice)}
                              </span>
                            </div>
                            <div className="text-[10px] font-semibold text-emerald-600">
                              Save {formatLKR(savings)} (25% OFF)
                            </div>
                          </div>
                        ) : (
                          /* Normal Real Price (NO strikethrough by default) */
                          <div>
                            <div className="text-base sm:text-lg font-black text-slate-900">
                              {formatLKR(item.listPrice)}
                            </div>
                            <div className="text-[10px] text-slate-400 font-medium">Standard Price</div>
                          </div>
                        )}
                      </div>

                      {/* 1-Click WhatsApp Order Button */}
                      <button
                        onClick={() => handleOrderWhatsApp(item)}
                        className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold bg-[#25D366] hover:bg-[#20bd5a] text-white shadow-sm hover:shadow transition-all"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Order via WhatsApp</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── VIEW 2: Corporate Spreadsheet Table View ───────────────────── */}
        {viewMode === "table" && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-3 text-center w-12">No</th>
                    <th className="py-3 px-3 w-16 text-center">Photo</th>
                    <th className="py-3 px-4">Item Name</th>
                    <th className="py-3 px-3 hidden md:table-cell">Category</th>

                    {/* Conditional Price Column Headers */}
                    {showCashDiscount ? (
                      <>
                        <th className="py-3 px-3 text-right">Standard Price</th>
                        <th className="py-3 px-3 text-right text-emerald-700">Cash Price (25% OFF)</th>
                      </>
                    ) : (
                      <th className="py-3 px-4 text-right">Price (Rs.)</th>
                    )}

                    <th className="py-3 px-4 text-center print:hidden">Order</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredItems.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-blue-50/30 transition-colors group cursor-pointer"
                      onClick={() => setActiveItem(item)}
                    >
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-500">
                        {item.itemNo.toString().padStart(2, "0")}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <div className="w-11 h-11 mx-auto bg-slate-50 rounded-lg p-1 border border-slate-200 flex items-center justify-center overflow-hidden">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="max-h-full max-w-full object-contain"
                            loading="lazy"
                          />
                        </div>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-bold text-slate-900 group-hover:text-blue-700">
                          {item.name}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-600 hidden md:table-cell">
                        <span className="bg-slate-100 px-2 py-0.5 rounded text-[11px] font-medium">
                          {item.category}
                        </span>
                      </td>

                      {/* Conditional Price Columns: only strike through when 25% discount is turned on */}
                      {showCashDiscount ? (
                        <>
                          <td className="py-2.5 px-3 text-right font-medium text-slate-400 line-through">
                            {formatLKR(item.listPrice)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-black text-emerald-700 text-sm">
                            {formatLKR(item.cashPrice)}
                            <span className="block text-[10px] text-emerald-600 font-semibold">
                              Save {formatLKR(item.listPrice - item.cashPrice)}
                            </span>
                          </td>
                        </>
                      ) : (
                        <td className="py-2.5 px-4 text-right font-black text-slate-900 text-sm">
                          {formatLKR(item.listPrice)}
                        </td>
                      )}

                      <td className="py-2.5 px-4 text-center print:hidden" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => handleOrderWhatsApp(item)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#25D366] hover:bg-[#20bd5a] text-white shadow-sm"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>WhatsApp</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Empty State ─────────────────────────────────────────────────── */}
        {filteredItems.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center my-6">
            <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">No spare parts match your search</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              No items were found matching &quot;{searchQuery}&quot;. Try clearing your search keyword or switching categories.
            </p>
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("All Items");
              }}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors"
            >
              Reset All Filters
            </button>
          </div>
        )}

        {/* ── Section: Official 25% Cash Payment Discount Notice ─────────────────── */}
        <section className="mt-8 bg-gradient-to-br from-emerald-50 via-teal-50/50 to-emerald-50/30 border-2 border-emerald-300/80 rounded-2xl p-5 sm:p-7 shadow-sm relative overflow-hidden print:border-2 print:border-emerald-800">
          <div className="absolute top-0 right-0 -mt-6 -mr-6 w-36 h-36 bg-emerald-400/10 rounded-full blur-2xl pointer-events-none" />

          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 relative z-10">
            {/* Left: Headline & Terms */}
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 mb-2.5">
                <Percent className="w-3.5 h-3.5 text-emerald-600" />
                <span className="uppercase tracking-wider">Special Cash Offer • විශේෂ මුදල් වට්ටම</span>
              </div>

              <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                25% Instant Discount for Cash & Repair Orders
              </h3>

              <p className="text-sm font-semibold text-emerald-950 mt-1.5 leading-relaxed">
                Cash pay කරලා දාන orders සඳහා 25% ක විශේෂ වට්ටමක් (Cash Discount) හිමිවේ.
              </p>

              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Customers placing orders with immediate cash payment or direct bank transfer receive an instant 25% discount off all certified spare parts and repair service list prices.
              </p>

              {/* Perks Badges */}
              <div className="flex flex-wrap items-center gap-2 mt-3.5 text-[11px] font-bold">
                <span className="px-2.5 py-1 rounded-lg bg-white/90 border border-emerald-200 text-emerald-900 flex items-center gap-1 shadow-xs">
                  ✓ 25% Instant Savings
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white/90 border border-emerald-200 text-emerald-900 flex items-center gap-1 shadow-xs">
                  ✓ Cash & Bank Deposit Accepted
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white/90 border border-emerald-200 text-emerald-900 flex items-center gap-1 shadow-xs">
                  ✓ All 52 Spare Parts Included
                </span>
              </div>
            </div>

            {/* Right: Interactive 25% Toggle & WhatsApp Button */}
            <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 lg:min-w-[270px] print:hidden">
              <button
                onClick={() => {
                  const nextState = !showCashDiscount;
                  setShowCashDiscount(nextState);
                  if (nextState) {
                    toast.success("25% Cash Discount prices activated!", {
                      description: "Catalog is now showing 25% OFF cash payment rates.",
                      icon: "🔥",
                    });
                  }
                }}
                className={`w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all shadow-sm cursor-pointer ${
                  showCashDiscount
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white ring-2 ring-emerald-400/40"
                    : "bg-white hover:bg-emerald-50 text-emerald-800 border-2 border-emerald-400"
                }`}
              >
                <Percent className="w-4 h-4" />
                <span>
                  {showCashDiscount
                    ? "25% Cash Discount Active ✓"
                    : "Apply 25% Discount to Catalog"}
                </span>
              </button>

              <button
                onClick={() => {
                  const message = `Hello Manju Group! 👋\n\nI would like to place an order with the *25% Instant Cash Payment Discount* from your 2026 RO Spare Parts Catalog.\n\nPlease share the total discounted price and delivery details. Thank you!`;
                  openWhatsAppDirect(targetWhatsAppPhone, message);
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold bg-[#25D366] hover:bg-[#20bd5a] text-white shadow-sm transition-all cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Order via WhatsApp with 25% OFF</span>
              </button>
            </div>
          </div>
        </section>

        {/* ── Section: Company Bank Account Details ───────────────── */}
        <section className="mt-8 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm print:border-2 print:border-slate-800">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-blue-600" />
            <span>Bank Account Details</span>
          </h3>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            {/* Left: Official Flyer */}
            <div className="lg:col-span-4 flex justify-center">
              <img
                src="/catalogs/bank-details-poster.jpg"
                alt="People's Bank Details - Manju Dew Super"
                className="w-full max-w-xs h-auto rounded-xl border border-slate-200 shadow-sm object-contain"
              />
            </div>

            {/* Right: Only the clean fields (No extra text) */}
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Bank Name
                </div>
                <div className="text-base font-bold text-slate-900 mt-0.5">
                  People&apos;s Bank
                </div>
              </div>

              <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Account Name
                </div>
                <div className="text-base font-bold text-slate-900 mt-0.5">
                  PRIDE PATH COMMERCIAL PVT LTD
                </div>
              </div>

              <div className="bg-blue-50/70 rounded-xl p-3.5 border border-blue-200 sm:col-span-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                  Account Number
                </div>
                <div className="text-xl sm:text-2xl font-mono font-black text-blue-950 mt-1 tracking-wider">
                  147100480105889
                </div>
                <button
                  onClick={() => handleCopyAccount("147100480105889")}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors cursor-pointer"
                >
                  {copiedAccount ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Account Number</span>
                    </>
                  )}
                </button>
              </div>

              <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 sm:col-span-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Branch
                </div>
                <div className="text-base font-bold text-slate-900 mt-0.5">
                  BUTTALA
                </div>
              </div>

              {/* 1-Click WhatsApp Deposit Slip Button (Direct WhatsApp Launch) */}
              <div className="sm:col-span-2 pt-1 print:hidden">
                <button
                  onClick={handleBankDepositSlipWhatsApp}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold bg-[#25D366] hover:bg-[#20bd5a] text-white shadow-sm hover:shadow transition-all cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Send Deposit Slip / Transfer Receipt via WhatsApp</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ── Section: Official Executive Approvals (MD & Chairman with Today's Date) ──────────────── */}
        <section className="mt-8 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm print:border-2 print:border-slate-800">
          <div className="text-center max-w-xl mx-auto mb-6">
            <h3 className="text-lg sm:text-xl font-bold text-slate-900">
              Approved By
            </h3>
          </div>

          {/* Two Signature Blocks: MD and Chairman */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
            {/* Block 1: Managing Director (Mr. Manju Siriwardhana) */}
            <div className="border border-slate-200 rounded-2xl p-5 bg-slate-50/40 flex flex-col justify-between text-center relative overflow-hidden group shadow-sm">
              <div className="text-[11px] font-bold uppercase tracking-wider text-blue-800 mb-2">
                Approved By — Managing Director
              </div>

              {/* MD Real Signature (Pure Transparent) */}
              <div className="py-2 flex flex-col items-center justify-center min-h-[130px] relative">
                <img
                  src="/catalogs/signature-md.png"
                  alt="Managing Director Manju Siriwardhana Signature"
                  className="h-16 sm:h-20 w-auto object-contain drop-shadow-sm group-hover:scale-105 transition-transform"
                />
                <div className="w-44 h-0.5 bg-blue-300 mt-2" />
              </div>

              <div className="pt-3 border-t border-slate-200">
                <div className="font-black text-slate-900 text-sm tracking-wide">
                  MANJU SIRIWARDHANA
                </div>
                <div className="text-xs text-blue-700 font-semibold mt-0.5">
                  Managing Director
                </div>
                <div className="text-xs font-semibold text-slate-700 mt-1.5 font-mono">
                  Date: 2026.11.18
                </div>
              </div>
            </div>

            {/* Block 2: Chairman of the Board (Priyantha Rohana Bandara) */}
            <div className="border border-slate-200 rounded-2xl p-5 bg-slate-50/40 flex flex-col justify-between text-center relative overflow-hidden group shadow-sm">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-900 mb-2">
                Approved By — Chairman
              </div>

              {/* Chairman Real Signature (Pure Transparent) */}
              <div className="py-2 flex flex-col items-center justify-center min-h-[130px] relative">
                <img
                  src="/catalogs/signature-chairman.png"
                  alt="Chairman Priyantha Rohana Bandara Signature"
                  className="h-20 sm:h-24 w-auto object-contain drop-shadow-sm group-hover:scale-105 transition-transform"
                />
                <div className="w-44 h-0.5 bg-amber-400 mt-2" />
              </div>

              <div className="pt-3 border-t border-slate-200">
                <div className="font-black text-slate-900 text-sm tracking-wide">
                  PRIYANTHA ROHANA BANDARA
                </div>
                <div className="text-xs text-amber-800 font-semibold mt-0.5">
                  Executive Chairman
                </div>
                <div className="text-xs font-semibold text-slate-700 mt-1.5 font-mono">
                  Date: 2026.11.18
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ── Lightbox / Modal for Image Preview ──────────────────────────────── */}
      {activeItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 print:hidden animate-fade-in"
          onClick={() => setActiveItem(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200 relative animate-scale-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              onClick={() => setActiveItem(null)}
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Photo Preview */}
            <div className="w-full aspect-square bg-slate-50 flex items-center justify-center p-8 border-b border-slate-100">
              <img
                src={activeItem.image}
                alt={activeItem.name}
                className="max-h-full max-w-full object-contain drop-shadow-md"
              />
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200 uppercase">
                  {activeItem.category}
                </span>
                <span className="font-mono text-xs font-bold text-slate-400">
                  Item #{activeItem.itemNo.toString().padStart(2, "0")}
                </span>
              </div>

              <h3 className="text-lg font-black text-slate-900 leading-tight">
                {activeItem.name}
              </h3>

              {/* Price Details */}
              <div className="mt-4 p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  {showCashDiscount ? (
                    <div>
                      <div className="text-xs text-slate-400 line-through">
                        Standard Price: {formatLKR(activeItem.listPrice)}
                      </div>
                      <div className="text-2xl font-black text-emerald-700">
                        {formatLKR(activeItem.cashPrice)}
                      </div>
                      <div className="text-[11px] font-bold text-emerald-600">
                        Save {formatLKR(activeItem.listPrice - activeItem.cashPrice)} (25% Cash Discount)
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="text-2xl font-black text-slate-900">
                        {formatLKR(activeItem.listPrice)}
                      </div>
                      <div className="text-[11px] text-slate-400 font-medium">Standard Price</div>
                    </div>
                  )}
                </div>

                <div className="text-right">
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-100/80 px-2.5 py-1 rounded-lg">
                    In Stock
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  onClick={() => handleOrderWhatsApp(activeItem)}
                  className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold bg-[#25D366] hover:bg-[#20bd5a] text-white shadow-sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Order on WhatsApp</span>
                </button>

                <button
                  onClick={() => setActiveItem(null)}
                  className="py-3 px-4 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                >
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
