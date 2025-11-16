import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { api } from "@/convex/_generated/api";
import { useQuery } from "convex/react";
import { FileText, Plus, Settings, Users, Package, Loader2, Building2 } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router";

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const workspace = useQuery(api.workspaces.getCurrent, {});
  const invoices = useQuery(api.invoices.list, {});
  const customers = useQuery(api.customers.list, {});
  const products = useQuery(api.products.list, {});

  if (!user) {
    navigate("/auth");
    return null;
  }

  const draftInvoices = invoices?.filter((inv) => inv.status === "draft") || [];
  const finalizedInvoices = invoices?.filter((inv) => inv.status === "finalized") || [];
  const isSuperAdmin = user.email === "abhichtrvd@gmail.com";

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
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
              <p className="text-sm text-muted-foreground">
                {workspace?.name || "Loading..."} {isSuperAdmin && "• Super Admin"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => navigate("/settings")}>
              <Settings className="h-4 w-4 mr-2" />
              Settings
            </Button>
            <Button variant="outline" size="sm" onClick={() => signOut()}>
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Welcome Section */}
          <div className="mb-8">
            <h2 className="text-3xl font-bold tracking-tight mb-2">
              Welcome back, {user.name || "User"}!
            </h2>
            <p className="text-muted-foreground">
              Manage your invoices, customers, and products from your dashboard.
            </p>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate("/invoice/new")}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Plus className="h-8 w-8 text-primary" />
                </div>
              </CardHeader>
              <CardContent>
                <h3 className="font-semibold text-lg">New Invoice</h3>
                <p className="text-sm text-muted-foreground">Create a new invoice</p>
              </CardContent>
            </Card>

            <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate("/invoices")}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <FileText className="h-8 w-8 text-blue-500" />
                </div>
              </CardHeader>
              <CardContent>
                <h3 className="font-semibold text-lg">View Invoices</h3>
                <p className="text-sm text-muted-foreground">
                  {invoices === undefined ? (
                    <Loader2 className="h-4 w-4 animate-spin inline" />
                  ) : (
                    `${invoices.length} total invoices`
                  )}
                </p>
              </CardContent>
            </Card>

            <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate("/customers")}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Users className="h-8 w-8 text-green-500" />
                </div>
              </CardHeader>
              <CardContent>
                <h3 className="font-semibold text-lg">Customers</h3>
                <p className="text-sm text-muted-foreground">
                  {customers === undefined ? (
                    <Loader2 className="h-4 w-4 animate-spin inline" />
                  ) : (
                    `${customers.length} customers`
                  )}
                </p>
              </CardContent>
            </Card>

            <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate("/products")}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Package className="h-8 w-8 text-orange-500" />
                </div>
              </CardHeader>
              <CardContent>
                <h3 className="font-semibold text-lg">Products</h3>
                <p className="text-sm text-muted-foreground">
                  {products === undefined ? (
                    <Loader2 className="h-4 w-4 animate-spin inline" />
                  ) : (
                    `${products.length} products`
                  )}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card>
              <CardHeader>
                <CardTitle>Draft Invoices</CardTitle>
                <CardDescription>Invoices in progress</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold">{draftInvoices.length}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Finalized Invoices</CardTitle>
                <CardDescription>Ready to send</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold">{finalizedInvoices.length}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Total Revenue</CardTitle>
                <CardDescription>From finalized invoices</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold">
                  ₹{finalizedInvoices.reduce((sum, inv) => sum + inv.grandTotal, 0).toFixed(2)}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Invoices */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Invoices</CardTitle>
              <CardDescription>Your latest invoices</CardDescription>
            </CardHeader>
            <CardContent>
              {invoices === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
              ) : invoices.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No invoices yet. Create your first invoice!
                </div>
              ) : (
                <div className="space-y-4">
                  {invoices.slice(0, 5).map((invoice) => (
                    <div
                      key={invoice._id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent cursor-pointer transition-colors"
                      onClick={() => navigate(`/invoice/${invoice._id}`)}
                    >
                      <div>
                        <div className="font-semibold">{invoice.invoiceNo}</div>
                        <div className="text-sm text-muted-foreground">{invoice.customerName}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold">₹{invoice.grandTotal.toFixed(2)}</div>
                        <div className="text-sm text-muted-foreground capitalize">{invoice.status}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}
