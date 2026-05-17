import express, { type Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import { insertTransactionSchema, updatePetSchema } from "@shared/schema";
import { BankResponse, TransactionRequest, EssentialSubcategories } from "@shared/types";
import { setupAuth } from "./auth";

// Mock bank API from the attached assets
class MockBankAPI {
  private balance: number;
  private transactions: any[];
  private account_number: string;
  
  constructor() {
    this.balance = 10000;  // Starting balance
    this.transactions = [];
    this.account_number = "1234-5678-9012";
  }
  
  getBalance(): BankResponse {
    return {
      'status': 'success',
      'balance': this.balance,
      'account': this.account_number,
      'timestamp': new Date().toISOString()
    };
  }
  
  makeTransaction(amount: number, transaction_type = 'debit'): BankResponse {
    if (transaction_type === 'debit' && amount > this.balance) {
      return {
        'status': 'error',
        'message': 'Insufficient funds',
        'balance': this.balance,
        'timestamp': new Date().toISOString()
      };
    }
    
    if (transaction_type === 'debit') {
      this.balance -= amount;
    } else {  // credit
      this.balance += amount;
    }
    
    const transaction = {
      'id': `TXN-${this.transactions.length + 1}`,
      'amount': amount,
      'type': transaction_type,
      'balance': this.balance,
      'timestamp': new Date().toISOString()
    };
    
    this.transactions.push(transaction);
    return {
      'status': 'success',
      'transaction': transaction,
      'message': `Transaction successful: ${transaction_type.toUpperCase()} ₹${amount}`,
      'balance': this.balance,
      'timestamp': new Date().toISOString()
    };
  }
  
  getTransactionHistory(limit = 10): BankResponse {
    return {
      'status': 'success',
      'transactions': this.transactions.slice(-limit),
      'timestamp': new Date().toISOString()
    };
  }
}

// Sigmoid function for logistic regression
function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

// Helper function to classify transactions using neural network model
async function classifyTransaction(amount: number, category: string, subcategory: string): Promise<[boolean, number]> {
  // Hard-coded rules for specific categories and subcategories
  // Restaurants are always wants
  if (subcategory === 'Restaurants') {
    console.log('Restaurant expense detected - classifying as WANT');
    return [false, 0.15]; // Very low probability of being a need (strong want)
  }

  // Most transportation is a need (exceptions below)
  if (category === 'Transport' && (subcategory === 'Public Transit' || subcategory === 'Fuel')) {
    console.log('Essential transportation detected - classifying as NEED');
    return [true, 0.95]; // High probability of being a need
  }
  
  // Groceries are always needs
  if (subcategory === 'Groceries') {
    console.log('Groceries detected - classifying as NEED');
    return [true, 0.98]; // Very high probability of being a need
  }
  
  // Entertainment is always a want
  if (category === 'Entertainment') {
    console.log('Entertainment expense detected - classifying as WANT');
    return [false, 0.05]; // Very low probability of being a need
  }
  
  // Medicine is always a need
  if (subcategory === 'Medicine') {
    console.log('Medicine expense detected - classifying as NEED');
    return [true, 0.99]; // Extremely high probability of being a need
  }
  
  // Check against list of essential subcategories
  const isEssentialSubcategory = EssentialSubcategories.includes(subcategory);
  
  try {
    // Get user's budget from storage
    const budget = await storage.getBudget();
    
    // Weekly budget reference (using user's budget if available, otherwise default)
    const weeklyBudgetReference = budget?.weeklyBudget || 3000;
    
    // Try to use ML API if it's available
    try {
      const response = await fetch('http://localhost:5001/api/classify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount,
          category,
          subcategory,
          weekly_budget: weeklyBudgetReference,
          total_spent: budget?.totalSpent || 0
        }),
        // Short timeout to quickly fall back if ML is not working
        timeout: 1000
      } as any);
      
      if (response.ok) {
        const result = await response.json();
        console.log(`ML Transaction classified: ${category}/${subcategory} ₹${amount} - isNeed: ${result.is_need}, probability: ${result.probability.toFixed(2)}`);
        return [result.is_need, result.probability];
      }
    } catch (e) {
      console.log('ML API fetch failed, using fallback classification');
    }
    
    // Advanced fallback classification logic
    let baseNeedProbability = 0.5; // Start neutral
    
    // Adjust by category
    if (category === 'Food') {
      baseNeedProbability += 0.3;
    } else if (category === 'Transport') {
      baseNeedProbability += 0.2;
    } else if (category === 'Entertainment') {
      baseNeedProbability -= 0.4;
    } else if (category === 'Shopping' && subcategory === 'Luxury') {
      baseNeedProbability -= 0.4;
    }
    
    // Adjust by subcategory essentialness
    if (isEssentialSubcategory) {
      baseNeedProbability += 0.25;
    } else {
      baseNeedProbability -= 0.25;
    }
    
    // Adjust by amount (smaller amounts more likely to be needs)
    const amountRatio = amount / weeklyBudgetReference;
    const amountAdjustment = Math.min(0.3, amountRatio * 0.8); // Cap at 0.3 adjustment
    baseNeedProbability -= amountAdjustment;
    
    // Clamp probability between 0.05 and 0.95
    const probability = Math.max(0.05, Math.min(0.95, baseNeedProbability));
    const isNeed = probability > 0.5;
    
    console.log(`Fallback classification for ${category}/${subcategory}: isNeed=${isNeed}, probability=${probability.toFixed(2)}`);
    
    return [isNeed, probability];
  } catch (error) {
    console.error('Error in transaction classification:', error);
    
    // Very simple fallback if all else fails - just use the essential subcategories list
    const isNeed = isEssentialSubcategory;
    const probability = isNeed ? 0.85 : 0.15;
    
    console.log(`Last resort classification for ${category}/${subcategory}: isNeed=${isNeed}, probability=${probability.toFixed(2)}`);
    return [isNeed, probability];
  }
}

