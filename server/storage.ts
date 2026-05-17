import { 
  users, 
  type User, 
  type InsertUser, 
  type Transaction, 
  type InsertTransaction,
  type Budget,
  type InsertBudget,
  type Pet,
  type InsertPet,
  type UpdatePet
} from "@shared/schema";
import { BudgetDetail, PetStatus } from "@shared/types";

// modify the interface with any CRUD methods
// you might need

export interface IStorage {
  // User methods
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Transaction methods
  getTransactions(limit?: number): Promise<Transaction[]>;
  getTransaction(id: number): Promise<Transaction | undefined>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  
  // Budget methods
  getBudget(): Promise<BudgetDetail | undefined>;
  createBudget(budget: InsertBudget): Promise<Budget>;
  updateBudgetSpending(categoryLimits: any, totalSpent: number): Promise<Budget | undefined>;
  updateBudgetSettings(budgetData: { weeklyBudget: number; weeklySavingsGoal: number; emergencyBuffer: number }): Promise<BudgetDetail | undefined>;
  processWeeklyRollover(): Promise<BudgetDetail | undefined>;
  
  // Pet methods
  getPet(): Promise<PetStatus | undefined>;
  createPet(pet: InsertPet): Promise<Pet>;
  updatePet(pet: UpdatePet): Promise<Pet | undefined>;
  
  // Session store for authentication
  sessionStore: any;
}

import createMemoryStore from "memorystore";
import session from "express-session";

