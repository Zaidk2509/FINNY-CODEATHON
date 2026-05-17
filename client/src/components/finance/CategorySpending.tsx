import React from "react";
import { Progress } from "@/components/ui/progress";
import { useFinance } from "@/context/FinanceContext";
import { CategoryColors, CategoryIcons, CategoryType, EssentialSubcategories } from "@shared/types";
import { Skeleton } from "@/components/ui/skeleton";

const CategorySpending: React.FC = () => {
  const { budget, isLoading } = useFinance();
  
  const formatCurrency = (amount: number | undefined) => {
    if (amount === undefined) return "₹0";
    return `₹${amount.toLocaleString('en-IN')}`;
  };
  
  const getProgressColor = (category: string, percentage: number) => {
    const categoryColors: Record<string, string> = {
      'Food': 'bg-primary',
      'Transport': 'bg-secondary',
      'Entertainment': 'bg-warning',
      'Shopping': 'bg-danger'
    };
    
    return categoryColors[category] || 'bg-primary';
  };
  
  const getIconColor = (category: string) => {
    const categoryColors: Record<string, string> = {
      'Food': 'text-primary',
      'Transport': 'text-secondary',
      'Entertainment': 'text-warning',
      'Shopping': 'text-danger'
    };
    
    return categoryColors[category] || 'text-primary';
  };
  
  const getIconBgColor = (category: string) => {
    const categoryColors: Record<string, string> = {
      'Food': 'bg-primary/10',
      'Transport': 'bg-secondary/10',
      'Entertainment': 'bg-warning/10',
      'Shopping': 'bg-danger/10'
    };
    
    return categoryColors[category] || 'bg-primary/10';
  };
  
  const getStatusBadge = (category: string, percentage: number) => {
    if (percentage >= 90) {
      return <span className="ml-2 text-xs px-2 py-0.5 bg-red-100 text-danger rounded-full">Warning</span>;
    } else if (percentage >= 75) {
      return <span className="ml-2 text-xs px-2 py-0.5 bg-light-amber text-warning rounded-full">Caution</span>;
    } else {
      // Check if the category has essential subcategories
      if (category === 'Food' || category === 'Transport' || category === 'Shopping') {
        return <span className="ml-2 text-xs px-2 py-0.5 bg-light-green text-secondary rounded-full">Essential</span>;
      } else {
        return <span className="ml-2 text-xs px-2 py-0.5 bg-light-amber text-warning rounded-full">Want</span>;
      }
    }
  };
  
  if (isLoading || !budget) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <h2 className="text-xl font-nunito font-bold mb-4">Category Spending</h2>
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-40 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }
  
  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      <h2 className="text-xl font-nunito font-bold mb-4">Category Spending</h2>
      
      <div className="space-y-4">
        {Object.entries(budget.categoryLimits).map(([category, data]) => {
          const spentPercentage = (data.spent / data.limit) * 100;
          
          return (
            <div key={category} className="border border-gray-100 rounded-xl p-4">
              <div className="flex justify-between items-center mb-3">
                <div className="flex items-center">
                  <div className={`w-10 h-10 rounded-lg ${getIconBgColor(category)} flex items-center justify-center mr-3`}>
                    <i className={`${CategoryIcons[category as CategoryType]} ${getIconColor(category)}`}></i>
                  </div>
                  <div>
                    <h3 className="font-medium">{category}</h3>
                    <div className="flex items-center text-sm text-gray-500">
                      <span>{formatCurrency(data.spent)} / {formatCurrency(data.limit)}</span>
                      {getStatusBadge(category, spentPercentage)}
                    </div>
                  </div>
                </div>
                <span className="text-sm font-medium">{Math.round(spentPercentage)}%</span>
              </div>
              
              <Progress 
                value={spentPercentage} 
                className="h-2 bg-gray-100"
                indicatorClassName={getProgressColor(category, spentPercentage)}
              />
              
              <div className="mt-3 grid grid-cols-2 gap-3">
                {Object.entries(data.subcategory_limits).map(([subcategory, subData]) => {
                  const subSpentPercentage = (subData.spent / subData.limit) * 100;
                  
                  return (
                    <div key={subcategory}>
                      <div className="flex justify-between text-xs mb-1">
                        <span>{subcategory}</span>
                        <span>{formatCurrency(subData.spent)} / {formatCurrency(subData.limit)}</span>
                      </div>
                      <Progress 
                        value={subSpentPercentage} 
                        className="h-1.5 bg-gray-100"
                        indicatorClassName={`${getProgressColor(category, spentPercentage)}/70`}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CategorySpending;
