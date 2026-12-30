"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  CheckCircle2,
  FileText,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { Badge } from "@/components/ui/Badge";
import { Select } from "@/components/ui/Select";
import { useConfirm } from "@/components/shared/ConfirmDialog";
import { useToast } from "@/components/shared/ToastProvider";
import {
  PremiumInvoice,
  type InvoiceData,
  type InvoiceLineItem,
} from "@/components/invoices/PremiumInvoice";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { formatNaira } from "@/lib/format";
import { cn } from "@/lib/utils";
import { MOTION } from "@/config/motion";

function generateInvoiceNumber() {
  const year = new Date().getFullYear();
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  return `INV-${year}-${suffix}`;
}

function generateReceiptNumber() {
  const year = new Date().getFullYear();
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  return `DM-${year}-${suffix}`;
}

export default function AdminInvoicesPage() {
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const [invoices, setInvoices] = useState<InvoiceData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);

  // Create form state
  const [customerName, setCustomerName] = useState("");
  const [customerType, setCustomerType] = useState("school");
  const [customType, setCustomType] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [discount, setDiscount] = useState("0");
  const [note, setNote] = useState("");
  const [items, setItems] = useState<InvoiceLineItem[]>([
    { name: "Double A A4 Copy Paper (Ream)", quantity: 5, unitPrice: 9500 },
  ]);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase
        .from("invoices")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        toast({
          title: "Could not load invoices",
          description: error.message,
          variant: "error",
        });
        setInvoices([]);
        return;
      }

      const mapped: InvoiceData[] = (data ?? []).map((row) => ({
        id: row.id,
        invoiceNumber: row.invoice_number,
        customerName: row.customer_name,
        customerType: row.customer_type,
        customerPhone: row.customer_phone,
        customerEmail: row.customer_email,
        customerAddress: row.customer_address,
        issuedAt: row.created_at,
        dueDate: row.due_date,
        items: Array.isArray(row.items) ? (row.items as InvoiceLineItem[]) : [],
        subtotal: Number(row.subtotal) || 0,
        discountAmount: Number(row.discount_amount) || 0,
        totalAmount: Number(row.total_amount) || 0,
        status: row.status as InvoiceData["status"],
        note: row.note,
        receiptNumber: row.receipt_number,
        receiptToken: row.receipt_token,
      }));

      setInvoices(mapped);
      if (mapped.length > 0) {
        setSelectedId((prev) => prev || mapped[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadInvoices();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadInvoices]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (filter !== "all" && inv.status !== filter) return false;
      if (!q) return true;
      return `${inv.invoiceNumber} ${inv.customerName} ${inv.customerType}`
        .toLowerCase()
        .includes(q);
    });
  }, [invoices, filter, query]);

  const selectedInvoice =
    invoices.find((i) => i.id === selectedId) ?? filtered[0] ?? null;

  const formSubtotal = items.reduce(
    (sum, i) => sum + Math.max(0, i.quantity) * Math.max(0, i.unitPrice),
    0
  );
  const formDiscount = Math.max(0, Number(discount) || 0);
  const formTotal = Math.max(0, formSubtotal - formDiscount);

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedItems = items.filter((i) => i.name.trim().length > 0 && i.quantity > 0);
    if (!customerName.trim() || cleanedItems.length === 0) {
      toast({
        title: "Missing invoice details",
        description: "Add a customer name and at least one line item.",
        variant: "error",
      });
      return;
    }

    const resolvedType =
      customerType === "__custom__" ? customType.trim().toLowerCase() : customerType;
    if (!resolvedType) {
      toast({
        title: "Enter a custom type",
        description: "Specify a customer type such as NGO, Hotel, or Church.",
        variant: "error",
      });
      return;
    }

    setSaving(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const invoiceNumber = generateInvoiceNumber();

      const { data, error } = await supabase
        .from("invoices")
        .insert({
          invoice_number: invoiceNumber,
          customer_name: customerName.trim(),
          customer_type: resolvedType,
          customer_phone: customerPhone.trim() || null,
          customer_email: customerEmail.trim() || null,
          customer_address: customerAddress.trim() || null,
          due_date: dueDate || null,
          items: cleanedItems,
          subtotal: formSubtotal,
          discount_amount: formDiscount,
          total_amount: formTotal,
          status: "sent",
          note: note.trim() || null,
        })
        .select("id")
        .single();

      if (error) {
        toast({
          title: "Could not create invoice",
          description: error.message,
          variant: "error",
        });
        return;
      }

      toast({
        title: "Invoice created",
        description: `${invoiceNumber} ready to share with ${customerName.trim()}.`,
        variant: "copper",
      });

      setCustomerName("");
      setCustomerPhone("");
      setCustomerEmail("");
      setCustomerAddress("");
      setDueDate("");
      setDiscount("0");
      setNote("");
      setCustomType("");
      setItems([{ name: "", quantity: 1, unitPrice: 0 }]);
      setShowCreate(false);
      await loadInvoices();
      if (data?.id) setSelectedId(data.id);
    } finally {
      setSaving(false);
    }
  };

  const handleMarkPaidAndConvert = async (inv: InvoiceData) => {
    const ok = await confirm({
      title: `Mark ${inv.invoiceNumber} as Paid & issue receipt?`,
      description:
        "This converts the invoice into a paid sale in Supabase, generates a verified QR receipt, and updates your Revenue & Overview P&L.",
      summary: [
        { label: "Customer", value: inv.customerName },
        { label: "Total amount", value: formatNaira(inv.totalAmount) },
        { label: "Action", value: "Create paid sale + QR receipt" },
      ],
      confirmLabel: "Convert to receipt",
      variant: "copper",
    });
    if (!ok) return;

    const supabase = createSupabaseBrowserClient();
    const receiptNumber = generateReceiptNumber();

    // 1. Insert paid sale so it appears in Receipts, Revenue & Overview
    const { data: sale, error: saleError } = await supabase
      .from("sales")
      .insert({
        receipt_number: receiptNumber,
        customer_name: inv.customerName,
        customer_phone: inv.customerPhone || null,
        subtotal: inv.subtotal,
        discount_amount: inv.discountAmount,
        total_amount: inv.totalAmount,
        amount_paid: inv.totalAmount,
        total_cogs: 0,
        status: "active",
        payment_status: "paid",
        note: `Converted from invoice ${inv.invoiceNumber}`,
      })
      .select("id, receipt_number, receipt_token")
      .single();

    if (saleError || !sale) {
      toast({
        title: "Could not convert invoice",
        description: saleError?.message || "Failed to create receipt record.",
        variant: "error",
      });
      return;
    }

    // 2. Update invoice as paid & link receipt
    const { error: invError } = await supabase
      .from("invoices")
      .update({
        status: "paid",
        sale_id: sale.id,
        receipt_number: sale.receipt_number,
        receipt_token: sale.receipt_token,
        paid_at: new Date().toISOString(),
      })
      .eq("id", inv.id);

    if (invError) {
      toast({
        title: "Receipt created, invoice update failed",
        description: invError.message,
        variant: "error",
      });
      return;
    }

    toast({
      title: "Converted to receipt",
      description: `${inv.invoiceNumber} is now paid · Receipt ${sale.receipt_number} issued.`,
      variant: "copper",
    });
    await loadInvoices();
  };

  const handleDeleteInvoice = async (inv: InvoiceData) => {
    const ok = await confirm({
      title: `Delete ${inv.invoiceNumber}?`,
      description: "This permanently removes the invoice record.",
      summary: [
        { label: "Customer", value: inv.customerName },
        { label: "Amount", value: formatNaira(inv.totalAmount) },
      ],
      confirmLabel: "Delete invoice",
      variant: "danger",
    });
    if (!ok) return;

    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.from("invoices").delete().eq("id", inv.id);
    if (error) {
      toast({
        title: "Could not delete invoice",
        description: error.message,
        variant: "error",
      });
      return;
    }

    toast({ title: "Invoice deleted", description: inv.invoiceNumber, variant: "info" });
    if (selectedId === inv.id) setSelectedId(null);
    await loadInvoices();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <>
            Invoices &amp;{" "}
            <span className="italic font-normal text-copper">quotes</span>
          </>
        }
        description="Create premium invoices for schools, businesses, and individuals. Mark any invoice paid to convert it into a verified QR receipt."
        actions={
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-ink px-4 text-xs font-semibold text-white hover:bg-deep-ink cursor-pointer"
          >
            <Plus className="h-4 w-4 text-light-copper" />
            Create invoice
          </button>
        }
      />

      {/* Filter Pills + Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: "all", label: `All (${invoices.length})` },
            { key: "sent", label: `Sent (${invoices.filter((i) => i.status === "sent").length})` },
            { key: "paid", label: `Paid (${invoices.filter((i) => i.status === "paid").length})` },
            { key: "overdue", label: `Overdue (${invoices.filter((i) => i.status === "overdue").length})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                filter === tab.key
                  ? "bg-ink text-white"
                  : "border border-outline-variant bg-surface-lowest text-on-surface-variant hover:border-copper/45 hover:text-ink"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search invoice # or customer…"
            className="h-10 w-full rounded-[10px] border border-outline-variant bg-surface-lowest pl-9 pr-3 text-xs text-graphite outline-none focus:border-ink"
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-3 rounded-2xl border border-outline-variant bg-surface-lowest p-6">
          {[1, 2, 3].map((k) => (
            <div key={k} className="h-14 animate-pulse rounded-xl bg-surface-low" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5" />}
          title="No invoices yet"
          description="Create your first invoice for a school, business, or individual customer and convert it into a QR receipt once paid."
          action={
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-ink px-4 text-xs font-semibold text-white hover:bg-deep-ink cursor-pointer"
            >
              <Plus className="h-4 w-4 text-light-copper" />
              Create invoice
            </button>
          }
        />
      ) : (
        <div className="grid gap-6 xl:grid-cols-12">
          {/* Invoice List */}
          <div className="space-y-2.5 xl:col-span-4">
            {filtered.map((inv) => {
              const active = selectedInvoice?.id === inv.id;
              return (
                <div
                  key={inv.id}
                  onClick={() => setSelectedId(inv.id)}
                  className={cn(
                    "rounded-2xl border p-4 transition-all cursor-pointer",
                    active
                      ? "border-ink bg-surface-lowest shadow-[0_10px_24px_-16px_rgba(23,21,59,0.3)]"
                      : "border-outline-variant bg-surface-lowest/70 hover:border-copper/45"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink tabular-nums">
                        {inv.invoiceNumber}
                      </p>
                      <p className="mt-0.5 truncate text-sm font-semibold text-graphite">
                        {inv.customerName}
                      </p>
                    </div>
                    <Badge
                      variant={
                        inv.status === "paid"
                          ? "success"
                          : inv.status === "overdue" || inv.status === "cancelled"
                            ? "error"
                            : "copper"
                      }
                    >
                      {inv.status}
                    </Badge>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="capitalize text-slate">
                      {inv.customerType === "office" ? "Business" : inv.customerType}
                    </span>
                    <span className="font-semibold text-ink tabular-nums">
                      {formatNaira(inv.totalAmount)}
                    </span>
                  </div>

                  <div
                    className="mt-3 flex items-center justify-between gap-2 border-t border-outline-variant/60 pt-2.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {inv.status !== "paid" ? (
                      <button
                        type="button"
                        onClick={() => void handleMarkPaidAndConvert(inv)}
                        className="inline-flex h-7 items-center gap-1 rounded-lg bg-ink px-2.5 text-[11px] font-semibold text-white hover:bg-deep-ink cursor-pointer"
                      >
                        <CheckCircle2 className="h-3 w-3 text-light-copper" />
                        Mark paid → Receipt
                      </button>
                    ) : (
                      <span className="text-[11px] font-semibold text-success tabular-nums">
                        Receipt: {inv.receiptNumber}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleDeleteInvoice(inv)}
                      aria-label={`Delete ${inv.invoiceNumber}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate hover:bg-error-container hover:text-error cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Premium Preview */}
          <div className="xl:col-span-8">
            {selectedInvoice && <PremiumInvoice invoice={selectedInvoice} />}
          </div>
        </div>
      )}

      {/* Create Invoice Modal */}
      <AnimatePresence>
        {showCreate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCreate(false)}
              className="absolute inset-0 bg-deep-ink/45 backdrop-blur-[2px]"
            />
            <motion.form
              onSubmit={handleCreateInvoice}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: MOTION.duration.surface, ease: MOTION.ease.paper }}
              className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-outline-variant bg-surface-lowest p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-3xl font-semibold text-ink">
                  Create <span className="italic font-normal text-copper">invoice</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  aria-label="Close modal"
                  className="rounded-lg p-1.5 text-slate hover:bg-surface-low hover:text-ink cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-graphite">
                    Customer / Organization name
                  </label>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Greensprings School, Lekki"
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Customer type
                  </label>
                  <Select
                    value={customerType}
                    onChange={setCustomerType}
                    className="mt-1"
                    options={[
                      { value: "school", label: "School" },
                      { value: "office", label: "Business / Office" },
                      { value: "individual", label: "Individual" },
                      { value: "__custom__", label: "Custom type…" },
                    ]}
                  />
                  {customerType === "__custom__" && (
                    <input
                      required
                      value={customType}
                      onChange={(e) => setCustomType(e.target.value)}
                      placeholder="e.g. Church, Hotel, NGO"
                      className="mt-2 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                    />
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Due date (optional)
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    WhatsApp / Phone
                  </label>
                  <input
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="2348030001122"
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Email (optional)
                  </label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="accounts@school.edu.ng"
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-graphite">
                    Delivery address / area (optional)
                  </label>
                  <input
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="e.g. Victoria Island, Lagos"
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                  />
                </div>
              </div>

              {/* Line Items */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-graphite">
                    Items
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setItems((prev) => [
                        ...prev,
                        { name: "", quantity: 1, unitPrice: 0 },
                      ])
                    }
                    className="text-xs font-semibold text-copper hover:text-ink cursor-pointer"
                  >
                    + Add item
                  </button>
                </div>

                {items.map((item, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 items-center gap-2"
                  >
                    <input
                      required
                      value={item.name}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, name: e.target.value } : row
                          )
                        )
                      }
                      placeholder="Product / pack name"
                      className="col-span-6 h-9 rounded-[8px] border border-outline-variant px-2.5 text-xs outline-none focus:border-ink"
                    />
                    <input
                      required
                      type="number"
                      min={1}
                      value={item.quantity}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, quantity: Math.max(1, Number(e.target.value) || 1) }
                              : row
                          )
                        )
                      }
                      placeholder="Qty"
                      className="col-span-2 h-9 rounded-[8px] border border-outline-variant px-2 text-xs text-right tabular-nums outline-none focus:border-ink"
                    />
                    <input
                      required
                      type="number"
                      min={0}
                      value={item.unitPrice}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, unitPrice: Math.max(0, Number(e.target.value) || 0) }
                              : row
                          )
                        )
                      }
                      placeholder="Price (₦)"
                      className="col-span-3 h-9 rounded-[8px] border border-outline-variant px-2 text-xs text-right tabular-nums outline-none focus:border-ink"
                    />
                    <button
                      type="button"
                      disabled={items.length === 1}
                      onClick={() =>
                        setItems((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove item"
                      className="col-span-1 inline-flex h-9 items-center justify-center rounded-lg text-slate hover:bg-error-container hover:text-error disabled:opacity-30 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Discount (₦)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm tabular-nums outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-graphite">
                    Note (optional)
                  </label>
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g. Valid for 7 days"
                    className="mt-1 h-10 w-full rounded-[10px] border border-outline-variant px-3 text-sm outline-none focus:border-ink"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-outline-variant bg-surface-low/60 px-4 py-3 text-xs">
                <span className="font-medium text-slate">
                  Subtotal {formatNaira(formSubtotal)}
                  {formDiscount > 0 ? ` − Discount ${formatNaira(formDiscount)}` : ""}
                </span>
                <span className="font-serif text-2xl font-semibold text-ink tabular-nums">
                  {formatNaira(formTotal)}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="inline-flex h-10 items-center rounded-[10px] border border-outline-variant px-4 text-xs font-semibold text-ink hover:bg-surface-low cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-ink px-5 text-xs font-semibold text-white hover:bg-deep-ink disabled:opacity-60 cursor-pointer"
                >
                  {saving ? "Creating…" : "Create invoice"}
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
