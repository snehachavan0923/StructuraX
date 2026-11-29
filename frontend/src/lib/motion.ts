import type { Transition, Variants } from "framer-motion";

export const springSubtle: Transition = {
  type: "spring",
  stiffness: 280,
  damping: 28,
  mass: 0.8,
};

export const springSnappy: Transition = {
  type: "spring",
  stiffness: 400,
  damping: 30,
};

export const springSmooth: Transition = {
  type: "spring",
  stiffness: 200,
  damping: 24,
};

export const springBouncy: Transition = {
  type: "spring",
  stiffness: 300,
  damping: 18,
};

export const easeOutQuad = [0.25, 0.46, 0.45, 0.94] as const;

export const fadeInVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.24, ease: easeOutQuad },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.16, ease: easeOutQuad },
  },
};

export const slideUpVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.25, ease: easeOutQuad },
  },
  exit: {
    opacity: 0,
    y: 8,
    transition: { duration: 0.18, ease: easeOutQuad },
  },
};

export const modalVariants: Variants = {
  hidden: { opacity: 0, scale: 0.96, y: 8 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: springSubtle,
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: 6,
    transition: { duration: 0.15, ease: easeOutQuad },
  },
};

export const drawerVariants: Variants = {
  closed: { x: "-100%", opacity: 0.5 },
  open: {
    x: 0,
    opacity: 1,
    transition: springSmooth,
  },
};

export const nodeAnimationVariants: Variants = {
  initial: { opacity: 0, scale: 0.7, y: -20 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: springSnappy,
  },
  exit: {
    opacity: 0,
    scale: 0.6,
    y: 20,
    transition: { duration: 0.2 },
  },
  hover: {
    scale: 1.05,
    y: -3,
    transition: { duration: 0.15 },
  },
  tap: {
    scale: 0.96,
  },
};

export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.04,
    },
  },
};

export function getReducedMotionVariants(variants: Variants, prefersReduced: boolean): Variants {
  if (!prefersReduced) return variants;

  return {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.01 } },
    exit: { opacity: 0, transition: { duration: 0.01 } },
  };
}
