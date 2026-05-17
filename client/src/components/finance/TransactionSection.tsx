import React, { useState, useEffect } from "react";
import { useFinance } from "@/context/FinanceContext";
import { usePet } from "@/context/PetContext";
import { CategoryType, SubcategoryMapping, CategoryLimit } from "@shared/types";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import TransactionHistory from "./TransactionHistory";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const TransactionSection: React.FC = () => {
  const { processTransaction, isLoading: isFinanceLoading, budget, checkBudgetExceeded } = useFinance();
  const { getRandomMessage, refreshPet, message, setMessage } = usePet();
  const { toast } = useToast();
  
  const [amount, setAmount] = useState<number | "">("");
  const [category, setCategory] = useState<CategoryType | "">("");
  const [subcategory, setSubcategory] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [budgetWarning, setBudgetWarning] = useState<string | null>(null);
  const [transactionResult, setTransactionResult] = useState<{
    isNeed: boolean;
    messageType: string;
    amount: number;
    category: string;
    subcategory: string;
  } | null>(null);
  
  // Check if this transaction would exceed budget limits
  const checkBudgetLimits = (transactionAmount: number, cat: string, subcat: string): boolean => {
    if (!budget || !budget.categoryLimits) return false;
    
    const categoryData = budget.categoryLimits[cat];
    if (!categoryData) return false;
    
    const newCategorySpent = categoryData.spent + transactionAmount;
    const categoryPercentage = (newCategorySpent / categoryData.limit) * 100;
    
    const subcategoryData = categoryData.subcategory_limits[subcat];
    if (!subcategoryData) return false;
    
    const newSubcategorySpent = subcategoryData.spent + transactionAmount;
    const subcategoryPercentage = (newSubcategorySpent / subcategoryData.limit) * 100;
    
    // Check budget limits
    if (categoryPercentage >= 90) {
      setBudgetWarning(`Woof! This expense will put you at ${Math.round(categoryPercentage)}% of your ${cat} budget! Please be careful!`);
      return true;
    } else if (subcategoryPercentage >= 90) {
      setBudgetWarning(`Woof! This expense will put you at ${Math.round(subcategoryPercentage)}% of your ${subcat} budget! That's barking a lot!`);
      return true;
    }
    
    setBudgetWarning(null);
    return false;
  };
  
  // Get subcategories based on selected category
  const getSubcategories = () => {
    if (!category) return [];
    return SubcategoryMapping[category] || [];
  };
  
  // Check budget status when form inputs change
  useEffect(() => {
    if (amount && category && subcategory) {
      const budgetCheck = checkBudgetExceeded(Number(amount), category, subcategory);
      setBudgetWarning(budgetCheck.message);
    } else {
      setBudgetWarning(null);
    }
  }, [amount, category, subcategory, checkBudgetExceeded]);
  
  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!amount || amount <= 0) {
      toast({
        title: "Invalid amount",
        description: "Please enter a valid amount greater than 0",
        variant: "destructive",
      });
      return;
    }
    
    if (!category) {
      toast({
        title: "Category required",
        description: "Please select a spending category",
        variant: "destructive",
      });
      return;
    }
    
    if (!subcategory) {
      toast({
        title: "Subcategory required",
        description: "Please select a subcategory",
        variant: "destructive",
      });
      return;
    }
    
    try {
      setIsSubmitting(true);
      
      // Check if this transaction will exceed budget limits
      const budgetCheckResult = checkBudgetExceeded(Number(amount), category, subcategory);
      const willExceedBudget = budgetCheckResult.isExceeded;
      
      // Process the transaction
      const result = await processTransaction({
        amount: Number(amount),
        category,
        subcategory,
        description: description || undefined
      });
      
      // Show success message
      toast({
        title: "Transaction successful",
        description: `Added ${category} → ${subcategory} for ₹${amount}`,
      });
      
      // Save transaction result for display
      setTransactionResult({
        isNeed: result.transaction.isNeed,
        messageType: result.petMood.messageType,
        amount: Number(amount),
        category: category as string,
        subcategory
      });
      
      // Show budget warning from pet if limits exceeded
      if (willExceedBudget && budgetWarning) {
        setMessage(budgetWarning, "warning");
      } else {
        // Get pet message based on transaction result
        await getRandomMessage(result.petMood.messageType);
      }
      
      // Refresh pet data to update the pet stats immediately
      await refreshPet();
      
      // Reset form
      setAmount("");
      setDescription("");
      
    } catch (error: any) {
      toast({
        title: "Transaction failed",
        description: error.message || "Could not process your transaction",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
      <Tabs defaultValue="new">
        <div className="bg-light px-6 pt-4 border-b">
          <TabsList className="flex border-b">
            <TabsTrigger value="new" className="px-4 py-2">
              New Transaction
            </TabsTrigger>
            <TabsTrigger value="history" className="px-4 py-2">
              Transaction History
            </TabsTrigger>
          </TabsList>
        </div>
        
        <TabsContent value="new" className="p-6">
          {transactionResult && (
            <div className="mb-5">
              <Card className={`border-3 ${transactionResult.isNeed ? 'border-green-500' : 'border-amber-500'}`}>
                <CardHeader className={`pb-2 ${transactionResult.isNeed ? 'bg-green-50' : 'bg-amber-50'}`}>
                  <CardTitle className="text-lg flex justify-between items-center">
                    <span>Transaction Analysis</span>
                    <Badge 
                      className="text-lg px-4 py-1 font-bold"
                      variant={transactionResult.isNeed ? "default" : "destructive"}
                    >
                      {transactionResult.isNeed ? "NEED ✓" : "WANT ⚠️"}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="font-semibold">Amount:</div>
                    <div className="font-medium">₹{transactionResult.amount}</div>
                    
                    <div className="font-semibold">Category:</div>
                    <div className="font-medium">{transactionResult.category}</div>
                    
                    <div className="font-semibold">Subcategory:</div>
                    <div className="font-medium">{transactionResult.subcategory}</div>
                  </div>
                  
                  <div className={`mt-4 p-3 rounded-lg text-center font-semibold ${
                    transactionResult.isNeed 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {transactionResult.isNeed 
                      ? '✅ This is a necessary expense (NEED)' 
                      : '⚠️ This is a discretionary expense (WANT)'
                    }
                  </div>
                  
                  <div className="mt-4 text-sm">
                    <div className="font-semibold mb-1">Finny's Advice:</div>
                    <p className={transactionResult.isNeed ? 'text-green-700' : 'text-amber-700'}>
                      {transactionResult.isNeed 
                        ? `Expenses like ${transactionResult.subcategory} in the ${transactionResult.category} category are usually considered essential for daily living.` 
                        : `Expenses like ${transactionResult.subcategory} in the ${transactionResult.category} category are typically considered discretionary spending.`
                      }
                    </p>
                  </div>
                  
                  <Alert className="mt-4" variant={
                    transactionResult.messageType === 'warning' ? "destructive" : 
                    transactionResult.messageType === 'concerned_want' ? "destructive" :
                    "default"
                  }>
                    <AlertTitle className="font-semibold">
                      {transactionResult.isNeed ? '✅ Finny Approves' : '⚠️ Finny is Concerned'}
                    </AlertTitle>
                    <AlertDescription className="mt-1">
                      {transactionResult.messageType === 'happy_need' && "Finny is nodding with approval! Smart choice on this necessity."}
                      {transactionResult.messageType === 'happy_save' && "Finny gives you a thumbs up! Great job saving on essential items."}
                      {transactionResult.messageType === 'concerned_want' && "Finny looks at you suspiciously. Was this purchase really needed?"}
                      {transactionResult.messageType === 'warning' && "Finny is very concerned. This big expense might affect your savings goals!"}
                    </AlertDescription>
                  </Alert>
                </CardContent>
              </Card>
            </div>
          )}
          
          {budgetWarning && (
            <Alert variant="destructive" className="mb-4 bg-red-50 border-red-200">
              <div className="flex items-start">
                <div className="mr-3 mt-0.5">
                  <svg className="h-5 w-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <div>
                  <AlertTitle className="font-semibold text-red-700">Finny is worried!</AlertTitle>
                  <AlertDescription className="text-red-600 mt-1">
                    {budgetWarning}
                  </AlertDescription>
                </div>
              </div>
            </Alert>
          )}
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">Amount (₹)</Label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                  <span className="text-gray-500">₹</span>
                </div>
                <Input 
                  id="amount"
                  type="number" 
                  placeholder="Enter amount" 
                  className="py-2 px-4 pl-8 w-full" 
                  value={amount}
                  onChange={(e) => setAmount(e.target.value ? Number(e.target.value) : "")}
                  step="0.01"
                  min="0"
                  required
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1">Category</Label>
                <Select 
                  value={category as string} 
                  onValueChange={(value) => {
                    setCategory(value as CategoryType);
                    setSubcategory(""); // Reset subcategory when category changes
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Food">Food</SelectItem>
                    <SelectItem value="Transport">Transport</SelectItem>
                    <SelectItem value="Entertainment">Entertainment</SelectItem>
                    <SelectItem value="Shopping">Shopping</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="subcategory" className="block text-sm font-medium text-gray-700 mb-1">Subcategory</Label>
                <Select 
                  value={subcategory} 
                  onValueChange={setSubcategory}
                  disabled={!category}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Subcategory" />
                  </SelectTrigger>
                  <SelectContent>
                    {getSubcategories().map((sub) => (
                      <SelectItem key={sub} value={sub}>{sub}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div>
              <Label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">Description (Optional)</Label>
              <Input 
                id="description"
                type="text" 
                placeholder="Add a description" 
                className="py-2 px-4 w-full" 
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            
            <div className="pt-2">
              <Button 
                type="submit" 
                className="w-full bg-primary hover:bg-primary/90 text-white font-medium py-2.5 px-4 rounded-lg transition"
                disabled={isSubmitting || isFinanceLoading}
              >
                {isSubmitting ? "Processing..." : "Add Transaction"}
              </Button>
            </div>
          </form>
        </TabsContent>
        
        <TabsContent value="history">
          <TransactionHistory />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default TransactionSection;
