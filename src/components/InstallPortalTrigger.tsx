"use client";

import React, { useState } from "react";
import { Smartphone } from "lucide-react";
import { InstallAppModal } from "@/components/InstallAppModal";

export function InstallPortalTrigger() {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <>
            <button
                type="button"
                onClick={() => setIsOpen(true)}
                className="min-h-[44px] px-2.5 inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10 transition-colors rounded-lg"
            >
                <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Pasang App &amp; Widget</span>
            </button>

            <InstallAppModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
        </>
    );
}
