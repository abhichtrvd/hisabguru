import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { api } from "@/convex/_generated/api";
import { useQuery } from "convex/react";
import { FileText, Plus, Settings, Users, Package, Loader2, Building2 } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router";
import { useEffect } from "react";

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const workspace = useQuery(api.workspaces.getCurrent, {});
  const invoices = useQuery(api.invoices.list, {});
  const customers = useQuery(api.customers.list, {});
  const products = useQuery(api.products.list, {});

  useEffect(() => {
    if (user === null) {
      navigate("/auth");
    }
  }, [user, navigate]);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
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
              <h1 className="text-xl font-bold tracking-tight">Admin Dashboard</h1>
              <p className="text-sm text-muted-foreground">
                {workspace?.name || "Loading..."} {isSuperAdmin && "• Super Admin"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/calculator")}>
              Go to Calculator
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
              Welcome back, {user.name || user.email || "Admin"}!
            </h2>
            <p className="text-muted-foreground">
              Manage your workspace and view business metrics.
            </p>
          </div>

          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <FileText className="h-8 w-8 text-blue-500" />
                </div>
              </CardHeader>
              <CardContent>
                <h3 className="font-semibold text-lg">Total Invoices</h3>
                <p className="text-3xl font-bold mt-2">
                  {invoices === undefined ? (
                    <Loader2 className="h-6 w-6 animate-spin inline" />
                  ) : (
                    invoices.length
                  )}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Users className="h-8 w-8 text-green-500" />
                </div>
              </CardHeader>
              <CardContent>
                <h3 className="font-semibold text-lg">Customers</h3>
                <p className="text-3xl font-bold mt-2">
                  {customers === undefined ? (
                    <Loader2 className="h-6 w-6 animate-spin inline" />
                  ) : (
                    customers.length
                  )}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Package className="h-8 w-8 text-orange-500" />
                </div>
              </CardHeader>
              <CardContent>
                <h3 className="font-semibold text-lg">Products</h3>
                <p className="text-3xl font-bold mt-2">
                  {products === undefined ? (
                    <Loader2 className="h-6 w-6 animate-spin inline" />
                  ) : (
                    products.length
                  )}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Building2 className="h-8 w-8 text-purple-500" />
                </div>
              </CardHeader>
              <CardContent>
                <h3 className="font-semibold text-lg">Workspace</h3>
                <p className="text-sm font-semibold mt-2 capitalize">
                  {workspace?.plan || "Loading..."} Plan
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Invoice Stats */}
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

          {/* Workspace Info */}
          <Card>
            <CardHeader>
              <CardTitle>Workspace Information</CardTitle>
              <CardDescription>Current workspace details</CardDescription>
            </CardHeader>
            <CardContent>
              {workspace === undefined ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
              ) : workspace === null ? (
                <div className="text-center py-8 text-muted-foreground">
                  No workspace found
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Workspace Name:</span>
                    <span className="font-semibold">{workspace.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Plan:</span>
                    <span className="font-semibold capitalize">{workspace.plan}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Max Users:</span>
                    <span className="font-semibold">{workspace.maxUsers}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Status:</span>
                    <span className="font-semibold">{workspace.isActive ? "Active" : "Inactive"}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}