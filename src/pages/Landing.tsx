import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { motion } from "framer-motion";
import { Calculator, FileText, TrendingUp, Zap, Settings } from "lucide-react";
import { useNavigate } from "react-router";

export default function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isSuperAdmin = user?.email === "abhichtrvd@gmail.com";
  const canAccessAdmin = isSuperAdmin || !!user?.isCoreAdmin;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-3 md:py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 md:gap-3">
            <img src="/logo.svg" alt="Logo" className="h-8 w-8 md:h-10 md:w-10 cursor-pointer" onClick={() => navigate("/")} />
            <span className="text-lg md:text-xl font-bold tracking-tight">Invoice Calc Pro</span>
          </div>
          <div className="flex items-center gap-2">
            {user ? (
              <>
                {canAccessAdmin && (
                  <Button variant="outline" size="sm" onClick={() => navigate("/dashboard")} className="hidden sm:flex">
                    <Settings className="h-4 w-4 sm:mr-2" />
                    <span className="hidden sm:inline">Admin Panel</span>
                  </Button>
                )}
                <Button size="sm" onClick={() => navigate("/calculator")}>
                  <span className="hidden sm:inline">Go to Calculator</span>
                  <span className="sm:hidden">Calculator</span>
                </Button>
              </>
            ) : (
              <Button size="sm" onClick={() => navigate("/auth")}>
                Get Started
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-12 md:py-20 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="flex justify-center mb-4 md:mb-6">
            <div className="p-3 md:p-4 bg-primary/10 rounded-2xl">
              <Calculator className="h-12 w-12 md:h-16 md:w-16 text-primary" />
            </div>
          </div>
          
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-4 md:mb-6 px-4">
            Wholesale Costing
            <br />
            <span className="text-primary">Made Simple</span>
          </h1>
          
          <p className="text-base md:text-xl text-muted-foreground mb-6 md:mb-8 max-w-2xl mx-auto px-4">
            Calculate complex pricing with multiple discount types, tax splits, and profit margins in real-time. 
            Perfect for pharma and wholesale businesses.
          </p>
          
          <div className="flex gap-4 justify-center px-4">
            <Button size="lg" onClick={() => navigate(user ? "/calculator" : "/auth")} className="w-full sm:w-auto">
              <Zap className="mr-2 h-5 w-5" />
              Start Calculating
            </Button>
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="container mx-auto px-4 py-12 md:py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8"
        >
          <div className="text-center p-6 border rounded-lg bg-card">
            <div className="flex justify-center mb-4">
              <div className="p-3 bg-blue-500/10 rounded-lg">
                <FileText className="h-8 w-8 text-blue-500" />
              </div>
            </div>
            <h3 className="text-xl font-semibold mb-2">Multi-Line Items</h3>
            <p className="text-muted-foreground text-sm md:text-base">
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
            <p className="text-muted-foreground text-sm md:text-base">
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
            <p className="text-muted-foreground text-sm md:text-base">
              See instant results with CGST/SGST splits, profit margins, and suggested pricing
            </p>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t mt-12 md:mt-20">
        <div className="container mx-auto px-4 py-6 md:py-8 text-center text-sm text-muted-foreground">
          <p>Built with ❤️ for wholesale businesses</p>
        </div>
      </footer>
    </div>
  );
}