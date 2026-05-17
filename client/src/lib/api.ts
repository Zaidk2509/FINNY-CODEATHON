import { apiRequest } from "@/lib/queryClient";
import { BankResponse, BudgetDetail, PetStatus, TransactionRequest, TransactionResponse, PetMessage } from "@shared/types";

// Bank API functions
export const getBalance = async (): Promise<BankResponse> => {
  const res = await apiRequest("GET", "/api/balance");
  return await res.json();
};

// Budget API functions
export const getBudget = async (): Promise<BudgetDetail> => {
  const res = await apiRequest("GET", "/api/budget");
  return await res.json();
};

export const updateBudgetSettings = async (budgetData: { weeklyBudget: number; weeklySavingsGoal: number }): Promise<BudgetDetail> => {
  const res = await apiRequest("PUT", "/api/budget", budgetData);
  return await res.json();
};

// Pet API functions
export const getPetStatus = async (): Promise<PetStatus> => {
  const res = await apiRequest("GET", "/api/pet");
  return await res.json();
};

export const updatePetStatus = async (petStatus: Partial<PetStatus>): Promise<PetStatus> => {
  const res = await apiRequest("PUT", "/api/pet", petStatus);
  return await res.json();
};

export const getPetMessage = async (type: string): Promise<PetMessage> => {
  const res = await apiRequest("GET", `/api/pet/message?type=${type}`);
  return await res.json();
};

// Transaction API functions
export const getTransactions = async (limit: number = 10): Promise<TransactionResponse[]> => {
  const res = await apiRequest("GET", `/api/transactions?limit=${limit}`);
  return await res.json();
};

export const createTransaction = async (transaction: TransactionRequest): Promise<any> => {
  const res = await apiRequest("POST", "/api/transactions", transaction);
  return await res.json();
};

// Weekly rollover API function
export const processWeeklyRollover = async (): Promise<any> => {
  const res = await apiRequest("POST", "/api/budget/weekly-rollover");
  return await res.json();
};
