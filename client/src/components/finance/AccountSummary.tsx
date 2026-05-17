import React, { useState } from "react";
import { Progress } from "@/components/ui/progress";
import { useFinance } from "@/context/FinanceContext";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const AccountSummary: React.FC = () => {
  const { budget, balance, isLoading, optOutOfTracking, processWeekRollover } = useFinance();
  const { logoutMutation } = useAuth();
  const [, setLocation] = useLocation();
  const [isOptingOut, setIsOptingOut] = useState(false);
  const [isRollingOver, setIsRollingOver] = useState(false);
  
  // Calculate progress percentages
  const calculateBudgetProgress = () => {
    if (!budget) return 0;
    return Math.min(100, (budget.totalSpent / budget.weeklyBudget) * 100);
  };
  
  const calculateSavingsProgress = () => {
    if (!budget) return 0;
    return Math.min(100, (budget.currentSavings / budget.weeklySavingsGoal) * 100);
  };
  
  const formatCurrency = (amount: number | undefined) => {
    if (amount === undefined) return "₹0";
    return `₹${amount.toLocaleString('en-IN')}`;
  };
  
  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <div className="md:flex justify-between items-start">
          <div>
            <h2 className="text-xl font-nunito font-bold mb-2">Account Summary</h2>
            <p className="text-gray-600">Weekly overview of your finances</p>
          </div>
          <div className="mt-4 md:mt-0">
            <Skeleton className="h-6 w-24 mb-1" />
            <Skeleton className="h-8 w-36" />
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }
  
  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      <div className="md:flex justify-between items-start">
        <div>
          <h2 className="text-xl font-nunito font-bold mb-2">Account Summary</h2>
          <p className="text-gray-600">Weekly overview of your finances</p>
        </div>
        <div className="mt-4 md:mt-0">
          <span className="block text-sm text-gray-500">Current Balance</span>
          <span className="text-2xl font-bold">{formatCurrency(balance)}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
        <div className="bg-light rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Weekly Budget</span>
            <i className="ri-wallet-3-line text-primary"></i>
          </div>
          <div className="mt-2">
            <span className="text-lg font-bold">{formatCurrency(budget?.totalSpent)} / {formatCurrency(budget?.weeklyBudget)}</span>
            <Progress 
              value={calculateBudgetProgress()} 
              className="h-1.5 mt-2 bg-gray-200" 
              indicatorClassName="bg-primary" 
            />
            <span className="text-xs text-gray-500 mt-1 block">
              {budget?.totalSpent ? `${Math.round(calculateBudgetProgress())}% used` : '0% used'}
            </span>
          </div>
        </div>

        <div className="bg-light rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Weekly Savings</span>
            <i className="ri-coin-line text-secondary"></i>
          </div>
          <div className="mt-2">
            <span className="text-lg font-bold">{formatCurrency(budget?.currentSavings)} / {formatCurrency(budget?.weeklySavingsGoal)}</span>
            <Progress 
              value={calculateSavingsProgress()} 
              className="h-1.5 mt-2 bg-gray-200" 
              indicatorClassName="bg-secondary" 
            />
            <span className="text-xs text-gray-500 mt-1 block">
              {budget?.currentSavings ? `${Math.round(calculateSavingsProgress())}% of goal` : '0% of goal'}
            </span>
          </div>
        </div>

        <div className="bg-light rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Emergency Fund</span>
            <i className="ri-first-aid-kit-line text-warning"></i>
          </div>
          <div className="mt-2">
            <span className="text-lg font-bold">{formatCurrency(budget?.emergencyBuffer)}</span>
            <Progress 
              value={100} 
              className="h-1.5 mt-2 bg-gray-200" 
              indicatorClassName="bg-warning" 
            />
            <span className="text-xs text-gray-500 mt-1 block">
              For unexpected expenses
            </span>
          </div>
        </div>
      </div>
      
      <div className="mt-6 flex justify-between">
        {/* Weekly Rollover Button */}
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button 
              className="bg-primary hover:bg-primary/90 text-white"
              disabled={isRollingOver}
            >
              {isRollingOver ? "Processing..." : "End Week & Add to Savings"}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>End Weekly Budget Period</AlertDialogTitle>
              <AlertDialogDescription>
                This will roll over any remaining budget to your savings account and reset your spending tracking for the new week.
                {budget && (
                  <div className="mt-2 p-3 bg-muted rounded-md">
                    <p>Weekly Budget: ${budget.weeklyBudget.toFixed(2)}</p>
                    <p>Spent: ${budget.totalSpent.toFixed(2)}</p>
                    <p className="font-semibold">Remaining: ${(budget.weeklyBudget - budget.totalSpent).toFixed(2)}</p>
                    <p className="mt-2">Current Savings: ${budget.currentSavings.toFixed(2)}</p>
                    <p>Savings Goal: ${budget.weeklySavingsGoal.toFixed(2)}</p>
                  </div>
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={async () => {
                  setIsRollingOver(true);
                  try {
                    await processWeekRollover();
                  } catch (error) {
                    console.error("Failed to process weekly rollover:", error);
                  } finally {
                    setIsRollingOver(false);
                  }
                }}
                disabled={isRollingOver}
                className="bg-primary hover:bg-primary/90"
              >
                {isRollingOver ? "Processing..." : "Complete Rollover"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        
        {/* Opt-out button */}
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="text-destructive border-destructive hover:bg-destructive/10">
              Stop Financial Tracking
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This will reset your financial tracking data and your pet will no longer monitor your spending habits.
                Your budget will be set back to default values.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={async () => {
                  setIsOptingOut(true);
                  try {
                    await optOutOfTracking();
                    // Log the user out and redirect to the auth page after opting out
                    await logoutMutation.mutateAsync();
                    setLocation("/auth");
                  } catch (error) {
                    console.error("Failed to opt out:", error);
                  } finally {
                    setIsOptingOut(false);
                  }
                }}
                disabled={isOptingOut}
                className="bg-destructive hover:bg-destructive/90"
              >
                {isOptingOut ? "Processing..." : "Yes, Stop Tracking"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
};

export default AccountSummary;
