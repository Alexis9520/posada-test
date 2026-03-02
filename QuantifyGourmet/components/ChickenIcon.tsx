import React, { forwardRef } from 'react';

export const ChickenIcon = forwardRef<SVGSVGElement, React.SVGProps<SVGSVGElement>>(
  ({ size = 24, className, ...props }, ref) => {
    return (
      <svg
        ref={ref}
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        {...props}
      >
        {/* Parte carnosa del muslito */}
        <path d="M15.4 10.4c3.4 3.4 3.1 8 1.1 10.1s-6.7 2.3-10.1-1.1c-3.4-3.4-3.1-8-1.1-10.1s6.7-2.3 10.1 1.1z" />
        {/* Hueso */}
        <path d="m11.2 11.2-6.5-6.5" />
        {/* Extremos del hueso */}
        <path d="M5 2c1 0 2 .5 2 1.5S6 5 5 5s-2-.5-2-1.5S4 2 5 2z" />
        <path d="M2 5c0-1 .5-2 1.5-2S5 4 5 5s-.5 2-1.5 2S2 6 2 5z" />
      </svg>
    );
  }
);

ChickenIcon.displayName = 'ChickenIcon';
