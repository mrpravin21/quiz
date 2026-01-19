"use client";

import React from "react";

interface NeonButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    children: React.ReactNode;
    variant?: "primary" | "secondary";
}

export default function NeonButton({ children, className = "", variant = "primary", ...props }: NeonButtonProps) {
    const baseStyles = "relative px-6 py-3 rounded-lg font-bold text-white transition-all duration-300 transform hover:scale-105 active:scale-95";

    const variants = {
        primary: "bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:shadow-[0_0_20px_rgba(138,43,226,0.6)] border border-transparent",
        secondary: "bg-transparent border border-violet-500/50 hover:bg-violet-500/10 hover:shadow-[0_0_15px_rgba(138,43,226,0.3)]",
    };

    return (
        <button
            className={`${baseStyles} ${variants[variant]} ${className}`}
            {...props}
        >
            {children}
        </button>
    );
}
