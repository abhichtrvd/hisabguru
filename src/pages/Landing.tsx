import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { motion } from "framer-motion";
import { Calculator, FileText, TrendingUp, Zap, Settings } from "lucide-react";
import { useNavigate } from "react-router";

export default function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isSuperAdmin = user?.email === "abhichtrvd@gmail.com";

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/logo.svg" alt="Logo" className="h-10 w-10" />
            <span className="text-xl font-bold tracking-tight">Invoice Calc Pro</span>
          </div>
          <div className="flex items-center gap-2">
            {user ? (
              <>
                {isSuperAdmin && (
                  <Button variant="outline" onClick={() => navigate("/dashboard")}>
                    <Settings className="h-4 w-4 mr-2" />
                    Admin Panel
                  </Button>
                )}
                <Button onClick={() => navigate("/calculator")}>
                  Go to Calculator
                </Button>
              </>
            ) : (
              <Button onClick={() => navigate("/auth")}>
                Get Started
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="flex justify-center mb-6">
            <div className="p-4 bg-primary/10 rounded-2xl">
              <Calculator className="h-16 w-16 text-primary" />
            </div>
          </div>
          
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight mb-6">
            Wholesale Costing
            <br />
            <span className="text-primary">Made Simple</span>
          </h1>
          
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Calculate complex pricing with multiple discount types, tax splits, and profit margins in real-time. 
            Perfect for pharma and wholesale businesses.
          </p>
          
          <div className="flex gap-4 justify-center">
            <Button size="lg" onClick={() => navigate(user ? "/calculator" : "/auth")}>
              <Zap className="mr-2 h-5 w-5" />
              Start Calculating
            </Button>
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="container mx-auto px-4 py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          <div className="text-center p-6 border rounded-lg bg-card">
            <div className="flex justify-center mb-4">
              <div className="p-3 bg-blue-500/10 rounded-lg">
                <FileText className="h-8 w-8 text-blue-500" />
              </div>
            </div>
            <h3 className="text-xl font-semibold mb-2">Multi-Line Items</h3>
            <p className="text-muted-foreground">
              Add unlimited products with individual pricing, discounts, and tax rates
            </p>
          </div>

          <div className="text-center p-6 border rounded-lg bg-card">
            <div className="flex justify-center mb-4">
              <div className="p-3 bg-green-500/10 rounded-lg">
                <TrendingUp className="h-8 w-8 text-green-500" />
              </div>
            </div>
            <h3 className="text-xl font-semibold mb-2">Complex Discounts</h3>
            <p className="text-muted-foreground">
              Handle dealer, scheme, and additional discounts with percent or amount options
            </p>
          </div>

          <div className="text-center p-6 border rounded-lg bg-card">
            <div className="flex justify-center mb-4">
              <div className="p-3 bg-orange-500/10 rounded-lg">
                <Calculator className="h-8 w-8 text-orange-500" />
              </div>
            </div>
            <h3 className="text-xl font-semibold mb-2">Real-Time Calculations</h3>
            <p className="text-muted-foreground">
              See instant results with CGST/SGST splits, profit margins, and suggested pricing
            </p>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t mt-20">
        <div className="container mx-auto px-4 py-8 text-center text-sm text-muted-foreground">
          <p>Built with ❤️ for wholesale businesses</p>
        </div>
      </footer>
    </div>
  );
}