import React, { useState } from "react";
import PetSection from "@/components/pet/PetSection";
import AccountSummary from "@/components/finance/AccountSummary";
import CategorySpending from "@/components/finance/CategorySpending";
import TransactionSection from "@/components/finance/TransactionSection";
import BudgetSetupForm from "@/components/finance/BudgetSetupForm";
import { useFinance } from "@/context/FinanceContext";
import { usePet } from "@/context/PetContext";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";

export default function Home() {
  const { isLoading: isFinanceLoading, account, hasBudgetSetup, updateBudget, budget } = useFinance();
  const { isLoading: isPetLoading, refreshPet } = usePet();
  const [budgetSetupOpen, setBudgetSetupOpen] = useState(!hasBudgetSetup);
  const [activeTab, setActiveTab] = useState<string>("pet");
  
  const isLoading = isFinanceLoading || isPetLoading;
  
  const handleBudgetSetupComplete = () => {
    setBudgetSetupOpen(false);
  };
  
  const handleEndWeek = async () => {
    try {
      if (window.confirm("Are you sure you want to end the current week? This will reset your weekly budget tracking.")) {
        // Get the current budget
        const currentBudget = await updateBudget({
          weeklyBudget: hasBudgetSetup ? budget?.weeklyBudget || 2500 : 2500,
          weeklySavingsGoal: hasBudgetSetup ? budget?.weeklySavingsGoal || 500 : 500
        });
        
        // Refresh the pet - this will update all pet stats
        await refreshPet();
        
        // Show success message
        alert("Week has been ended successfully! Weekly budget tracking has been reset.");
      }
    } catch (error) {
      console.error("Error ending week:", error);
      alert("Failed to end week. Please try again.");
    }
  };
  
  return (
    <div className="min-h-screen flex flex-col" data-bind="app">
      {/* Header */}
      <header className="bg-primary text-white shadow-md">
        <div className="container mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <i className="ri-money-dollar-circle-line text-2xl"></i>
            <h1 className="text-xl font-nunito font-bold">Finny</h1>
          </div>
          <div className="flex items-center space-x-4">
            {isLoading ? (
              <Skeleton className="h-6 w-48 bg-white/20" />
            ) : (
              <span className="hidden md:block">{`Account: ${account || "-"}`}</span>
            )}
            <button 
              className="bg-white/20 hover:bg-white/30 p-2 rounded-full transition"
              onClick={() => setBudgetSetupOpen(true)}
              title="Set Budget"
            >
              <i className="ri-settings-3-line"></i>
            </button>
          </div>
        </div>
      </header>

      {/* Budget Setup Dialog */}
      <Dialog open={budgetSetupOpen} onOpenChange={setBudgetSetupOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogTitle>Set Your Budget</DialogTitle>
          <BudgetSetupForm onComplete={handleBudgetSetupComplete} />
        </DialogContent>
      </Dialog>

      {/* Main Content */}
      <main className="flex-grow container mx-auto px-4 py-6">
        <Tabs defaultValue="pet" value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="flex justify-between items-center mb-4">
            <TabsList className="grid grid-cols-4 w-max">
              <TabsTrigger value="pet">Pet Dashboard</TabsTrigger>
              <TabsTrigger value="transactions">Transactions</TabsTrigger>
              <TabsTrigger value="account">Account Summary</TabsTrigger>
              <TabsTrigger value="spending">Category Spending</TabsTrigger>
            </TabsList>
            
            <Button 
              variant="outline" 
              className="bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100"
              onClick={handleEndWeek}
            >
              End Week
            </Button>
          </div>
          
          <TabsContent value="pet" className="mt-2">
            <div className="max-w-4xl mx-auto">
              <PetSection />
            </div>
          </TabsContent>
          
          <TabsContent value="transactions" className="mt-2">
            <div className="max-w-4xl mx-auto">
              <TransactionSection />
            </div>
          </TabsContent>
          
          <TabsContent value="account" className="mt-2">
            <div className="max-w-4xl mx-auto">
              <AccountSummary />
            </div>
          </TabsContent>
          
          <TabsContent value="spending" className="mt-2">
            <div className="max-w-4xl mx-auto">
              <CategorySpending />
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-4">
        <div className="container mx-auto px-4 flex flex-col md:flex-row justify-between items-center text-sm text-gray-600">
          <div className="mb-2 md:mb-0">
            <p>© 2023 Finny. All rights reserved.</p>
          </div>
          <div className="flex space-x-4">
            <a href="#" className="hover:text-primary">Privacy Policy</a>
            <a href="#" className="hover:text-primary">Terms of Service</a>
            <a href="#" className="hover:text-primary">Help & Support</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
