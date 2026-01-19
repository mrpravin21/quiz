import React from "react";

interface GlassCardProps {
    children: React.ReactNode;
    className?: string;
    onClick?: () => void;
}

export default function GlassCard({ children, className = "", onClick }: GlassCardProps) {
    return (
        <div
            onClick={onClick}
            className={`bg-black/30 backdrop-blur-md border border-white/10 rounded-3xl shadow-xl ${className}`}
        >
            {children}
        </div>
    )
}