// Helper function to update pet mood based on transaction
function updatePetMood(isNeed: boolean, probability: number, amount: number): any {
  // Scale changes based on the confidence level (probability)
  // For needs: higher probability = more positive impact
  // For wants: higher probability = more negative impact
  
  // Base values
  let happinessChange, energyChange, healthChange, messageType;
  
  // Make changes even more dramatic for clearer user feedback
  if (isNeed) {
    // Needs (scaled by confidence) - POSITIVE IMPACT
    const confidenceScale = 1.0 + (probability * 1.0); // Scale from 1.0 to 2.0 - increased range
    
    // Base impact values - Increased for more visible pet reactions
    let baseHappiness = 20; // Significantly increased for more dramatic positive changes
    let baseEnergy = 16;    // Increased for more noticeable changes
    let baseHealth = 18;    // Increased for more noticeable changes
    
    // For very low amounts (basic necessities), give extra happiness boost
    if (amount < 300) {
      baseHappiness += 10; // Increased boost for small essential purchases
    }
    
    happinessChange = Math.round(baseHappiness * confidenceScale);
    energyChange = Math.round(baseEnergy * confidenceScale);
    healthChange = Math.round(baseHealth * confidenceScale);
    
    messageType = 'happy_need';
    
    // Extremely confident and low amount is extra satisfying (saving on essentials)
    if (probability > 0.9 && amount < 300) {
      messageType = 'happy_save';
      happinessChange += 10; // Further increased for more visible reaction
    }
    
    console.log(`NEED transaction - applying positive changes: happiness +${happinessChange}, energy +${energyChange}, health +${healthChange}`);
  } else {
    // Wants (scaled by confidence and amount size) - NEGATIVE IMPACT
    
    // Make negative impact depend on purchase size and probability
    // The higher the amount and the more confident it's a want, the worse the impact
    let severity = 1.0;
    
    // Scale by amount - bigger purchases have more negative impact - Made more dramatic
    if (amount > 2000) {
      severity = 2.5;  // Very large purchase - Significantly increased severity
    } else if (amount > 1000) {
      severity = 2.0;  // Large purchase - Increased severity further
    } else if (amount > 500) {
      severity = 1.7;  // Medium purchase - Increased severity further
    } else {
      severity = 1.4;  // Even small wants have more significant impact now
    }
    
    // Scale by confidence - more confident wants have more negative impact
    const confidenceScale = 1.0 + ((1 - probability) * 1.0); // Scale from 1.0 to 2.0 - increased range
    
    // Calculate final impact - Much more dramatic negative changes
    const baseImpact = amount > 1000 ? -25 : -20;  // Substantially increased negative impact 
    const scaledImpact = baseImpact * severity * confidenceScale;
    
    happinessChange = Math.round(scaledImpact);
    energyChange = Math.round(scaledImpact * 0.85); // Slightly reduced energy impact
    healthChange = Math.round(scaledImpact * 0.75); // Slightly reduced health impact
    
    // Determine message type based on amount and confidence
    if (amount > 2000 || (amount > 1000 && probability < 0.3)) {
      messageType = 'warning'; // Big spending or highly confident want
    } else {
      messageType = 'concerned_want'; // Standard want
    }
    
    console.log(`WANT transaction - applying negative changes: happiness ${happinessChange}, energy ${energyChange}, health ${healthChange}`);
  }
  
  return {
    happinessChange,
    energyChange,
    healthChange,
    messageType
  };
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Set up authentication
  setupAuth(app);
  
  // Initialize bank API
  const bankAPI = new MockBankAPI();
  
  // API routes
  const apiRouter = express.Router();
  
  // Get bank balance
  apiRouter.get("/balance", async (req: Request, res: Response) => {
    try {
      const balance = bankAPI.getBalance();
      res.json(balance);
    } catch (error) {
      res.status(500).json({ message: "Failed to get balance", error });
    }
  });
  
  // Get budget
  apiRouter.get("/budget", async (req: Request, res: Response) => {
    try {
      const budget = await storage.getBudget();
      res.json(budget);
    } catch (error) {
      res.status(500).json({ message: "Failed to get budget", error });
    }
  });
  
  // Update budget settings
  apiRouter.put("/budget", async (req: Request, res: Response) => {
    try {
      const budgetSchema = z.object({
        weeklyBudget: z.number().positive(),
        weeklySavingsGoal: z.number().nonnegative()
      });
      
      const budgetData = budgetSchema.parse(req.body);
      
      // Calculate emergency buffer as 10% of weekly budget
      const emergencyBuffer = Math.round(budgetData.weeklyBudget * 0.1);
      
      // Update budget with new values
      const updatedBudget = await storage.updateBudgetSettings({
        ...budgetData,
        emergencyBuffer
      });
      
      res.json(updatedBudget);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid budget data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to update budget settings", error });
      }
    }
  });
  
  // Get pet status
  apiRouter.get("/pet", async (req: Request, res: Response) => {
    try {
      const pet = await storage.getPet();
      res.json(pet);
    } catch (error) {
      res.status(500).json({ message: "Failed to get pet status", error });
    }
  });
  
  // Update pet status
  apiRouter.put("/pet", async (req: Request, res: Response) => {
    try {
      const petData = updatePetSchema.parse(req.body);
      const updatedPet = await storage.updatePet(petData);
      res.json(updatedPet);
    } catch (error) {
      res.status(500).json({ message: "Failed to update pet", error });
    }
  });
  
  // Get transactions
  apiRouter.get("/transactions", async (req: Request, res: Response) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
      const transactions = await storage.getTransactions(limit);
      res.json(transactions);
    } catch (error) {
      res.status(500).json({ message: "Failed to get transactions", error });
    }
  });
  
  // Create transaction
  apiRouter.post("/transactions", async (req: Request, res: Response) => {
    try {
      const transactionRequest = z.object({
        amount: z.number().positive(),
        category: z.string(),
        subcategory: z.string(),
        description: z.string().optional()
      }).parse(req.body);
      
      // Process transaction through bank API
      const bankResponse = bankAPI.makeTransaction(transactionRequest.amount, 'debit');
      
      if (bankResponse.status === 'error') {
        return res.status(400).json({ message: bankResponse.message });
      }
      
      // Classify transaction
      const [isNeed, probability] = await classifyTransaction(
        transactionRequest.amount, 
        transactionRequest.category, 
        transactionRequest.subcategory
      );
      
      // Update pet mood
      const moodChanges = updatePetMood(isNeed, probability, transactionRequest.amount);
      
      // Get current pet
      const currentPet = await storage.getPet();
      
      if (currentPet) {
        console.log("Before update - Pet stats:", {
          happiness: currentPet.happiness,
          energy: currentPet.energy,
          health: currentPet.health
        });
        console.log("Mood changes to apply:", moodChanges);
        
        // Calculate new values ensuring they stay within 0-100 range
        const happiness = Math.max(0, Math.min(100, currentPet.happiness + moodChanges.happinessChange));
        const energy = Math.max(0, Math.min(100, currentPet.energy + moodChanges.energyChange));
        const health = Math.max(0, Math.min(100, currentPet.health + moodChanges.healthChange));
        
        // Determine mood based on average attributes
        let mood = "😊";
        const avgAttr = (happiness + energy + health) / 3;
        
        if (avgAttr >= 80) mood = "🤩";
        else if (avgAttr >= 60) mood = "😄";
        else if (avgAttr >= 40) mood = "😊";
        else if (avgAttr >= 20) mood = "😕";
        else mood = "😢";
        
        // Update pet
        await storage.updatePet({
          happiness,
          energy,
          health,
          mood
        });
      }
      
      // Create transaction record
      const transaction = await storage.createTransaction({
        amount: transactionRequest.amount,
        category: transactionRequest.category,
        subcategory: transactionRequest.subcategory,
        description: transactionRequest.description,
        type: 'debit',
        isNeed,
        petReaction: currentPet?.mood || "😊"
      });
      
      res.status(201).json({
        transaction,
        bankResponse,
        petMood: {
          messageType: moodChanges.messageType,
          mood: currentPet?.mood || "😊"
        }
      });
      
    } catch (error) {
      res.status(500).json({ message: "Failed to process transaction", error });
    }
  });
  
  // Pet messages
  apiRouter.get("/pet/message", async (req: Request, res: Response) => {
    const messageTypes = {
      'happy_need': [
        "Yay! That's a smart purchase! Finny is nodding with approval! 🌟",
        "Taking care of necessities like a pro! Finny gives you a thumbs up! 💫",
        "You're doing great with essential spending! Finny is impressed! 🎯"
      ],
      'happy_save': [
        "Look at those savings grow! Finny is counting the money with a big smile! 💰",
        "We're getting closer to our goals! Finny does a victory dance! 🎉",
        "High five for being budget-smart! Finny raises his hand for a high five! ✋"
      ],
      'concerned_want': [
        "Hmm... do we really need this? Finny raises an eyebrow in question. 🤔",
        "Let's think about our savings goals! Finny taps his foot impatiently. 💭",
        "Maybe we could find a better deal? Finny crosses his arms in disappointment. 🔍"
      ],
      'warning': [
        "Careful with the budget! Finny is shaking his head in disapproval! ⚠️",
        "This is definitely a luxury! Finny dramatically clutches his wallet in pain. 😟",
        "Remember our savings goals! Finny looks at you with stern disappointment. 🎯"
      ]
    };
    
    const type = req.query.type as string || 'happy_need';
    const validType = ['happy_need', 'happy_save', 'concerned_want', 'warning'].includes(type) 
      ? type 
      : 'happy_need';
    
    const messages = messageTypes[validType as keyof typeof messageTypes];
    const randomIndex = Math.floor(Math.random() * messages.length);
    
    res.json({ message: messages[randomIndex], type: validType });
  });
  
  // Opt-out of financial tracking
  apiRouter.post("/tracking/opt-out", async (req: Request, res: Response) => {
    try {
      // Reset budget to default values
      const defaultBudget = {
        weeklyBudget: 3000,
        weeklySavingsGoal: 1000,
        emergencyBuffer: 500,
        currentSavings: 0,
        totalSpent: 0
      };
      
      await storage.updateBudgetSettings(defaultBudget);
      
      // Reset pet status
      await storage.updatePet({
        happiness: 80,
        energy: 80,
        health: 80,
        mood: "😊"
      });
      
      res.status(200).json({ 
        message: "Successfully opted out of financial tracking",
        success: true 
      });
    } catch (error) {
      console.error("Error opting out of tracking:", error);
      res.status(500).json({ 
        message: "Failed to opt out of tracking",
        success: false,
        error 
      });
    }
  });
  
  // Process weekly budget rollover
  apiRouter.post("/budget/weekly-rollover", async (req: Request, res: Response) => {
    try {
      const updatedBudget = await storage.processWeeklyRollover();
      
      if (!updatedBudget) {
        return res.status(404).json({
          message: "Budget not found",
          success: false
        });
      }
      
      // Update pet happiness based on successful savings
      const savings = updatedBudget.currentSavings;
      const savingsGoal = updatedBudget.weeklySavingsGoal;
      const savingsRatio = savings / savingsGoal;
      
      // Pet gets happier as savings increase toward goal
      let happinessBoost = 0;
      if (savings >= savingsGoal) {
        // Maximum happiness boost when savings goal is met
        happinessBoost = 10;
      } else if (savingsRatio >= 0.7) {
        // Good happiness boost when close to goal (>= 70%)
        happinessBoost = 7;
      } else if (savingsRatio >= 0.4) {
        // Modest happiness boost when on track (>= 40%)
        happinessBoost = 5;
      } else if (savingsRatio > 0) {
        // Small happiness boost for any savings
        happinessBoost = 3;
      }
      
      if (happinessBoost > 0) {
        const currentPet = await storage.getPet();
        if (currentPet) {
          // Calculate new happiness, ensuring it doesn't exceed 100
          const newHappiness = Math.min(100, currentPet.happiness + happinessBoost);
          
          await storage.updatePet({
            happiness: newHappiness,
            mood: "😄" // Happy mood due to savings
          });
        }
      }
      
      // Return the updated budget along with how much was added to savings
      const remainingBudget = updatedBudget.weeklyBudget - updatedBudget.totalSpent;
      const additionalSavings = remainingBudget > 0 ? remainingBudget : 0;
      
      res.status(200).json({
        message: "Weekly budget rollover processed successfully",
        success: true,
        budget: updatedBudget,
        additionalSavings,
        savingsProgress: {
          current: updatedBudget.currentSavings,
          goal: updatedBudget.weeklySavingsGoal,
          percentage: Math.min(100, Math.round((updatedBudget.currentSavings / updatedBudget.weeklySavingsGoal) * 100))
        }
      });
    } catch (error) {
      console.error("Error processing weekly rollover:", error);
      res.status(500).json({
        message: "Failed to process weekly rollover",
        success: false,
        error
      });
    }
  });
  
  app.use("/api", apiRouter);

  const httpServer = createServer(app);

  return httpServer;
}
