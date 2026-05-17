import React from "react";
import PetStatusBars from "./PetStatusBars";
import { usePet } from "@/context/PetContext";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";

// Shiba Inu SVG graphics (as base64 encoded data URLs)
const SHIBA_SVGS = {
  superHappy: `data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgMjAwIj48c3R5bGU+QGtleWZyYW1lcyB0YWlsV2FnIHswJXt0cmFuc2Zvcm06cm90YXRlKC01ZGVnKX01MCV7dHJhbnNmb3JtOnJvdGF0ZSg1ZGVnKX0xMDAle3RyYW5zZm9ybTpyb3RhdGUoLTVkZWcpfX1Aa2V5ZnJhbWVzIGVhclR3aXRjaCB7MCV7dHJhbnNmb3JtOnJvdGF0ZSgwZGVnKX01MCV7dHJhbnNmb3JtOnJvdGF0ZSg1ZGVnKX0xMDAle3RyYW5zZm9ybTpyb3RhdGUoMGRlZyl9fTwvc3R5bGU+PGVsbGlwc2UgY3g9IjEwMCIgY3k9IjEzMCIgcng9IjcwIiByeT0iNTAiIGZpbGw9IiNlNmIxNTgiLz48ZyBpZD0idGFpbCIgc3R5bGU9ImFuaW1hdGlvbjp0YWlsV2FnIDFzIGluZmluaXRlIGVhc2UtaW4tb3V0Ij48cGF0aCBkPSJNMzAsMTMwIEMxMCwxMjAgMTAsMTAwIDIwLDkwIiBzdHJva2U9IiNlNmIxNTgiIHN0cm9rZS13aWR0aD0iMTUiIGZpbGw9Im5vbmUiLz48L2c+PGNpcmNsZSBjeD0iMTAwIiBjeT0iMTAwIiByPSI2MCIgZmlsbD0iI2U2YjE1OCIvPjxnIGlkPSJlYXJzIj48cGF0aCBkPSJNNjAsNjAgTDUwLDMwIiBzdHJva2U9IiNlNmIxNTgiIHN0cm9rZS13aWR0aD0iMTIiIGZpbGw9Im5vbmUiIHN0eWxlPSJhbmltYXRpb246ZWFyVHdpdGNoIDJzIGluZmluaXRlIi8+PHBhdGggZD0iTTE0MCw2MCBMMTU1LDMwIiBzdHJva2U9IiNlNmIxNTgiIHN0cm9rZS13aWR0aD0iMTIiIGZpbGw9Im5vbmUiIHN0eWxlPSJhbmltYXRpb246ZWFyVHdpdGNoIDJzIGluZmluaXRlIi8+PC9nPjxjaXJjbGUgY3g9IjgwIiBjeT0iOTAiIHI9IjgiIGZpbGw9IiMzMzMiLz48Y2lyY2xlIGN4PSIxMjAiIGN5PSI5MCIgcj0iOCIgZmlsbD0iIzMzMyIvPjxwYXRoIGQ9Ik05MCwxMTAgUTEwMCwxMjUgMTEwLDExMCIgc3Ryb2tlPSIjMzMzIiBzdHJva2Utd2lkdGg9IjMiIGZpbGw9Im5vbmUiLz48Y2lyY2xlIGN4PSI3NyIgY3k9Ijg3IiByPSIzIiBmaWxsPSIjZmZmIi8+PGNpcmNsZSBjeD0iMTE3IiBjeT0iODciIHI9IjMiIGZpbGw9IiNmZmYiLz48L3N2Zz4=`,
  
  happy: `data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgMjAwIj48c3R5bGU+QGtleWZyYW1lcyBib2R5U3dheSB7MCV7dHJhbnNmb3JtOnRyYW5zbGF0ZSgtM3B4LCAwKX01MCV7dHJhbnNmb3JtOnRyYW5zbGF0ZSgzcHgsIDApfTEwMCV7dHJhbnNmb3JtOnRyYW5zbGF0ZSgtM3B4LCAwKX19PC9zdHlsZT48ZyBpZD0iYm9keSIgc3R5bGU9ImFuaW1hdGlvbjpib2R5U3dheSAxLjVzIGluZmluaXRlIj48ZWxsaXBzZSBjeD0iMTAwIiBjeT0iMTMwIiByeD0iNzAiIHJ5PSI1MCIgZmlsbD0iI2U2YjE1OCIvPjxwYXRoIGQ9Ik0zMCwxMzAgQzEwLDEyMCAxMCwxMDAgMjAsOTAiIHN0cm9rZT0iI2U2YjE1OCIgc3Ryb2tlLXdpZHRoPSIxNSIgZmlsbD0ibm9uZSIvPjxjaXJjbGUgY3g9IjEwMCIgY3k9IjEwMCIgcj0iNjAiIGZpbGw9IiNlNmIxNTgiLz48cGF0aCBkPSJNNjAsNjAgTDUwLDMwIiBzdHJva2U9IiNlNmIxNTgiIHN0cm9rZS13aWR0aD0iMTIiIGZpbGw9Im5vbmUiLz48cGF0aCBkPSJNMTQwLDYwIEwxNTUsMzAiIHN0cm9rZT0iI2U2YjE1OCIgc3Ryb2tlLXdpZHRoPSIxMiIgZmlsbD0ibm9uZSIvPjwvZz48Y2lyY2xlIGN4PSI4MCIgY3k9IjkwIiByPSI4IiBmaWxsPSIjMzMzIi8+PGNpcmNsZSBjeD0iMTIwIiBjeT0iOTAiIHI9IjgiIGZpbGw9IiMzMzMiLz48cGF0aCBkPSJNOTAsMTEwIFExMDAsMTIwIDExMCwxMTAiIHN0cm9rZT0iIzMzMyIgc3Ryb2tlLXdpZHRoPSIzIiBmaWxsPSJub25lIi8+PGNpcmNsZSBjeD0iNzciIGN5PSI4NyIgcj0iMyIgZmlsbD0iI2ZmZiIvPjxjaXJjbGUgY3g9IjExNyIgY3k9Ijg3IiByPSIzIiBmaWxsPSIjZmZmIi8+PC9zdmc+`,
  
  content: `data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgMjAwIj48c3R5bGU+QGtleWZyYW1lcyBicmVhdGhpbmcgezAle3RyYW5zZm9ybTpzY2FsZSgxKX01MCV7dHJhbnNmb3JtOnNjYWxlKDEuMDEpfTEwMCV7dHJhbnNmb3JtOnNjYWxlKDEpfX08L3N0eWxlPjxnIGlkPSJib2R5IiBzdHlsZT0iYW5pbWF0aW9uOmJyZWF0aGluZyA0cyBpbmZpbml0ZSI+PGVsbGlwc2UgY3g9IjEwMCIgY3k9IjEzMCIgcng9IjcwIiByeT0iNTAiIGZpbGw9IiNlNmIxNTgiLz48cGF0aCBkPSJNMzAsMTMwIEMxMCwxMjAgMTAsMTAwIDIwLDkwIiBzdHJva2U9IiNlNmIxNTgiIHN0cm9rZS13aWR0aD0iMTUiIGZpbGw9Im5vbmUiLz48Y2lyY2xlIGN4PSIxMDAiIGN5PSIxMDAiIHI9IjYwIiBmaWxsPSIjZTZiMTU4Ii8+PHBhdGggZD0iTTYwLDYwIEw1MCwzMCIgc3Ryb2tlPSIjZTZiMTU4IiBzdHJva2Utd2lkdGg9IjEyIiBmaWxsPSJub25lIi8+PHBhdGggZD0iTTE0MCw2MCBMMTU1LDMwIiBzdHJva2U9IiNlNmIxNTgiIHN0cm9rZS13aWR0aD0iMTIiIGZpbGw9Im5vbmUiLz48L2c+PGNpcmNsZSBjeD0iODAiIGN5PSI5MCIgcj0iOCIgZmlsbD0iIzMzMyIvPjxjaXJjbGUgY3g9IjEyMCIgY3k9IjkwIiByPSI4IiBmaWxsPSIjMzMzIi8+PHBhdGggZD0iTTgwLDExNSBRMTAwLDExOCAxMjAsMTE1IiBzdHJva2U9IiMzMzMiIHN0cm9rZS13aWR0aD0iMyIgZmlsbD0ibm9uZSIvPjxjaXJjbGUgY3g9Ijc3IiBjeT0iODciIHI9IjMiIGZpbGw9IiNmZmYiLz48Y2lyY2xlIGN4PSIxMTciIGN5PSI4NyIgcj0iMyIgZmlsbD0iI2ZmZiIvPjwvc3ZnPg==`,
  
  concerned: `data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgMjAwIj48c3R5bGU+QGtleWZyYW1lcyBoZWFkVGlsdCB7MCV7dHJhbnNmb3JtOnJvdGF0ZSgwZGVnKX01MCV7dHJhbnNmb3JtOnJvdGF0ZSgzZGVnKX0xMDAle3RyYW5zZm9ybTpyb3RhdGUoMGRlZyl9fTwvc3R5bGU+PGVsbGlwc2UgY3g9IjEwMCIgY3k9IjEzMCIgcng9IjcwIiByeT0iNTAiIGZpbGw9IiNlNmIxNTgiLz48cGF0aCBkPSJNMzAsMTMwIEMxMCwxMjAgMTAsMTAwIDIwLDkwIiBzdHJva2U9IiNlNmIxNTgiIHN0cm9rZS13aWR0aD0iMTUiIGZpbGw9Im5vbmUiLz48ZyBpZD0iaGVhZCIgc3R5bGU9InRyYW5zZm9ybS1vcmlnaW46MTAwcHggMTAwcHg7IGFuaW1hdGlvbjpoZWFkVGlsdCAzcyBpbmZpbml0ZSI+PGNpcmNsZSBjeD0iMTAwIiBjeT0iMTAwIiByPSI2MCIgZmlsbD0iI2U2YjE1OCIvPjxwYXRoIGQ9Ik02MCw2MCBMNTAsMzAiIHN0cm9rZT0iI2U2YjE1OCIgc3Ryb2tlLXdpZHRoPSIxMiIgZmlsbD0ibm9uZSIvPjxwYXRoIGQ9Ik0xNDAsNjAgTDE1NSwzMCIgc3Ryb2tlPSIjZTZiMTU4IiBzdHJva2Utd2lkdGg9IjEyIiBmaWxsPSJub25lIi8+PGNpcmNsZSBjeD0iODAiIGN5PSI5MCIgcj0iOCIgZmlsbD0iIzMzMyIvPjxjaXJjbGUgY3g9IjEyMCIgY3k9IjkwIiByPSI4IiBmaWxsPSIjMzMzIi8+PHBhdGggZD0iTTgwLDEyMCBRMTAwLDExMCAxMjAsMTIwIiBzdHJva2U9IiMzMzMiIHN0cm9rZS13aWR0aD0iMyIgZmlsbD0ibm9uZSIvPjxjaXJjbGUgY3g9Ijc3IiBjeT0iODciIHI9IjMiIGZpbGw9IiNmZmYiLz48Y2lyY2xlIGN4PSIxMTciIGN5PSI4NyIgcj0iMyIgZmlsbD0iI2ZmZiIvPjwvZz48L3N2Zz4=`,
  
  sad: `data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMDAgMjAwIj48c3R5bGU+QGtleWZyYW1lcyBkcm9vcGluZ0VhcnMgezAle3RyYW5zZm9ybTpyb3RhdGUoMGRlZyl9NTAle3RyYW5zZm9ybTpyb3RhdGUoLTNkZWcpfTEwMCV7dHJhbnNmb3JtOnJvdGF0ZSgwZGVnKX19PC9zdHlsZT48ZWxsaXBzZSBjeD0iMTAwIiBjeT0iMTMwIiByeD0iNzAiIHJ5PSI1MCIgZmlsbD0iI2U2YjE1OCIvPjxwYXRoIGQ9Ik0zMCwxMzAgQzEwLDEyMCAxMCwxMDAgMjAsOTAiIHN0cm9rZT0iI2U2YjE1OCIgc3Ryb2tlLXdpZHRoPSIxNSIgZmlsbD0ibm9uZSIvPjxjaXJjbGUgY3g9IjEwMCIgY3k9IjEwMCIgcj0iNjAiIGZpbGw9IiNlNmIxNTgiLz48ZyBpZD0iZWFycyIgc3R5bGU9InRyYW5zZm9ybS1vcmlnaW46MTAwcHggNjBweDsgYW5pbWF0aW9uOmRyb29waW5nRWFycyAzcyBpbmZpbml0ZSI+PHBhdGggZD0iTTYwLDYwIEw1MCwzMCIgc3Ryb2tlPSIjZTZiMTU4IiBzdHJva2Utd2lkdGg9IjEyIiBmaWxsPSJub25lIi8+PHBhdGggZD0iTTE0MCw2MCBMMTU1LDMwIiBzdHJva2U9IiNlNmIxNTgiIHN0cm9rZS13aWR0aD0iMTIiIGZpbGw9Im5vbmUiLz48L2c+PGNpcmNsZSBjeD0iODAiIGN5PSI5MCIgcj0iOCIgZmlsbD0iIzMzMyIvPjxjaXJjbGUgY3g9IjEyMCIgY3k9IjkwIiByPSI4IiBmaWxsPSIjMzMzIi8+PHBhdGggZD0iTTgwLDEyNSBRMTAwLDEzNSAxMjAsMTI1IiBzdHJva2U9IiMzMzMiIHN0cm9rZS13aWR0aD0iMyIgZmlsbD0ibm9uZSIvPjxjaXJjbGUgY3g9Ijc3IiBjeT0iODciIHI9IjMiIGZpbGw9IiNmZmYiLz48Y2lyY2xlIGN4PSIxMTciIGN5PSI4NyIgcj0iMyIgZmlsbD0iI2ZmZiIvPjwvc3ZnPg==`
};