const MemoryStore = createMemoryStore(session);

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private transactions: Map<number, Transaction>;
  private budgets: Map<number, BudgetDetail>;
  private pets: Map<number, PetStatus>;
  currentUserId: number;
  currentTransactionId: number;
  currentBudgetId: number;
  currentPetId: number;
  sessionStore: any;

  constructor() {
    this.users = new Map();
    this.transactions = new Map();
    this.budgets = new Map();
    this.pets = new Map();
    this.sessionStore = new MemoryStore({
      checkPeriod: 86400000 // prune expired entries every 24h
    });
    this.currentUserId = 1;
    this.currentTransactionId = 1;
    this.currentBudgetId = 1;
    this.currentPetId = 1;
    
    // Initialize default budget
    const defaultBudget: BudgetDetail = {
      id: this.currentBudgetId++,
      weeklyBudget: 3000,
      weeklySavingsGoal: 1500,
      currentSavings: 0,
      totalSpent: 0,
      emergencyBuffer: 300,
      startDate: new Date().toISOString(),
      categoryLimits: this.getDefaultCategoryLimits()
    };
    this.budgets.set(1, defaultBudget);
    
    // Initialize default pet
    const defaultPet: PetStatus = {
      id: this.currentPetId++,
      happiness: 50,
      energy: 50,
      health: 50,
      mood: "😊",
      lastUpdated: new Date().toISOString()
    };
    this.pets.set(1, defaultPet);
  }

  private getDefaultCategoryLimits() {
    const weeklyBudget = 3000;
    return {
      Food: {
        limit: weeklyBudget * 0.3,
        spent: 0,
        warning_threshold: 0.75,
        critical_threshold: 0.90,
        subcategory_limits: {
          Groceries: {
            limit: weeklyBudget * 0.2,
            spent: 0,
            essential: true
          },
          Restaurant: {
            limit: weeklyBudget * 0.1,
            spent: 0,
            essential: false
          }
        }
      },
      Transport: {
        limit: weeklyBudget * 0.2,
        spent: 0,
        warning_threshold: 0.75,
        critical_threshold: 0.90,
        subcategory_limits: {
          Public: {
            limit: weeklyBudget * 0.1,
            spent: 0,
            essential: true
          },
          Private: {
            limit: weeklyBudget * 0.1,
            spent: 0,
            essential: false
          }
        }
      },
      Entertainment: {
        limit: weeklyBudget * 0.15,
        spent: 0,
        warning_threshold: 0.75,
        critical_threshold: 0.90,
        subcategory_limits: {
          Movies: {
            limit: weeklyBudget * 0.05,
            spent: 0,
            essential: false
          },
          Streaming: {
            limit: weeklyBudget * 0.05,
            spent: 0,
            essential: false
          },
          Events: {
            limit: weeklyBudget * 0.05,
            spent: 0,
            essential: false
          }
        }
      },
      Shopping: {
        limit: weeklyBudget * 0.35,
        spent: 0,
        warning_threshold: 0.75,
        critical_threshold: 0.90,
        subcategory_limits: {
          Essentials: {
            limit: weeklyBudget * 0.2,
            spent: 0,
            essential: true
          },
          Luxury: {
            limit: weeklyBudget * 0.15,
            spent: 0,
            essential: false
          }
        }
      }
    };
  }

  // User methods
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }
  
  // Transaction methods
  async getTransactions(limit = 10): Promise<Transaction[]> {
    return Array.from(this.transactions.values())
      .sort((a, b) => new Date(b.transactionDate).getTime() - new Date(a.transactionDate).getTime())
      .slice(0, limit);
  }
  
  async getTransaction(id: number): Promise<Transaction | undefined> {
    return this.transactions.get(id);
  }
  
  async createTransaction(transaction: InsertTransaction): Promise<Transaction> {
    const id = this.currentTransactionId++;
    const transactionDate = new Date().toISOString();
    const newTransaction: Transaction = { ...transaction, id, transactionDate };
    this.transactions.set(id, newTransaction);
    
    // Update budget spending
    await this.updateBudgetSpending(await this.updateCategorySpending(transaction), 0);
    
    return newTransaction;
  }
  
  // Helper method to update category spending
  private async updateCategorySpending(transaction: InsertTransaction): Promise<any> {
    const budget = await this.getBudget();
    if (!budget) return null;
    
    const { category, subcategory, amount } = transaction;
    const categoryLimits = {...budget.categoryLimits};
    
    if (categoryLimits[category]) {
      categoryLimits[category].spent += amount;
      
      if (categoryLimits[category].subcategory_limits[subcategory]) {
        categoryLimits[category].subcategory_limits[subcategory].spent += amount;
      }
    }
    
    return categoryLimits;
  }
  
  // Budget methods
  async getBudget(): Promise<BudgetDetail | undefined> {
    // Just return the first budget for simplicity
    return this.budgets.get(1);
  }
  
  async createBudget(budget: InsertBudget): Promise<Budget> {
    const id = this.currentBudgetId++;
    const newBudget: BudgetDetail = { 
      ...budget, 
      id, 
      currentSavings: 0, 
      totalSpent: 0, 
      startDate: new Date().toISOString() 
    };
    this.budgets.set(id, newBudget);
    return newBudget as Budget;
  }
  
  async updateBudgetSpending(categoryLimits: any, amount: number): Promise<Budget | undefined> {
    const budget = await this.getBudget();
    if (!budget) return undefined;
    
    let totalSpent = 0;
    Object.values(categoryLimits).forEach((category: any) => {
      totalSpent += category.spent;
    });
    
    const updatedBudget: BudgetDetail = {
      ...budget,
      totalSpent,
      categoryLimits
    };
    
    this.budgets.set(budget.id!, updatedBudget);
    return updatedBudget as Budget;
  }
  
  async updateBudgetSettings(budgetData: { weeklyBudget: number; weeklySavingsGoal: number; emergencyBuffer: number }): Promise<BudgetDetail | undefined> {
    const budget = await this.getBudget();
    if (!budget) return undefined;
    
    // Create a new category limits object based on the new weekly budget
    const newCategoryLimits: any = {};
    const { weeklyBudget } = budgetData;
    
    // Preserve spending data but update limits
    Object.entries(budget.categoryLimits).forEach(([category, data]) => {
      const categoryData = data as any;
      const ratio = categoryData.limit / budget.weeklyBudget; // Get the original ratio
      const newLimit = weeklyBudget * ratio; // Calculate new limit based on the same ratio
      
      const newSubcategoryLimits: any = {};
      Object.entries(categoryData.subcategory_limits).forEach(([subcategory, subData]) => {
        const subcategoryData = subData as any;
        const subRatio = subcategoryData.limit / categoryData.limit; // Original ratio
        
        newSubcategoryLimits[subcategory] = {
          ...subcategoryData,
          limit: newLimit * subRatio, // Update limit
          spent: 0, // Reset spent amount for the week
          essential: subcategoryData.essential // Preserve essential flag
        };
      });
      
      newCategoryLimits[category] = {
        ...categoryData,
        limit: newLimit,
        spent: 0, // Reset spent amount for the week
        warning_threshold: newLimit * 0.7, // 70% of limit
        critical_threshold: newLimit * 0.9, // 90% of limit
        subcategory_limits: newSubcategoryLimits
      };
    });
    
    const updatedBudget: BudgetDetail = {
      ...budget,
      weeklyBudget: budgetData.weeklyBudget,
      weeklySavingsGoal: budgetData.weeklySavingsGoal,
      emergencyBuffer: budgetData.emergencyBuffer,
      totalSpent: 0, // Reset total spent for the week
      currentSavings: budget.currentSavings, // Preserve accumulated savings
      categoryLimits: newCategoryLimits,
      startDate: new Date().toISOString() // Update the start date for the new week
    };
    
    this.budgets.set(budget.id!, updatedBudget);
    return updatedBudget;
  }
  
  async processWeeklyRollover(): Promise<BudgetDetail | undefined> {
    const budget = await this.getBudget();
    if (!budget) return undefined;
    
    // Calculate remaining budget (unspent amount)
    const remainingBudget = budget.weeklyBudget - budget.totalSpent;
    
    // Only apply positive remaining amount to savings
    const additionalSavings = remainingBudget > 0 ? remainingBudget : 0;
    
    // Create new category limits with reset spending
    const newCategoryLimits: any = {};
    Object.entries(budget.categoryLimits).forEach(([category, data]) => {
      const categoryData = data as any;
      
      const newSubcategoryLimits: any = {};
      Object.entries(categoryData.subcategory_limits).forEach(([subcategory, subData]) => {
        const subcategoryData = subData as any;
        
        newSubcategoryLimits[subcategory] = {
          ...subcategoryData,
          spent: 0, // Reset spent amount for the new week
          essential: subcategoryData.essential // Preserve essential flag
        };
      });
      
      newCategoryLimits[category] = {
        ...categoryData,
        spent: 0, // Reset spent amount for the new week
        subcategory_limits: newSubcategoryLimits
      };
    });
    
    // Update budget with new savings and reset spending
    const updatedBudget: BudgetDetail = {
      ...budget,
      totalSpent: 0, // Reset total spent for the new week
      currentSavings: budget.currentSavings + additionalSavings, // Add remaining budget to savings
      categoryLimits: newCategoryLimits,
      startDate: new Date().toISOString() // Update the start date for the new week
    };
    
    // Add a message to console for debugging
    console.log(`Weekly rollover processed: Added ${additionalSavings} to savings. New savings total: ${updatedBudget.currentSavings}`);
    
    this.budgets.set(budget.id!, updatedBudget);
    return updatedBudget;
  }
  
  // Pet methods
  async getPet(): Promise<PetStatus | undefined> {
    return this.pets.get(1);
  }
  
  async createPet(pet: InsertPet): Promise<Pet> {
    const id = this.currentPetId++;
    const newPet: PetStatus = { 
      ...pet, 
      id, 
      lastUpdated: new Date().toISOString() 
    };
    this.pets.set(id, newPet);
    return newPet as Pet;
  }
  
  async updatePet(pet: UpdatePet): Promise<Pet | undefined> {
    const currentPet = await this.getPet();
    if (!currentPet) return undefined;
    
    // Log pet update operation for debugging
    console.log('Updating pet - current state:', {
      id: currentPet.id,
      happiness: currentPet.happiness,
      energy: currentPet.energy,
      health: currentPet.health,
      mood: currentPet.mood
    });
    
    console.log('Changes to apply:', pet);
    
    // Create updated pet with guaranteed non-null values
    const updatedPet: PetStatus = {
      id: currentPet.id!,
      happiness: pet.happiness !== undefined ? pet.happiness : currentPet.happiness,
      energy: pet.energy !== undefined ? pet.energy : currentPet.energy,
      health: pet.health !== undefined ? pet.health : currentPet.health,
      mood: pet.mood || currentPet.mood,
      lastUpdated: new Date().toISOString()
    };
    
    console.log('New pet state after update:', updatedPet);
    
    this.pets.set(currentPet.id!, updatedPet);
    return updatedPet as Pet;
  }
}

export const storage = new MemStorage();
