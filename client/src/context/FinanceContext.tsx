import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { getBudget, getBalance, getTransactions, createTransaction, updateBudgetSettings, processWeeklyRollover } from "@/lib/api";
import { useQuery, useMutation } from "@tanstack/react-query";
import { BudgetDetail, CategoryType, TransactionRequest, TransactionResponse, BankResponse, SubcategoryMapping } from "@shared/types";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface FinanceContextType {
  budget: BudgetDetail | undefined;
  balance: number | undefined;
  account: string | undefined;
  transactions: TransactionResponse[];
  isLoading: boolean;
  error: string | undefined;
  processTransaction: (transactionData: TransactionRequest) => Promise<any>;
  updateBudget: (budgetData: { weeklyBudget: number; weeklySavingsGoal: number }) => Promise<any>;
  processWeekRollover: () => Promise<any>;
  refreshData: () => void;
  optOutOfTracking: () => Promise<void>;
  hasBudgetSetup: boolean;
  checkBudgetExceeded: (amount: number, category: string, subcategory: string) => { 
    isExceeded: boolean; 
    message: string | null; 
    percentage: number;
  };
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

export const FinanceProvider = ({ children }: { children: ReactNode }) => {
  const [error, setError] = useState<string | undefined>(undefined);
  const { toast } = useToast();
  
  // Get budget data
  const { 
    data: budget,
    isLoading: isBudgetLoading,
    error: budgetError,
    refetch: refetchBudget
  } = useQuery<BudgetDetail>({
    queryKey: ['/api/budget'],
    refetchOnWindowFocus: true,
    refetchInterval: 5000  // Refresh every 5 seconds
  });
  
  // Get balance data
  const { 
    data: balanceData,
    isLoading: isBalanceLoading,
    error: balanceError,
    refetch: refetchBalance
  } = useQuery<BankResponse>({
    queryKey: ['/api/balance'],
    refetchOnWindowFocus: true,
    refetchInterval: 5000  // Refresh every 5 seconds
  });
  
  // Get transactions
  const { 
    data: transactions,
    isLoading: isTransactionsLoading,
    error: transactionsError,
    refetch: refetchTransactions
  } = useQuery<TransactionResponse[]>({
    queryKey: ['/api/transactions'],
    refetchOnWindowFocus: true,
    refetchInterval: 5000  // Refresh every 5 seconds
  });
  
  // Create transaction mutation
  const { mutateAsync: processTransaction } = useMutation({
    mutationFn: createTransaction,
    onSuccess: () => {
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['/api/transactions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/budget'] });
      queryClient.invalidateQueries({ queryKey: ['/api/balance'] });
      queryClient.invalidateQueries({ queryKey: ['/api/pet'] });
    },
    onError: (error: any) => {
      setError(error.message || "Failed to process transaction");
    }
  });
  
  // Update budget mutation
  const { mutateAsync: updateBudget } = useMutation({
    mutationFn: updateBudgetSettings,
    onSuccess: () => {
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['/api/budget'] });
    },
    onError: (error: any) => {
      setError(error.message || "Failed to update budget settings");
    }
  });
  
  // Weekly rollover mutation
  const { mutateAsync: processWeekRollover } = useMutation({
    mutationFn: processWeeklyRollover,
    onSuccess: (data) => {
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['/api/budget'] });
      queryClient.invalidateQueries({ queryKey: ['/api/pet'] });
      
      // Show success toast with savings information
      const additionalSavings = data.additionalSavings || 0;
      const percentage = data.savingsProgress?.percentage || 0;
      
      toast({
        title: "Weekly Rollover Complete",
        description: `Added ${additionalSavings.toFixed(2)} to savings! You're now ${percentage}% of the way toward your savings goal.`,
        variant: "default",
      });
    },
    onError: (error: any) => {
      setError(error.message || "Failed to process weekly rollover");
      
      toast({
        title: "Rollover Failed",
        description: "Could not process weekly budget rollover. Please try again.",
        variant: "destructive",
      });
    }
  });
  
  useEffect(() => {
    if (budgetError) {
      setError((budgetError as Error).message || "Failed to load budget data");
    } else if (balanceError) {
      setError((balanceError as Error).message || "Failed to load balance data");
    } else if (transactionsError) {
      setError((transactionsError as Error).message || "Failed to load transactions");
    } else {
      setError(undefined);
    }
  }, [budgetError, balanceError, transactionsError]);
  
  // Function to refresh all data
  const refreshData = () => {
    refetchBudget();
    refetchBalance();
    refetchTransactions();
  };
  
  const isLoading = isBudgetLoading || isBalanceLoading || isTransactionsLoading;
  
  // Check if a transaction would exceed budget limits
  const checkBudgetExceeded = (amount: number, category: string, subcategory: string) => {
    if (!budget || !budget.categoryLimits) {
      return { 
        isExceeded: false, 
        message: null, 
        percentage: 0 
      };
    }
    
    const categoryData = budget.categoryLimits[category];
    if (!categoryData) {
      return { 
        isExceeded: false, 
        message: null, 
        percentage: 0 
      };
    }
    
    // Calculate new totals after this transaction
    const newCategorySpent = categoryData.spent + amount;
    const categoryPercentage = (newCategorySpent / categoryData.limit) * 100;
    
    const subcategoryData = categoryData.subcategory_limits[subcategory];
    if (!subcategoryData) {
      return { 
        isExceeded: false, 
        message: null, 
        percentage: categoryPercentage 
      };
    }
    
    const newSubcategorySpent = subcategoryData.spent + amount;
    const subcategoryPercentage = (newSubcategorySpent / subcategoryData.limit) * 100;
    
    // Check if transaction will exceed limits
    if (categoryPercentage >= 90) {
      return {
        isExceeded: true,
        message: `Woof! This expense will put you at ${Math.round(categoryPercentage)}% of your ${category} budget! Please be careful!`,
        percentage: categoryPercentage
      };
    } else if (subcategoryPercentage >= 90) {
      return {
        isExceeded: true,
        message: `Woof! This expense will put you at ${Math.round(subcategoryPercentage)}% of your ${subcategory} budget! That's barking a lot!`,
        percentage: subcategoryPercentage
      };
    } else if (categoryPercentage >= 75) {
      return {
        isExceeded: true,
        message: `Hmm, this will put you at ${Math.round(categoryPercentage)}% of your ${category} budget. Be mindful of your spending!`,
        percentage: categoryPercentage
      };
    }
    
    return { 
      isExceeded: false, 
      message: null, 
      percentage: Math.max(categoryPercentage, subcategoryPercentage) 
    };
  };
  
  // Function to opt out of financial tracking
  const optOutOfTracking = async () => {
    try {
      // Call the API to reset financial data
      await apiRequest("POST", "/api/tracking/opt-out");
      
      // Invalidate all queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['/api/transactions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/budget'] });
      queryClient.invalidateQueries({ queryKey: ['/api/balance'] });
      queryClient.invalidateQueries({ queryKey: ['/api/pet'] });
      
      toast({
        title: "Tracking disabled",
        description: "You've successfully opted out of financial tracking. Your pet will no longer monitor your finances.",
      });
      
      return;
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to opt out of tracking. Please try again.",
        variant: "destructive",
      });
      throw error;
    }
  };
  
  // Determine if budget has been set up (based on whether custom values are present)
  // We'll consider budget as not set up if it's the default values or if it's undefined
  const defaultWeeklyBudget = 3000;
  const defaultSavingsGoal = 1000;
  const hasBudgetSetup = !!budget && !(budget.weeklyBudget === defaultWeeklyBudget && budget.weeklySavingsGoal === defaultSavingsGoal);
  
  return (
    <FinanceContext.Provider
      value={{
        budget,
        balance: balanceData?.balance,
        account: balanceData?.account,
        transactions: transactions || [],
        isLoading,
        error,
        processTransaction,
        updateBudget,
        processWeekRollover,
        refreshData,
        optOutOfTracking,
        hasBudgetSetup,
        checkBudgetExceeded
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

export const useFinance = () => {
  const context = useContext(FinanceContext);
  if (context === undefined) {
    throw new Error("useFinance must be used within a FinanceProvider");
  }
  return context;
};
