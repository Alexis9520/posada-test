"use client";

import React from "react";
import { useTheme } from "@/components/theme-provider";

interface WoodBackgroundProps {
  width: number;
  height: number;
}

export function WoodBackground({ width, height }: WoodBackgroundProps) {
  const { theme: currentTheme } = useTheme();
  const isDark = currentTheme === "dark";

  // Colores del tema
  const colors = {
    dark: {
      baseFill: "#1a140f",
      woodStroke: "#261c14",
      knots: "#5c4033",
      plankLines: "#120c08",
      vignette: ["#000000", "#000000", "#000000"],
      vignetteOpacity: [0.5, 0, 0.5],
    },
    light: {
      baseFill: "#f5e6d3",
      woodStroke: "#e8d4bc",
      knots: "#d4b896",
      plankLines: "#e0c8a8",
      vignette: ["#8b7355", "#f5e6d3", "#8b7355"],
      vignetteOpacity: [0.15, 0, 0.15],
    },
  };

  const theme = isDark ? colors.dark : colors.light;
  const patternId = `woodPatternTables-${isDark ? "dark" : "light"}`;
  const gradientId = `floorGradientTables-${isDark ? "dark" : "light"}`;

  return (
    <svg
      width={width}
      height={height}
      className="absolute inset-0 pointer-events-none"
      style={{ zIndex: 0 }}
    >
      <defs>
        {/* Wood pattern - Placas verticales */}
        <pattern id={patternId} width="60" height="200" patternUnits="userSpaceOnUse">
          <rect width="60" height="200" fill={theme.baseFill} />
          
          <path
            d="M30 0 Q28 50, 30 100 T30 200"
            stroke={theme.woodStroke}
            strokeWidth="0.5"
            fill="none"
          />
          <path
            d="M15 0 Q17 60, 15 120 T15 240"
            stroke={theme.woodStroke}
            strokeWidth="0.3"
            fill="none"
            opacity="0.6"
          />
          
          {/* Wood knots */}
          <ellipse cx="30" cy="40" rx="4" ry="8" fill={theme.knots} opacity="0.1" />
          <ellipse cx="45" cy="150" rx="3" ry="6" fill={theme.knots} opacity="0.08" />
        </pattern>

        {/* Floor gradient - Efecto de luces/sombras sutiles */}
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={theme.vignette[0]} stopOpacity={theme.vignetteOpacity[0]} />
          <stop offset="50%" stopColor={theme.vignette[1]} stopOpacity={theme.vignetteOpacity[1]} />
          <stop offset="100%" stopColor={theme.vignette[2]} stopOpacity={theme.vignetteOpacity[2]} />
        </linearGradient>
      </defs>

      {/* Base */}
      <rect width={width} height={height} fill={`url(#${patternId})`} />
      
      {/* Gradient overlay */}
      <rect width={width} height={height} fill={`url(#${gradientId})`} />

      {/* Vertical plank lines */}
      {Array.from({ length: Math.ceil(width / 50) }).map((_, i) => (
        <line
          key={i}
          x1={i * 50}
          y1={0}
          x2={i * 50}
          y2={height}
          stroke={theme.plankLines}
          strokeWidth="1"
          opacity={isDark ? 0.2 : 0.4}
        />
      ))}
    </svg>
  );
}
