import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { getPetStatus, updatePetStatus, getPetMessage } from "@/lib/api";
import { useQuery, useMutation } from "@tanstack/react-query";
import { PetStatus, PetMessage } from "@shared/types";
import { queryClient } from "@/lib/queryClient";

interface PetContextType {
  pet: PetStatus | undefined;
  message: string;
  messageType: string;
  isLoading: boolean;
  error: string | undefined;
  updatePet: (petData: Partial<PetStatus>) => Promise<PetStatus>;
  getRandomMessage: (type: string) => Promise<PetMessage>;
  refreshPet: () => void;
  setMessage: (newMessage: string, newType?: string) => void;
}

const PetContext = createContext<PetContextType | undefined>(undefined);

export const PetProvider = ({ children }: { children: ReactNode }) => {
  const [error, setError] = useState<string | undefined>(undefined);
  const [message, setMessage] = useState<string>("Let's manage our budget wisely today!");
  const [messageType, setMessageType] = useState<string>("happy_save");
  
  // Get pet status
  const { 
    data: pet,
    isLoading,
    error: petError,
    refetch: refreshPet
  } = useQuery<PetStatus>({
    queryKey: ['/api/pet'],
    refetchOnWindowFocus: false,
  });
  
  // Update pet mutation
  const { mutateAsync: updatePet } = useMutation({
    mutationFn: updatePetStatus,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/pet'] });
    },
    onError: (error: any) => {
      setError(error.message || "Failed to update pet");
    }
  });
  
  // Get pet message
  const getRandomMessage = async (type: string): Promise<PetMessage> => {
    try {
      const petMessage = await getPetMessage(type);
      setMessage(petMessage.message);
      setMessageType(petMessage.type);
      return petMessage;
    } catch (error: any) {
      setError(error.message || "Failed to get pet message");
      throw error;
    }
  };
  
  // Function to directly set a custom message and type
  const handleSetMessage = (newMessage: string, newType: string = "warning") => {
    setMessage(newMessage);
    setMessageType(newType);
  };
  
  useEffect(() => {
    if (petError) {
      setError((petError as Error).message || "Failed to load pet data");
    } else {
      setError(undefined);
    }
  }, [petError]);
  
  // Get initial random message
  useEffect(() => {
    const fetchInitialMessage = async () => {
      if (!isLoading && pet) {
        const avgAttributes = (pet.happiness + pet.energy + pet.health) / 3;
        const messageType = avgAttributes > 60 ? "happy_save" : "concerned_want";
        await getRandomMessage(messageType);
      }
    };
    
    fetchInitialMessage();
  }, [isLoading, pet]);
  
  return (
    <PetContext.Provider
      value={{
        pet,
        message,
        messageType,
        isLoading,
        error,
        updatePet,
        getRandomMessage,
        refreshPet,
        setMessage: handleSetMessage
      }}
    >
      {children}
    </PetContext.Provider>
  );
};

export const usePet = () => {
  const context = useContext(PetContext);
  if (context === undefined) {
    throw new Error("usePet must be used within a PetProvider");
  }
  return context;
};
