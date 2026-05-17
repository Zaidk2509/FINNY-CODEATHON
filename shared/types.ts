export interface PetAttributes {
  happiness: number;
  energy: number;
  health: number;
}

export interface PetStatus {
  id?: number;
  happiness: number;
  energy: number;
  health: number;
  mood: string;
  lastUpdated?: string;
}

export interface BankResponse {
  status: string;
  balance?: number;
  account?: string;
  timestamp: string;
  message?: string;
  transaction?: {
    id: string;
    amount: number;
    type: string;
    balance: number;
    timestamp: string;
  };
  transactions?: Array<{
    id: string;
    amount: number;
    type: string;
    balance: number;
    timestamp: string;
  }>;
}

export interface TransactionRequest {
  amount: number;
  category: string;
  subcategory: string;
  description?: string;
}

export interface TransactionResponse {
  id: string;
  amount: number;
  category: string;
  subcategory: string;
  description?: string;
  type: string;
  transactionDate: string;
  petReaction: string;
  isNeed: boolean;
}

export interface CategoryLimit {
  limit: number;
  spent: number;
  warning_threshold: number;
  critical_threshold: number;
  subcategory_limits: {
    [key: string]: {
      limit: number;
      spent: number;
      essential: boolean;
    };
  };
}

export interface BudgetDetail {
  id?: number;
  weeklyBudget: number;
  weeklySavingsGoal: number;
  currentSavings: number;
  totalSpent: number;
  emergencyBuffer: number;
  startDate?: string;
  categoryLimits: {
    [key: string]: CategoryLimit;
  };
}

export interface PetMessage {
  message: string;
  type: 'happy_need' | 'happy_save' | 'concerned_want' | 'warning';
}

export type CategoryType = 'Food' | 'Transport' | 'Entertainment' | 'Shopping';

export type SubcategoryMapping = {
  [key in CategoryType]: string[];
};

export const CategoryIcons: Record<CategoryType, string> = {
  'Food': 'ri-restaurant-line',
  'Transport': 'ri-bus-line',
  'Entertainment': 'ri-movie-line',
  'Shopping': 'ri-shopping-bag-line'
};

export const CategoryColors: Record<CategoryType, string> = {
  'Food': 'primary',
  'Transport': 'secondary',
  'Entertainment': 'warning',
  'Shopping': 'danger'
};

export const SubcategoryMapping: SubcategoryMapping = {
  'Food': ['Groceries', 'Restaurants'],
  'Transport': ['Public Transit', 'Fuel', 'Taxi'],
  'Entertainment': ['Movies', 'Streaming', 'Events', 'Games'],
  'Shopping': ['Essentials', 'Luxury', 'Groceries', 'Medicine']
};

export const EssentialSubcategories = [
  'Groceries', 
  'Public Transit',
  'Fuel', 
  'Essentials',
  'Medicine'
];
