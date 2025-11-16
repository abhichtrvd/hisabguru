// @ts-nocheck
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { api } from "@/convex/_generated/api";
import { useQuery, useMutation } from "@/lib/convex-helpers";
import { FileText, Plus, Settings, Users, Package, Loader2, Building2, TrendingUp, DollarSign, Download, Shield } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router";
import { useEffect } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { useState } from "react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  
  const isSuperAdmin = user?.email === "abhichtrvd@gmail.com";
  
  const workspace = useQuery(api.workspaces.getCurrent, {});
  const workspaces = useQuery(api.workspaces.list, {});
  const allWorkspaces = useQuery(api.workspaces.listAllWorkspaces, isSuperAdmin ? {} : "skip");
  const invoices = useQuery(api.invoices.list, {});
  const customers = useQuery(api.customers.list, {});
  const products = useQuery(api.products.list, {});
  const members = useQuery(api.workspaces.getMembers, workspace?._id ? { workspaceId: workspace._id } : "skip");
  const switchWorkspace = useMutation(api.workspaces.switchWorkspace);
  const resetWorkspaceData = useMutation(api.workspaces.resetWorkspaceData);
  const updateCompanyName = useMutation(api.workspaces.updateCompanyName);
  const suspendWorkspace = useMutation(api.workspaces.suspendWorkspace);
  const activateWorkspace = useMutation(api.workspaces.activateWorkspace);
  const deleteWorkspace = useMutation(api.workspaces.deleteWorkspace);
  
  const [selectedInvoice, setSelectedInvoice] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);
  const [showCompanyNameDialog, setShowCompanyNameDialog] = useState(false);
  const [companyName, setCompanyName] = useState("");
  
  const invoiceItems = useQuery(
    api.invoiceItems.listByInvoice,
    selectedInvoice ? { invoiceId: selectedInvoice as any } : "skip"
  );
  
  const selectedWorkspaceData = useQuery(
    api.workspaces.getWorkspaceData,
    selectedWorkspaceId ? { workspaceId: selectedWorkspaceId as any } : "skip"
  );

  const pendingUsers = useQuery(api.userApprovals.listPendingUsers, isSuperAdmin ? {} : "skip");
  const approveUser = useMutation(api.userApprovals.approveUser);
  const rejectUser = useMutation(api.userApprovals.rejectUser);
  const allUsers = useQuery(api.userApprovals.listAllUsers, isSuperAdmin ? {} : "skip");
  const elevateToCoreAdmin = useMutation(api.userApprovals.elevateToCoreAdmin);
  const revokeCoreAdmin = useMutation(api.userApprovals.revokeCoreAdmin);

  const handleSuspendWorkspace = async (workspaceId: string) => {
    try {
      await suspendWorkspace({ workspaceId: workspaceId as any });
      toast.success("Workspace suspended successfully");
    } catch (error) {
      toast.error("Failed to suspend workspace");
    }
  };

  const handleActivateWorkspace = async (workspaceId: string) => {
    try {
      await activateWorkspace({ workspaceId: workspaceId as any });
      toast.success("Workspace activated successfully");
    } catch (error) {
      toast.error("Failed to activate workspace");
    }
  };

  const handleDeleteWorkspace = async (workspaceId: string) => {
    try {
      await deleteWorkspace({ workspaceId: workspaceId as any });
      toast.success("Workspace deleted successfully");
      setSelectedWorkspaceId(null);
    } catch (error) {
      toast.error("Failed to delete workspace");
    }
  };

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
  const paidInvoices = invoices?.filter((inv) => inv.status === "paid") || [];

  const handleSwitchWorkspace = async (workspaceId: string) => {
    try {
      await switchWorkspace({ workspaceId: workspaceId as any });
      toast.success("Workspace switched successfully");
    } catch (error) {
      toast.error("Failed to switch workspace");
    }
  };

  const handleResetWorkspace = async () => {
    if (!workspace?._id) return;
    
    setIsResetting(true);
    try {
      await resetWorkspaceData({ workspaceId: workspace._id });
      toast.success("Workspace data reset successfully");
    } catch (error) {
      toast.error("Failed to reset workspace data");
    } finally {
      setIsResetting(false);
    }
  };

  const handleUpdateCompanyName = async () => {
    if (!workspace?._id || !companyName.trim()) return;
    
    try {
      await updateCompanyName({ workspaceId: workspace._id, companyName: companyName.trim() });
      toast.success("Company name updated successfully");
      setShowCompanyNameDialog(false);
      setCompanyName("");
    } catch (error) {
      toast.error("Failed to update company name");
    }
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
              <h1 className="text-xl font-bold tracking-tight">Admin Dashboard</h1>
              <p className="text-sm text-muted-foreground">
                {workspace?.name || "Loading..."}
                {isSuperAdmin && " • Super Admin"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/calculator")}>
              Go to Calculator
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm">
                  Reset Workspace
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete all invoices, customers, and products from this workspace.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleResetWorkspace} disabled={isResetting}>
                    {isResetting ? "Resetting..." : "Reset Workspace"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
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
          className="space-y-8"
        >
          {/* Welcome Section */}
          <div>
            <h2 className="text-3xl font-bold tracking-tight mb-2">
              Welcome back, {user.name || user.email || "Admin"}!
            </h2>
            <p className="text-muted-foreground">
              Here's an overview of your workspace and business metrics.
            </p>
          </div>

          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <FileText className="h-8 w-8 text-blue-500" />
                </div>
              </CardHeader>
              <CardContent>
                <h3 className="font-semibold text-lg text-muted-foreground">Total Invoices</h3>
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
                <h3 className="font-semibold text-lg text-muted-foreground">Customers</h3>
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
                <h3 className="font-semibold text-lg text-muted-foreground">Products</h3>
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
                <h3 className="font-semibold text-lg text-muted-foreground">Workspace Plan</h3>
                <p className="text-xl font-bold mt-2 capitalize">
                  {workspace?.plan || "Loading..."}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Invoice Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Draft Invoices</CardTitle>
                <CardDescription>In progress</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{draftInvoices.length}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Finalized Invoices</CardTitle>
                <CardDescription>Ready to send</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{finalizedInvoices.length}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Paid Invoices</CardTitle>
                <CardDescription>Completed</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-green-600">{paidInvoices.length}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  Total Revenue
                </CardTitle>
                <CardDescription>From finalized invoices</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-primary">
                  ₹{finalizedInvoices.reduce((sum, inv) => sum + inv.grandTotal, 0).toFixed(2)}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Saved Calculations - Super Admin Only */}
          {isSuperAdmin && invoices && invoices.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>All Saved Calculations</CardTitle>
                <CardDescription>View all calculations from all workspaces</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {invoices.map((invoice) => (
                    <div
                      key={invoice._id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent cursor-pointer transition-colors"
                      onClick={() => setSelectedInvoice(invoice._id)}
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <FileText className="h-5 w-5 text-muted-foreground" />
                          <div>
                            <p className="font-semibold">{invoice.invoiceNo}</p>
                            <p className="text-sm text-muted-foreground">
                              {invoice.customerName} • {new Date(invoice.invoiceDate).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-lg">₹{invoice.grandTotal.toFixed(2)}</p>
                        <p className="text-sm text-muted-foreground capitalize">{invoice.status}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Workspace Info & Members */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Your Role:</span>
                      <span className="font-semibold capitalize">{user.role}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Workspace Members</CardTitle>
                <CardDescription>Team members in this workspace</CardDescription>
              </CardHeader>
              <CardContent>
                {members === undefined ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin" />
                  </div>
                ) : members.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No members found
                  </div>
                ) : (
                  <div className="space-y-3">
                    {members.map((member) => (
                      <div key={member._id} className="flex items-center justify-between p-2 border rounded">
                        <div>
                          <p className="font-semibold">{member.user?.name || member.user?.email || "Unknown"}</p>
                          <p className="text-sm text-muted-foreground capitalize">{member.role}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Pending User Approvals - Super Admin Only */}
          {isSuperAdmin && (
            <Card>
              <CardHeader>
                <CardTitle>Pending User Approvals</CardTitle>
                <CardDescription>
                  {pendingUsers === undefined ? "Loading..." : 
                   pendingUsers.length === 0 ? "No pending user requests" : 
                   `${pendingUsers.length} new user(s) waiting for approval`}
                </CardDescription>
              </CardHeader>
              {pendingUsers && pendingUsers.length > 0 && (
                <CardContent>
                  <div className="space-y-3">
                    {pendingUsers.map((pendingUser) => (
                      <div key={pendingUser._id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <p className="font-semibold">{pendingUser.name || pendingUser.email || "Unknown User"}</p>
                          <p className="text-sm text-muted-foreground">{pendingUser.email}</p>
                          <p className="text-xs text-muted-foreground">
                            Registered: {new Date(pendingUser._creationTime).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={async () => {
                              try {
                                await approveUser({ userId: pendingUser._id });
                                toast.success("User approved successfully");
                              } catch (error) {
                                toast.error("Failed to approve user");
                              }
                            }}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={async () => {
                              try {
                                await rejectUser({ userId: pendingUser._id });
                                toast.success("User rejected");
                              } catch (error) {
                                toast.error("Failed to reject user");
                              }
                            }}
                          >
                            Reject
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              )}
            </Card>
          )}

          {/* User Management - Super Admin Only */}
          {isSuperAdmin && allUsers && (
            <Card>
              <CardHeader>
                <CardTitle>User Management</CardTitle>
                <CardDescription>
                  {allUsers === undefined ? "Loading..." : 
                   allUsers.length === 0 ? "No approved users yet" : 
                   `${allUsers.length} approved user(s)`}
                </CardDescription>
              </CardHeader>
              {allUsers && allUsers.length > 0 && (
                <CardContent>
                  <div className="space-y-3">
                    {allUsers.map((approvedUser) => (
                      <div key={approvedUser._id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-semibold">{approvedUser.name || approvedUser.email || "Unknown User"}</p>
                              {approvedUser.isCoreAdmin && (
                                <Shield className="h-4 w-4 text-primary" />
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">{approvedUser.email}</p>
                            <p className="text-xs text-muted-foreground capitalize">
                              Role: {approvedUser.role} {approvedUser.isCoreAdmin ? "• Core Admin" : ""}
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          {!approvedUser.isCoreAdmin ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={async () => {
                                try {
                                  await elevateToCoreAdmin({ userId: approvedUser._id });
                                  toast.success("User elevated to Core Admin");
                                } catch (error) {
                                  toast.error("Failed to elevate user");
                                }
                              }}
                            >
                              <Shield className="h-4 w-4 mr-2" />
                              Make Core Admin
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={async () => {
                                try {
                                  await revokeCoreAdmin({ userId: approvedUser._id });
                                  toast.success("Core Admin status revoked");
                                } catch (error) {
                                  toast.error("Failed to revoke status");
                                }
                              }}
                            >
                              Revoke Core Admin
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              )}
            </Card>
          )}

          {/* Super Admin: All Workspaces View with Actions */}
          {isSuperAdmin && allWorkspaces && allWorkspaces.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>All Company Accounts</CardTitle>
                <CardDescription>Manage all company workspaces</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {allWorkspaces.map((ws) => (
                    <div key={ws._id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <p className="font-semibold">{ws.companyName || ws.name}</p>
                        <p className="text-sm text-muted-foreground capitalize">
                          {ws.plan} plan • {ws.isActive ? "Active" : "Suspended"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedWorkspaceId(ws._id)}
                        >
                          View Data
                        </Button>
                        {ws.isActive ? (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="outline" size="sm">
                                Suspend
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Suspend Workspace?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will deactivate the workspace. Users won't be able to access it until reactivated.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleSuspendWorkspace(ws._id)}>
                                  Suspend
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleActivateWorkspace(ws._id)}
                          >
                            Activate
                          </Button>
                        )}
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="sm">
                              Delete
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Workspace Permanently?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This action cannot be undone. This will permanently delete the workspace and all associated data including invoices, customers, products, and members.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction 
                                onClick={() => handleDeleteWorkspace(ws._id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Delete Permanently
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Available Workspaces */}
          {workspaces && workspaces.length > 1 && (
            <Card>
              <CardHeader>
                <CardTitle>Switch Workspace</CardTitle>
                <CardDescription>You have access to multiple workspaces</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {workspaces.map((ws) => (
                    <Card
                      key={ws._id}
                      className={`cursor-pointer transition-all ${
                        ws._id === workspace?._id ? "border-primary bg-primary/5" : "hover:border-primary/50"
                      }`}
                      onClick={() => ws._id !== workspace?._id && handleSwitchWorkspace(ws._id)}
                    >
                      <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-semibold">{ws.name}</p>
                            <p className="text-sm text-muted-foreground capitalize">{ws.plan} plan</p>
                          </div>
                          {ws._id === workspace?._id && (
                            <div className="text-xs bg-primary text-primary-foreground px-2 py-1 rounded">
                              Current
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </motion.div>
      </main>

      {/* Company Name Dialog */}
      <Dialog open={showCompanyNameDialog} onOpenChange={setShowCompanyNameDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Company Name</DialogTitle>
            <DialogDescription>
              Enter your company or firm name
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Enter company name"
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowCompanyNameDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleUpdateCompanyName}>
                Save
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Workspace Data Dialog (Super Admin) */}
      <Dialog open={selectedWorkspaceId !== null} onOpenChange={(open) => !open && setSelectedWorkspaceId(null)}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle>Company Account Data</DialogTitle>
                <DialogDescription>
                  {selectedWorkspaceData?.workspace?.companyName || selectedWorkspaceData?.workspace?.name}
                </DialogDescription>
              </div>
              {selectedWorkspaceData && selectedWorkspaceData.invoices.length > 0 && (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      toast.info("PDF download feature coming soon");
                    }}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    PDF
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      toast.info("Excel download feature coming soon");
                    }}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Excel
                  </Button>
                </div>
              )}
            </div>
          </DialogHeader>
          {selectedWorkspaceData === undefined ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : selectedWorkspaceData ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="pt-6">
                    <p className="text-sm text-muted-foreground">Invoices</p>
                    <p className="text-2xl font-bold">{selectedWorkspaceData.invoices.length}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <p className="text-sm text-muted-foreground">Customers</p>
                    <p className="text-2xl font-bold">{selectedWorkspaceData.customers.length}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <p className="text-sm text-muted-foreground">Products</p>
                    <p className="text-2xl font-bold">{selectedWorkspaceData.products.length}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <p className="text-sm text-muted-foreground">Members</p>
                    <p className="text-2xl font-bold">{selectedWorkspaceData.memberCount}</p>
                  </CardContent>
                </Card>
              </div>
              
              <Card>
                <CardHeader>
                  <CardTitle>Recent Calculations</CardTitle>
                </CardHeader>
                <CardContent>
                  {selectedWorkspaceData.invoices.length === 0 ? (
                    <p className="text-center text-muted-foreground py-4">No calculations yet</p>
                  ) : (
                    <div className="space-y-2">
                      {selectedWorkspaceData.invoices.slice(0, 5).map((invoice) => (
                        <div 
                          key={invoice._id} 
                          className="flex justify-between p-3 border rounded cursor-pointer hover:bg-accent transition-colors"
                          onClick={() => setSelectedInvoice(invoice._id)}
                        >
                          <div>
                            <p className="font-semibold">{invoice.invoiceNo}</p>
                            <p className="text-sm text-muted-foreground">{invoice.customerName}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold">₹{invoice.grandTotal.toFixed(2)}</p>
                            <p className="text-sm text-muted-foreground capitalize">{invoice.status}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">No data found</div>
          )}
        </DialogContent>
      </Dialog>

      {/* Calculation Details Dialog */}
      <Dialog open={selectedInvoice !== null} onOpenChange={(open) => !open && setSelectedInvoice(null)}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Calculation Details</DialogTitle>
            <DialogDescription>
              {invoices?.find((inv) => inv._id === selectedInvoice)?.invoiceNo}
            </DialogDescription>
          </DialogHeader>
          {invoiceItems === undefined ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : invoiceItems && invoiceItems.length > 0 ? (
            <div className="space-y-4">
              {invoiceItems.map((item) => (
                <Card key={item._id}>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">
                      Line {item.lineNumber}: {item.productName}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                      <div>
                        <p className="text-muted-foreground">Pack Size</p>
                        <p className="font-semibold">{item.packSize}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">MRP</p>
                        <p className="font-semibold">₹{item.mrp.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Quantity</p>
                        <p className="font-semibold">{item.qty}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">DP</p>
                        <p className="font-semibold">₹{item.dp.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Order Amount</p>
                        <p className="font-semibold">₹{item.orderAmount.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Net Taxable</p>
                        <p className="font-semibold">₹{item.netTaxable.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Tax Rate</p>
                        <p className="font-semibold">{item.taxRate}%</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Tax Amount</p>
                        <p className="font-semibold">₹{item.taxAmount.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Line Total</p>
                        <p className="font-semibold text-primary">₹{item.lineTotal.toFixed(2)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              <Card>
                <CardHeader>
                  <CardTitle>Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const invoice = invoices?.find((inv) => inv._id === selectedInvoice);
                    return invoice ? (
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Net Taxable Total:</span>
                          <span className="font-semibold">₹{invoice.netTaxableTotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Tax Total:</span>
                          <span className="font-semibold">₹{invoice.taxTotal.toFixed(2)}</span>
                        </div>
                        <Separator />
                        <div className="flex justify-between text-lg">
                          <span className="font-bold">Grand Total:</span>
                          <span className="font-bold text-primary">₹{invoice.grandTotal.toFixed(2)}</span>
                        </div>
                      </div>
                    ) : null;
                  })()}
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">No items found</div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}