import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFinance } from "@/context/FinanceContext";
import { useToast } from "@/hooks/use-toast";

interface BudgetSetupFormProps {
  onComplete: () => void;
}

const BudgetSetupForm: React.FC<BudgetSetupFormProps> = ({ onComplete }) => {
  const { updateBudget } = useFinance();
  const { toast } = useToast();
  const [weeklyBudget, setWeeklyBudget] = useState<number>(3000);
  const [weeklySavingsGoal, setWeeklySavingsGoal] = useState<number>(1000);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (weeklyBudget <= 0 || weeklySavingsGoal <= 0) {
      toast({
        title: "Invalid values",
        description: "Please enter positive values for budget and savings goal",
        variant: "destructive",
      });
      return;
    }

    if (weeklySavingsGoal >= weeklyBudget) {
      toast({
        title: "Invalid savings goal",
        description: "Savings goal should be less than your weekly budget",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await updateBudget({
        weeklyBudget,
        weeklySavingsGoal,
      });
      
      toast({
        title: "Budget updated",
        description: "Your budget has been set successfully!",
      });
      
      onComplete();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update budget settings",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      <h2 className="text-xl font-nunito font-bold mb-4">Let's Set Up Your Budget</h2>
      <p className="text-gray-600 mb-6">
        Configure your weekly budget and savings goals to help your Shiba Buddy keep track of your finances.
      </p>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="weeklyBudget">Weekly Budget</Label>
          <div className="relative">
            <span className="absolute left-3 top-2.5">₹</span>
            <Input
              id="weeklyBudget"
              type="number"
              className="pl-8"
              value={weeklyBudget}
              onChange={(e) => setWeeklyBudget(Number(e.target.value))}
              placeholder="3000"
              min={1}
            />
          </div>
          <p className="text-xs text-gray-500">How much do you plan to spend each week?</p>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="savingsGoal">Weekly Savings Goal</Label>
          <div className="relative">
            <span className="absolute left-3 top-2.5">₹</span>
            <Input
              id="savingsGoal"
              type="number"
              className="pl-8"
              value={weeklySavingsGoal}
              onChange={(e) => setWeeklySavingsGoal(Number(e.target.value))}
              placeholder="1000"
              min={0}
            />
          </div>
          <p className="text-xs text-gray-500">How much do you aim to save each week?</p>
        </div>
        
        <div className="pt-2">
          <Button 
            type="submit" 
            className="w-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Saving..." : "Save Budget Settings"}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default BudgetSetupForm;