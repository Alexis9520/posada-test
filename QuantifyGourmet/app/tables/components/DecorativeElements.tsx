"use client";

import React, { memo } from "react";
import { cn } from "@/lib/utils";
import { DecorativeElement } from "@/app/tables/lib/tableLayouts";

interface DecorativeElementsProps {
  elements: DecorativeElement[];
}

// Icono de cocina
function KitchenIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M8 3h8v4H8zM5 7h14v14H5z" />
      <path d="M9 11h6M9 15h6M9 19h6" strokeLinecap="round" />
      <circle cx="17" cy="10" r="1" fill="currentColor" />
    </svg>
  );
}

// Icono de planta
function PlantIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M12 22V12" strokeLinecap="round" />
      <path d="M12 12c0-3 2-5 5-5s5 2 5 5-2 3-5 3h-5z" />
      <path d="M12 12c0-4-3-7-6-7s-6 3-6 7 3 4 6 4h6z" />
      <path d="M12 12c0-2-1-4-3-4s-3 2-3 4" />
    </svg>
  );
}

// Icono de baño
function BathroomIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M5 5h14v14H5z" />
      <circle cx="12" cy="9" r="2" />
      <path d="M9 16h6M10 13h4" strokeLinecap="round" />
    </svg>
  );
}

function DecorativeElementComponent({ element }: { element: DecorativeElement }) {
  const getIcon = () => {
    switch (element.type) {
      case "kitchen":
        return <KitchenIcon className="w-8 h-8 text-white/80" />;
      case "plant":
        return <PlantIcon className="w-6 h-6 text-white" />;
      case "bathroom":
        return <BathroomIcon className="w-6 h-6 text-white" />;
      default:
        return null;
    }
  };

  const getShapeClass = () => {
    switch (element.type) {
      case "plant":
        return "rounded-full";
      case "kitchen":
      case "bathroom":
        return "rounded-lg";
      default:
        return "rounded";
    }
  };

  return (
    <div
      className={cn(
        "absolute pointer-events-none select-none flex flex-col items-center justify-center shadow-md",
        getShapeClass()
      )}
      style={{
        left: element.position.x,
        top: element.position.y,
        width: element.size.width,
        height: element.size.height,
        backgroundColor: element.color,
        border: `3px solid ${element.borderColor}`,
        boxShadow: `0 4px 12px ${element.borderColor}40`,
      }}
    >
      {/* Icono */}
      <div className="mb-1">{getIcon()}</div>
      
      {/* Label */}
      <span 
        className={cn(
          "font-bold text-white uppercase tracking-wider",
          element.type === "kitchen" ? "text-base" : "text-xs"
        )}
        style={{ 
          textShadow: "0 1px 2px rgba(0,0,0,0.3)",
          fontFamily: "system-ui, sans-serif"
        }}
      >
        {element.label}
      </span>
    </div>
  );
}

function DecorativeElementsComponent({ elements }: DecorativeElementsProps) {
  return (
    <>
      {elements.map((element) => (
        <DecorativeElementComponent key={element.id} element={element} />
      ))}
    </>
  );
}

export const DecorativeElements = memo(DecorativeElementsComponent);
DecorativeElements.displayName = "DecorativeElements";
