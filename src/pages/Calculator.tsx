import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/use-auth";
import { calculateLineItem, calculateInvoiceTotals, roundToTwo, calculateDP, calculateInferredAdditionalDiscount } from "@/utils/invoiceCalculations";
import { Plus, Trash2, Calculator as CalcIcon, Settings, Loader2, FileText, ChevronDown, ChevronUp } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router";
import { useState } from "react";
import { toast } from "sonner";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";

interface LineItem {
  id: string;
  productName: string;
  packSize: string;
  companyName: string;
  mrp: number;
  dealerDiscountType: "percent" | "amount";
  dealerDiscountPct?: number;
  dealerDiscountAmount?: number;
  qty: number;
  schemeDiscType: "percent" | "amount";
  schemeDiscPct?: number;
  schemeDiscAmount?: number;
  additionalDiscType: "percent" | "amount";
  additionalDiscPct?: number;
  additionalDiscAmount?: number;
  taxRate: number;
  profitMarginPct?: number;
  reverseCalcMode?: boolean;
  targetNetTaxable?: number;
}

interface Invoice {
  id: string;
  name: string;
  lineItems: LineItem[];
  isExpanded: boolean;
}

export default function Calculator() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  
  const [enableCgstSgst, setEnableCgstSgst] = useState(true);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  
  // Break type inference for mutations (fully de-typed)
  const safeUseMutation = useMutation as unknown as (fn: any) => any;
  const anyApi = api as any;
  const createInvoice = safeUseMutation(anyApi.invoices.create);
  const createInvoiceItem = safeUseMutation(anyApi.invoiceItems.create);
  const updateInvoiceTotals = safeUseMutation(anyApi.invoices.updateTotals);

  if (!user) {
    navigate("/auth");
    return null;
  }

  const addInvoice = () => {
    const newInvoice: Invoice = {
      id: Math.random().toString(36).substr(2, 9),
      name: `Invoice ${invoices.length + 1}`,
      lineItems: [],
      isExpanded: true,
    };
    setInvoices([...invoices, newInvoice]);
    toast.success("Invoice added");
  };

  const removeInvoice = (invoiceId: string) => {
    setInvoices(invoices.filter(inv => inv.id !== invoiceId));
    toast.success("Invoice removed");
  };

  const toggleInvoiceExpand = (invoiceId: string) => {
    setInvoices(invoices.map(inv => 
      inv.id === invoiceId ? { ...inv, isExpanded: !inv.isExpanded } : inv
    ));
  };

  const addLineItem = (invoiceId: string) => {
    const newItem: LineItem = {
      id: Math.random().toString(36).substr(2, 9),
      productName: "",
      packSize: "",
      companyName: "",
      mrp: 0,
      dealerDiscountType: "percent",
      dealerDiscountPct: 0,
      qty: 1,
      schemeDiscType: "percent",
      schemeDiscPct: 0,
      additionalDiscType: "percent",
      additionalDiscPct: 0,
      taxRate: 0,
      profitMarginPct: 0,
    };
    setInvoices(invoices.map(inv => 
      inv.id === invoiceId ? { ...inv, lineItems: [...inv.lineItems, newItem] } : inv
    ));
    toast.success("Line item added");
  };

  const removeLineItem = (invoiceId: string, itemId: string) => {
    setInvoices(invoices.map(inv => 
      inv.id === invoiceId ? { ...inv, lineItems: inv.lineItems.filter(item => item.id !== itemId) } : inv
    ));
    toast.success("Line item removed");
  };

  const updateLineItem = (invoiceId: string, itemId: string, updates: Partial<LineItem>) => {
    setInvoices(invoices.map(inv => 
      inv.id === invoiceId ? {
        ...inv,
        lineItems: inv.lineItems.map(item => 
          item.id === itemId ? { ...item, ...updates } : item
        )
      } : inv
    ));
  };

  const updateInvoiceName = (invoiceId: string, newName: string) => {
    setInvoices(invoices.map(inv => 
      inv.id === invoiceId ? { ...inv, name: newName } : inv
    ));
  };

  const toggleReverseCalc = (invoiceId: string, itemId: string) => {
    setInvoices(invoices.map(inv => 
      inv.id === invoiceId ? {
        ...inv,
        lineItems: inv.lineItems.map(item => 
          item.id === itemId ? { ...item, reverseCalcMode: !item.reverseCalcMode } : item
        )
      } : inv
    ));
  };

  const calculateResults = (lineItems: LineItem[]) => {
    return lineItems.map(item => {
      if (item.reverseCalcMode && item.targetNetTaxable !== undefined) {
        const dp = calculateDP(
          item.mrp,
          item.dealerDiscountType,
          item.dealerDiscountPct,
          item.dealerDiscountAmount
        );
        const orderAmount = roundToTwo(dp * item.qty);
        
        let schemeDiscountTotal = 0;
        if (item.schemeDiscType === "percent" && item.schemeDiscPct !== undefined) {
          schemeDiscountTotal = roundToTwo(orderAmount * item.schemeDiscPct / 100);
        } else if (item.schemeDiscType === "amount" && item.schemeDiscAmount !== undefined) {
          schemeDiscountTotal = roundToTwo(item.schemeDiscAmount);
        }

        const inferred = calculateInferredAdditionalDiscount(
          orderAmount,
          schemeDiscountTotal,
          item.targetNetTaxable
        );

        const result = calculateLineItem({
          mrp: item.mrp,
          dealerDiscountType: item.dealerDiscountType,
          dealerDiscountPct: item.dealerDiscountPct,
          dealerDiscountAmount: item.dealerDiscountAmount,
          qty: item.qty,
          schemeDiscType: item.schemeDiscType,
          schemeDiscPct: item.schemeDiscPct,
          schemeDiscAmount: item.schemeDiscAmount,
          additionalDiscType: "amount",
          additionalDiscAmount: inferred.amount,
          taxRate: item.taxRate,
          enableCgstSgst,
          profitMarginPct: item.profitMarginPct,
        });

        return {
          ...item,
          ...result,
          inferredAdditionalDiscPct: inferred.percent,
          inferredAdditionalDiscAmount: inferred.amount,
        } as LineItem & typeof result & { inferredAdditionalDiscPct: number; inferredAdditionalDiscAmount: number };
      }

      const result = calculateLineItem({
        mrp: item.mrp,
        dealerDiscountType: item.dealerDiscountType,
        dealerDiscountPct: item.dealerDiscountPct,
        dealerDiscountAmount: item.dealerDiscountAmount,
        qty: item.qty,
        schemeDiscType: item.schemeDiscType,
        schemeDiscPct: item.schemeDiscPct,
        schemeDiscAmount: item.schemeDiscAmount,
        additionalDiscType: item.additionalDiscType,
        additionalDiscPct: item.additionalDiscPct,
        additionalDiscAmount: item.additionalDiscAmount,
        taxRate: item.taxRate,
        enableCgstSgst,
        profitMarginPct: item.profitMarginPct,
      });

      return {
        ...item,
        ...result,
      } as LineItem & typeof result;
    });
  };

  const saveInvoiceCalculation = async (invoice: Invoice) => {
    if (invoice.lineItems.length === 0) {
      toast.error("No items to save");
      return;
    }

    const invalidItems = invoice.lineItems.filter(item => !item.productName.trim() || !item.packSize.trim() || !item.companyName.trim());
    if (invalidItems.length > 0) {
      toast.error("All items must have a product name, pack size, and company name");
      return;
    }

    setIsSaving(true);
    try {
      const calculatedResults = calculateResults(invoice.lineItems);
      const calculatedTotals = calculateInvoiceTotals(calculatedResults.map(r => ({
        netTaxable: r.netTaxable,
        taxAmount: r.taxAmount,
        taxRate: r.taxRate,
      })));
      const calculatedGrandTotal = roundToTwo(calculatedTotals.netTaxableTotal + calculatedTotals.taxTotal);

      const invoiceId = await createInvoice({
        customerName: invoice.name,
        invoiceDate: Date.now(),
        currency: "INR",
        notes: "Saved from calculator",
      });

      for (let i = 0; i < calculatedResults.length; i++) {
        const item = invoice.lineItems[i];
        const result = calculatedResults[i];
        
        await createInvoiceItem({
          invoiceId,
          lineNumber: i + 1,
          productName: item.productName || `Item ${i + 1}`,
          packSize: item.packSize || "N/A",
          mrp: item.mrp,
          dealerDiscountType: item.dealerDiscountType,
          dealerDiscountPct: item.dealerDiscountPct,
          dealerDiscountAmount: item.dealerDiscountAmount,
          dp: result.dp,
          dpManualOverride: false,
          qty: item.qty,
          orderAmount: result.orderAmount,
          schemeDiscType: item.schemeDiscType,
          schemeDiscPct: item.schemeDiscPct,
          schemeDiscAmount: item.schemeDiscAmount,
          schemeDiscountTotal: result.schemeDiscountTotal,
          additionalDiscType: item.additionalDiscType,
          additionalDiscPct: item.additionalDiscPct,
          additionalDiscAmount: item.additionalDiscAmount,
          additionalDiscountTotal: result.additionalDiscountTotal,
          netTaxable: result.netTaxable,
          taxRate: item.taxRate,
          taxAmount: result.taxAmount,
          cgst: result.cgst,
          sgst: result.sgst,
          lineTotal: result.lineTotal,
          profitMarginPct: item.profitMarginPct,
          suggestedPrice: result.suggestedPrice,
        });
      }

      await updateInvoiceTotals({
        invoiceId,
        netTaxableTotal: calculatedTotals.netTaxableTotal,
        taxTotal: calculatedTotals.taxTotal,
        roundOffAdjustment: 0,
        grandTotal: calculatedGrandTotal,
        taxBreakdown: calculatedTotals.taxBreakdown,
      });

      toast.success("Calculation saved successfully!");
    } catch (error) {
      toast.error("Failed to save calculation");
      console.error(error);
    } finally {
      setIsSaving(false);
    }
  };

  const clearInvoice = (invoiceId: string) => {
    setInvoices(invoices.map(inv => 
      inv.id === invoiceId ? { ...inv, lineItems: [] } : inv
    ));
    toast.success("All items cleared");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img
              src="/logo.svg"
              alt="Logo"
              className="h-10 w-10 cursor-pointer"
              onClick={() => navigate("/")}
            />
            <div>
              <h1 className="text-xl font-bold tracking-tight">Invoice Calculator</h1>
              <p className="text-sm text-muted-foreground">Wholesale Costing Calculator</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {user?.email === "abhichtrvd@gmail.com" && (
              <Button variant="outline" size="sm" onClick={() => navigate("/dashboard")}>
                <Settings className="h-4 w-4 mr-2" />
                Dashboard
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => signOut()}>
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Controls */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <Button onClick={addInvoice} size="lg">
                <Plus className="h-4 w-4 mr-2" />
                Add Invoice
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="cgst-toggle">Split CGST/SGST:</Label>
              <Select
                value={enableCgstSgst ? "yes" : "no"}
                onValueChange={(val) => setEnableCgstSgst(val === "yes")}
              >
                <SelectTrigger id="cgst-toggle" className="w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="yes">Yes</SelectItem>
                  <SelectItem value="no">No</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {invoices.length === 0 ? (
            <Card className="py-16">
              <CardContent className="flex flex-col items-center justify-center text-center">
                <CalcIcon className="h-16 w-16 text-muted-foreground mb-4" />
                <h3 className="text-xl font-semibold mb-2">No invoices added yet</h3>
                <p className="text-muted-foreground mb-4">
                  Click "Add Invoice" to start calculating
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              {invoices.map((invoice) => {
                const results = calculateResults(invoice.lineItems);
                const totals = calculateInvoiceTotals(results.map(r => ({
                  netTaxable: r.netTaxable,
                  taxAmount: r.taxAmount,
                  taxRate: r.taxRate,
                })));
                const grandTotal = roundToTwo(totals.netTaxableTotal + totals.taxTotal);

                return (
                  <Card key={invoice.id}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleInvoiceExpand(invoice.id)}
                          >
                            {invoice.isExpanded ? (
                              <ChevronUp className="h-5 w-5" />
                            ) : (
                              <ChevronDown className="h-5 w-5" />
                            )}
                          </Button>
                          <div className="flex-1">
                            <Input
                              value={invoice.name}
                              onChange={(e) => updateInvoiceName(invoice.id, e.target.value)}
                              className="font-semibold text-lg h-9 mb-1"
                              placeholder="Invoice name"
                            />
                            <CardDescription>
                              {invoice.lineItems.length} item(s) • Grand Total: ₹{grandTotal.toFixed(2)}
                            </CardDescription>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {invoice.lineItems.length > 0 && (
                            <>
                              <Button onClick={() => clearInvoice(invoice.id)} variant="outline" size="sm">
                                <Trash2 className="h-4 w-4 mr-2" />
                                Clear All
                              </Button>
                              <Button onClick={() => saveInvoiceCalculation(invoice)} variant="default" size="sm" disabled={isSaving}>
                                {isSaving ? (
                                  <>
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    Saving...
                                  </>
                                ) : (
                                  <>
                                    <FileText className="h-4 w-4 mr-2" />
                                    Save
                                  </>
                                )}
                              </Button>
                            </>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeInvoice(invoice.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>

                    {invoice.isExpanded && (
                      <CardContent>
                        <div className="space-y-4">
                          <Button onClick={() => addLineItem(invoice.id)} size="sm">
                            <Plus className="h-4 w-4 mr-2" />
                            Add Line Item
                          </Button>

                          {invoice.lineItems.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                              No line items yet. Click "Add Line Item" to start.
                            </div>
                          ) : (
                            <>
                              {/* Line Items */}
                              <div className="space-y-4">
                                {invoice.lineItems.map((item, index) => (
                                  <Card key={item.id}>
                                    <CardHeader className="pb-3">
                                      <div className="flex items-center justify-between">
                                        <CardTitle className="text-lg">Line Item #{index + 1}</CardTitle>
                                        <div className="flex items-center gap-2">
                                          <Button
                                            variant={item.reverseCalcMode ? "default" : "outline"}
                                            size="sm"
                                            onClick={() => toggleReverseCalc(invoice.id, item.id)}
                                          >
                                            {item.reverseCalcMode ? "Reverse Calc ON" : "Reverse Calc OFF"}
                                          </Button>
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => removeLineItem(invoice.id, item.id)}
                                          >
                                            <Trash2 className="h-4 w-4" />
                                          </Button>
                                        </div>
                                      </div>
                                    </CardHeader>
                                    <CardContent>
                                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                                        {/* Product Info */}
                                        <div>
                                          <Label className="text-xs">Product Name</Label>
                                          <Input
                                            value={item.productName}
                                            onChange={(e) => updateLineItem(invoice.id, item.id, { productName: e.target.value })}
                                            placeholder="Enter product"
                                            className="h-9"
                                          />
                                        </div>
                                        <div>
                                          <Label className="text-xs">Pack Size</Label>
                                          <Input
                                            value={item.packSize}
                                            onChange={(e) => updateLineItem(invoice.id, item.id, { packSize: e.target.value })}
                                            placeholder="e.g., 10x10"
                                            className="h-9"
                                          />
                                        </div>
                                        <div>
                                          <Label className="text-xs">Company Name</Label>
                                          <Input
                                            value={item.companyName}
                                            onChange={(e) => updateLineItem(invoice.id, item.id, { companyName: e.target.value })}
                                            placeholder="Enter company"
                                            className="h-9"
                                          />
                                        </div>
                                        <div>
                                          <Label className="text-xs">MRP (₹)</Label>
                                          <Input
                                            type="number"
                                            step="0.01"
                                            value={item.mrp || ""}
                                            onChange={(e) => {
                                              const val = e.target.value === "" ? 0 : Number(e.target.value);
                                              updateLineItem(invoice.id, item.id, { mrp: val });
                                            }}
                                            placeholder="0.00"
                                            className="h-9"
                                          />
                                        </div>
                                        <div>
                                          <Label className="text-xs">Quantity</Label>
                                          <Input
                                            type="number"
                                            value={item.qty || ""}
                                            onChange={(e) => {
                                              const val = e.target.value === "" ? 0 : parseInt(e.target.value, 10);
                                              updateLineItem(invoice.id, item.id, { qty: val });
                                            }}
                                            placeholder="1"
                                            className="h-9"
                                          />
                                        </div>

                                        {/* Dealer Discount */}
                                        <div className="col-span-2 grid grid-cols-2 gap-2">
                                          <div>
                                            <Label className="text-xs">Dealer Disc Type</Label>
                                            <Select
                                              value={item.dealerDiscountType}
                                              onValueChange={(val: "percent" | "amount") => 
                                                updateLineItem(invoice.id, item.id, { dealerDiscountType: val })
                                              }
                                            >
                                              <SelectTrigger className="h-9">
                                                <SelectValue />
                                              </SelectTrigger>
                                              <SelectContent>
                                                <SelectItem value="percent">%</SelectItem>
                                                <SelectItem value="amount">₹</SelectItem>
                                              </SelectContent>
                                            </Select>
                                          </div>
                                          <div>
                                            <Label className="text-xs">
                                              {item.dealerDiscountType === "percent" ? "Dealer Disc (%)" : "Dealer Disc (₹)"}
                                            </Label>
                                            <Input
                                              type="number"
                                              step="0.01"
                                              value={
                                                item.dealerDiscountType === "percent"
                                                  ? item.dealerDiscountPct || ""
                                                  : item.dealerDiscountAmount || ""
                                              }
                                              onChange={(e) => {
                                                const val = e.target.value === "" ? 0 : Number(e.target.value);
                                                updateLineItem(invoice.id, item.id, 
                                                  item.dealerDiscountType === "percent"
                                                    ? { dealerDiscountPct: val }
                                                    : { dealerDiscountAmount: val }
                                                );
                                              }}
                                              placeholder="0"
                                              className="h-9"
                                            />
                                          </div>
                                        </div>

                                        {/* Scheme Discount */}
                                        <div className="col-span-2 grid grid-cols-2 gap-2">
                                          <div>
                                            <Label className="text-xs">Scheme Disc Type</Label>
                                            <Select
                                              value={item.schemeDiscType}
                                              onValueChange={(val: "percent" | "amount") => 
                                                updateLineItem(invoice.id, item.id, { schemeDiscType: val })
                                              }
                                            >
                                              <SelectTrigger className="h-9">
                                                <SelectValue />
                                              </SelectTrigger>
                                              <SelectContent>
                                                <SelectItem value="percent">%</SelectItem>
                                                <SelectItem value="amount">₹</SelectItem>
                                              </SelectContent>
                                            </Select>
                                          </div>
                                          <div>
                                            <Label className="text-xs">
                                              {item.schemeDiscType === "percent" ? "Scheme Disc (%)" : "Scheme Disc (₹)"}
                                            </Label>
                                            <Input
                                              type="number"
                                              step="0.01"
                                              value={
                                                item.schemeDiscType === "percent"
                                                  ? item.schemeDiscPct || ""
                                                  : item.schemeDiscAmount || ""
                                              }
                                              onChange={(e) => {
                                                const val = e.target.value === "" ? 0 : Number(e.target.value);
                                                updateLineItem(invoice.id, item.id, 
                                                  item.schemeDiscType === "percent"
                                                    ? { schemeDiscPct: val }
                                                    : { schemeDiscAmount: val }
                                                );
                                              }}
                                              placeholder="0"
                                              className="h-9"
                                            />
                                          </div>
                                        </div>

                                        {/* Additional Discount or Target Net Taxable */}
                                        {!item.reverseCalcMode ? (
                                          <div className="col-span-2 grid grid-cols-2 gap-2">
                                            <div>
                                              <Label className="text-xs">Additional Disc Type</Label>
                                              <Select
                                                value={item.additionalDiscType}
                                                onValueChange={(val: "percent" | "amount") => 
                                                  updateLineItem(invoice.id, item.id, { additionalDiscType: val })
                                                }
                                              >
                                                <SelectTrigger className="h-9">
                                                  <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                  <SelectItem value="percent">%</SelectItem>
                                                  <SelectItem value="amount">₹</SelectItem>
                                                </SelectContent>
                                              </Select>
                                            </div>
                                            <div>
                                              <Label className="text-xs">
                                                {item.additionalDiscType === "percent" ? "Additional Disc (%)" : "Additional Disc (₹)"}
                                              </Label>
                                              <Input
                                                type="number"
                                                step="0.01"
                                                value={
                                                  item.additionalDiscType === "percent"
                                                    ? item.additionalDiscPct || ""
                                                    : item.additionalDiscAmount || ""
                                                }
                                                onChange={(e) => {
                                                  const val = e.target.value === "" ? 0 : Number(e.target.value);
                                                  updateLineItem(invoice.id, item.id, 
                                                    item.additionalDiscType === "percent"
                                                      ? { additionalDiscPct: val }
                                                      : { additionalDiscAmount: val }
                                                  );
                                                }}
                                                placeholder="0"
                                                className="h-9"
                                              />
                                            </div>
                                          </div>
                                        ) : (
                                          <div className="col-span-2">
                                            <Label className="text-xs">Target Net Taxable (₹)</Label>
                                            <Input
                                              type="number"
                                              step="0.01"
                                              value={item.targetNetTaxable || ""}
                                              onChange={(e) => {
                                                const val = e.target.value === "" ? 0 : Number(e.target.value);
                                                updateLineItem(invoice.id, item.id, { targetNetTaxable: val });
                                              }}
                                              placeholder="Enter net taxable"
                                              className="border-primary h-9"
                                            />
                                          </div>
                                        )}

                                        {/* Tax & Profit */}
                                        <div>
                                          <Label className="text-xs">Tax Rate (%)</Label>
                                          <Input
                                            type="number"
                                            step="0.01"
                                            value={item.taxRate || ""}
                                            onChange={(e) => {
                                              const val = e.target.value === "" ? 0 : roundToTwo(Number(e.target.value));
                                              updateLineItem(invoice.id, item.id, { taxRate: val });
                                            }}
                                            placeholder="0"
                                            className="h-9"
                                          />
                                        </div>
                                        <div>
                                          <Label className="text-xs">Profit Margin (%)</Label>
                                          <Input
                                            type="number"
                                            step="0.01"
                                            value={item.profitMarginPct || ""}
                                            onChange={(e) => {
                                              const val = e.target.value === "" ? undefined : Number(e.target.value);
                                              updateLineItem(invoice.id, item.id, { profitMarginPct: val });
                                            }}
                                            placeholder="Optional"
                                            className="h-9"
                                          />
                                        </div>
                                      </div>

                                      {/* Calculated Results */}
                                      {results[index] && (
                                        <div className="mt-4 pt-4 border-t">
                                          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 text-sm">
                                            <div>
                                              <p className="text-muted-foreground text-xs">DP</p>
                                              <p className="font-semibold">₹{results[index].dp.toFixed(2)}</p>
                                            </div>
                                            <div>
                                              <p className="text-muted-foreground text-xs">Order Amount</p>
                                              <p className="font-semibold">₹{results[index].orderAmount.toFixed(2)}</p>
                                            </div>
                                            <div>
                                              <p className="text-muted-foreground text-xs">Net Taxable</p>
                                              <p className="font-semibold">₹{results[index].netTaxable.toFixed(2)}</p>
                                            </div>
                                            <div>
                                              <p className="text-muted-foreground text-xs">Tax Amount</p>
                                              <p className="font-semibold">₹{results[index].taxAmount.toFixed(2)}</p>
                                            </div>
                                            {enableCgstSgst && results[index].cgst !== undefined && (
                                              <>
                                                <div>
                                                  <p className="text-muted-foreground text-xs">CGST</p>
                                                  <p className="font-semibold">₹{results[index].cgst!.toFixed(2)}</p>
                                                </div>
                                                <div>
                                                  <p className="text-muted-foreground text-xs">SGST</p>
                                                  <p className="font-semibold">₹{results[index].sgst!.toFixed(2)}</p>
                                                </div>
                                              </>
                                            )}
                                            <div>
                                              <p className="text-muted-foreground text-xs">Line Total</p>
                                              <p className="font-semibold text-primary">₹{results[index].lineTotal.toFixed(2)}</p>
                                            </div>
                                            {results[index].suggestedPrice && (
                                              <div>
                                                <p className="text-muted-foreground text-xs">Suggested Price</p>
                                                <p className="font-semibold text-green-600">₹{results[index].suggestedPrice!.toFixed(2)}</p>
                                              </div>
                                            )}
                                            
                                            {item.reverseCalcMode && 'inferredAdditionalDiscPct' in results[index] && (
                                              <>
                                                <div className="col-span-2 bg-primary/5 p-2 rounded">
                                                  <p className="text-muted-foreground text-xs">Calculated Additional Disc</p>
                                                  <p className="font-semibold text-primary">
                                                    {(results[index] as any).inferredAdditionalDiscPct.toFixed(2)}% (₹{(results[index] as any).inferredAdditionalDiscAmount.toFixed(2)})
                                                  </p>
                                                </div>
                                              </>
                                            )}
                                          </div>
                                        </div>
                                      )}
                                    </CardContent>
                                  </Card>
                                ))}
                              </div>

                              {/* Summary */}
                              <Card>
                                <CardHeader>
                                  <CardTitle>Summary</CardTitle>
                                  <CardDescription>Total calculations for this invoice</CardDescription>
                                </CardHeader>
                                <CardContent>
                                  <div className="space-y-3">
                                    <div className="flex justify-between text-lg">
                                      <span className="text-muted-foreground">Net Taxable Total:</span>
                                      <span className="font-semibold">₹{totals.netTaxableTotal.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between text-lg">
                                      <span className="text-muted-foreground">Tax Total:</span>
                                      <span className="font-semibold">₹{totals.taxTotal.toFixed(2)}</span>
                                    </div>
                                    
                                    {totals.taxBreakdown.length > 0 && (
                                      <div className="pl-4 space-y-1">
                                        {totals.taxBreakdown.map((tb, idx) => (
                                          <div key={idx} className="flex justify-between text-sm text-muted-foreground">
                                            <span>Tax @ {tb.taxRate}%:</span>
                                            <span>₹{tb.taxAmount.toFixed(2)}</span>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                    
                                    <Separator />
                                    <div className="flex justify-between text-2xl">
                                      <span className="font-bold">Grand Total:</span>
                                      <span className="font-bold text-primary">₹{grandTotal.toFixed(2)}</span>
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                            </>
                          )}
                        </div>
                      </CardContent>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}