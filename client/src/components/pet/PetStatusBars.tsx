import React from "react";
import { Progress } from "@/components/ui/progress";
import { usePet } from "@/context/PetContext";
import { Skeleton } from "@/components/ui/skeleton";

const PetStatusBars: React.FC = () => {
  const { pet, isLoading } = usePet();
  
  if (isLoading) {
    return (
      <div className="w-full space-y-3 mt-2">
        {[...Array(3)].map((_, i) => (
          <div key={i}>
            <div className="flex justify-between items-center mb-1">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-5 w-10" />
            </div>
            <Skeleton className="h-2.5 w-full" />
          </div>
        ))}
      </div>
    );
  }
  
  return (
    <div className="w-full space-y-3 mt-2">
      <div>
        <div className="flex justify-between items-center mb-1">
          <div className="flex items-center">
            <span className="mr-1">❤️</span>
            <span className="text-sm font-medium">Happiness</span>
          </div>
          <span className="text-xs font-semibold">{pet?.happiness || 0}%</span>
        </div>
        <Progress value={pet?.happiness || 0} className="h-2.5 bg-gray-200" indicatorClassName="bg-primary" />
      </div>
      
      <div>
        <div className="flex justify-between items-center mb-1">
          <div className="flex items-center">
            <span className="mr-1">⚡</span>
            <span className="text-sm font-medium">Energy</span>
          </div>
          <span className="text-xs font-semibold">{pet?.energy || 0}%</span>
        </div>
        <Progress value={pet?.energy || 0} className="h-2.5 bg-gray-200" indicatorClassName="bg-secondary" />
      </div>
      
      <div>
        <div className="flex justify-between items-center mb-1">
          <div className="flex items-center">
            <span className="mr-1">💪</span>
            <span className="text-sm font-medium">Health</span>
          </div>
          <span className="text-xs font-semibold">{pet?.health || 0}%</span>
        </div>
        <Progress value={pet?.health || 0} className="h-2.5 bg-gray-200" indicatorClassName="bg-warning" />
      </div>
    </div>
  );
};

export default PetStatusBars;
