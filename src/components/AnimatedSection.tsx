"use client";

import React from "react";
import { m } from "framer-motion";
import { useSafeReducedMotion } from "@/hooks/useSafeReducedMotion";

interface AnimatedSectionProps {
    children: React.ReactNode;
    className?: string;
    delay?: number;
    direction?: "up" | "down" | "left" | "right" | "none";
    id?: string;
    role?: string;
    "aria-label"?: string;
    "aria-labelledby"?: string;
}

const directionOffset = {
    up: { x: 0, y: 10 },
    down: { x: 0, y: -10 },
    left: { x: 10, y: 0 },
    right: { x: -10, y: 0 },
    none: { x: 0, y: 0 },
};

const SMOOTH_EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Pembungkus section dengan animasi masuk GPU-friendly saat masuk viewport.
 */
export function AnimatedSection({
    children,
    className,
    delay = 0,
    direction = "up",
    ...rest
}: AnimatedSectionProps) {
    const prefersReducedMotion = useSafeReducedMotion();
    const offset = directionOffset[direction];

    return (
        <m.section
            className={className}
            initial={
                prefersReducedMotion
                    ? false
                    : { opacity: 0, x: offset.x, y: offset.y }
            }
            whileInView={{ opacity: 1, x: 0, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{
                duration: prefersReducedMotion ? 0.01 : 0.32,
                delay: prefersReducedMotion ? 0 : delay,
                ease: SMOOTH_EASE,
            }}
            {...rest}
        >
            {children}
        </m.section>
    );
}

interface AnimatedCardProps {
    children: React.ReactNode;
    className?: string;
    index?: number;
}

/**
 * Pembungkus kartu ringan dengan stagger terbatas agar tetap enteng pada daftar panjang.
 * Efek hover ditangani CSS `.hover-lift` pada elemen kartu internal agar tidak ganda.
 */
export function AnimatedCard({
    children,
    className,
    index = 0,
}: AnimatedCardProps) {
    const prefersReducedMotion = useSafeReducedMotion();

    return (
        <m.div
            className={className}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{
                duration: prefersReducedMotion ? 0.01 : 0.24,
                delay: prefersReducedMotion ? 0 : Math.min(index * 0.035, 0.14),
                ease: SMOOTH_EASE,
            }}
        >
            {children}
        </m.div>
    );
}

interface AnimatedProgressBarProps {
    percentage: number;
    className?: string;
    barClassName?: string;
}

/**
 * Progress bar memakai transform scaleX (GPU-composited) agar tidak memicu layout reflow.
 */
export function AnimatedProgressBar({
    percentage,
    className = "w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden",
    barClassName = "h-full w-full origin-left bg-emerald-600 dark:bg-emerald-400 rounded-full",
}: AnimatedProgressBarProps) {
    const prefersReducedMotion = useSafeReducedMotion();
    const clamped = Math.min(100, Math.max(0, percentage)) / 100;

    return (
        <div className={className}>
            <m.div
                className={barClassName}
                initial={{ scaleX: prefersReducedMotion ? clamped : 0 }}
                animate={{ scaleX: clamped }}
                transition={{
                    duration: prefersReducedMotion ? 0.01 : 0.5,
                    ease: SMOOTH_EASE,
                }}
            />
        </div>
    );
}

interface PageTransitionProps {
    children: React.ReactNode;
    className?: string;
}

/**
 * Transisi halus pembuka konten utama setiap rute.
 */
export function PageTransition({ children, className }: PageTransitionProps) {
    const prefersReducedMotion = useSafeReducedMotion();

    return (
        <m.div
            className={className}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
                duration: prefersReducedMotion ? 0.01 : 0.24,
                ease: SMOOTH_EASE,
            }}
        >
            {children}
        </m.div>
    );
}
