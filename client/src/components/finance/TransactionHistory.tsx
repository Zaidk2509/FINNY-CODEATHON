import React from "react";
import { useFinance } from "@/context/FinanceContext";
import { format } from "date-fns";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

const TransactionHistory: React.FC = () => {
  const { transactions, isLoading } = useFinance();
  
  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN')}`;
  };
  
  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "yyyy-MM-dd");
    } catch (error) {
      return dateString;
    }
  };
  
  const getCategoryTag = (category: string, subcategory: string) => {
    const categoryColors: Record<string, { bg: string, text: string }> = {
      'Food': { bg: 'bg-primary/10', text: 'text-primary' },
      'Transport': { bg: 'bg-secondary/10', text: 'text-secondary' },
      'Entertainment': { bg: 'bg-warning/10', text: 'text-warning' },
      'Shopping': { bg: 'bg-danger/10', text: 'text-danger' }
    };
    
    const colors = categoryColors[category] || categoryColors['Food'];
    
    return (
      <span className={`px-2 py-1 text-xs rounded-full ${colors.bg} ${colors.text}`}>
        {category} → {subcategory}
      </span>
    );
  };
  
  if (isLoading) {
    return (
      <div className="p-6">
        <Skeleton className="h-8 w-64 mb-4" />
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Transaction</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Pet Reaction</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...Array(5)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  }
  
  return (
    <div className="p-6">
      <h2 className="text-xl font-nunito font-bold mb-4">Transaction History</h2>
      
      {transactions.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <p>No transactions yet. Start by adding a new transaction!</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</TableHead>
                <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</TableHead>
                <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</TableHead>
                <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</TableHead>
                <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</TableHead>
                <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Pet Reaction</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((transaction) => (
                <TableRow key={transaction.id}>
                  <TableCell className="px-4 py-3 whitespace-nowrap">
                    <span className="text-sm text-gray-900">{formatDate(transaction.transactionDate)}</span>
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-nowrap">
                    <span className="text-sm font-medium">{transaction.description || `Transaction #${transaction.id}`}</span>
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-nowrap">
                    {getCategoryTag(transaction.category, transaction.subcategory)}
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-nowrap text-sm font-medium text-danger">
                    -{formatCurrency(transaction.amount)}
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-nowrap">
                    <Badge className={`px-2 py-1 text-xs font-medium rounded-full ${
                      transaction.isNeed 
                      ? 'bg-green-100 text-green-800 hover:bg-green-100' 
                      : 'bg-amber-100 text-amber-800 hover:bg-amber-100'
                    }`}>
                      {transaction.isNeed ? 'NEED ✅' : 'WANT ⚠️'}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-nowrap">
                    <span className="text-sm">{transaction.petReaction}</span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default TransactionHistory;
