"use client";

import { motion, useScroll, useSpring } from "framer-motion";

export const APPLE_EASE = [0.22, 1, 0.36, 1];
export const APPLE_SPRING = { type: "spring", stiffness: 460, damping: 36, mass: 0.8 };

export function Reveal({ children, delay = 0, y = 14, className = "", ...rest }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: Math.min(y, 14) }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration: 0.38, delay: Math.min(delay, 0.08), ease: APPLE_EASE }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function HeroMount({ children, delay = 0, y = 12, className = "" }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.56, delay, ease: APPLE_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Razor-thin 1.5px reading progress hairline anchored under the sticky GlobalNav */
export function ScrollProgressHairline() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: "0% 50%" }}
      className="pointer-events-none absolute inset-x-0 -bottom-px h-[1.5px] bg-[#0071e3]/70"
    />
  );
}