const PetSection: React.FC = () => {
  const { pet, message, messageType, isLoading } = usePet();
  
  // Get Shiba image based on mood
  const getPetImage = () => {
    if (!pet) return SHIBA_SVGS.content;
    
    const avgAttr = (pet.happiness + pet.energy + pet.health) / 3;
    
    if (avgAttr >= 80) return SHIBA_SVGS.superHappy; // Super happy
    if (avgAttr >= 60) return SHIBA_SVGS.happy; // Happy
    if (avgAttr >= 40) return SHIBA_SVGS.content; // Content
    if (avgAttr >= 20) return SHIBA_SVGS.concerned; // Concerned
    return SHIBA_SVGS.sad; // Sad
  };
  
  // Get message background color based on type
  const getMessageBgColor = () => {
    switch (messageType) {
      case 'happy_need':
      case 'happy_save':
        return 'bg-light-green';
      case 'concerned_want':
        return 'bg-light-amber';
      case 'warning':
        return 'bg-red-100';
      default:
        return 'bg-light-green';
    }
  };
  
  return (
    <>
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        {/* Pet Display Area */}
        <div className="bg-gradient-to-br from-primary/20 to-secondary/20 p-6 flex flex-col items-center">
          <div className="text-center">
            <h2 className="font-nunito font-bold text-xl mb-2">Finny</h2>
            <p className="text-gray-600 text-sm">Your financial guardian!</p>
          </div>

          {/* Pet Avatar */}
          <div className="my-6 relative">
            {isLoading ? (
              <Skeleton className="w-40 h-40 rounded-full" />
            ) : (
              <motion.div 
                className="w-40 h-40 rounded-full bg-white shadow-lg flex items-center justify-center p-2 relative"
                animate={{ y: [0, -5, 0] }}
                transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
              >
                <img 
                  src={getPetImage()} 
                  alt="Finny character" 
                  className="w-full h-full object-contain"
                />
              </motion.div>
            )}
            
            {/* Mood Indicator */}
            {isLoading ? (
              <Skeleton className="absolute bottom-0 right-0 w-12 h-12 rounded-full" />
            ) : (
              <motion.div 
                className="absolute bottom-0 right-0 bg-white rounded-full w-12 h-12 flex items-center justify-center shadow-lg border-4 border-light"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 20 }}
              >
                <span className="text-2xl">{pet?.mood || "😊"}</span>
              </motion.div>
            )}
          </div>

          {/* Pet Status Bars */}
          <PetStatusBars />
        </div>

        {/* Pet Dialog */}
        <div className="p-4 border-t border-gray-100">
          {isLoading ? (
            <Skeleton className="w-full h-16 rounded-xl" />
          ) : (
            <div className={`${getMessageBgColor()} rounded-xl p-3 relative`}>
              <div className={`absolute top-0 left-6 transform -translate-y-1/2 w-4 h-4 ${getMessageBgColor()} rotate-45`}></div>
              <p className="text-sm">{message}</p>
            </div>
          )}
        </div>
      </div>

      {/* Financial Advice Message */}
      <div className="bg-white rounded-xl p-4 shadow mt-4">
        <h3 className="font-medium text-base mb-2">Financial Tips</h3>
        <p className="text-sm text-gray-600">
          {pet && pet.happiness < 40 
            ? "Finny is disappointed. Focus on essential needs and cut unnecessary spending immediately!" 
            : pet && pet.happiness > 70 
              ? "Finny approves of your financial decisions! Keep up the good work." 
              : "Finny advises you to track spending carefully and prioritize needs over wants."}
        </p>
      </div>
    </>
  );
};

export default PetSection;
