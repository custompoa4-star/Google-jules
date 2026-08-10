import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface CharacterAssemblyProps {
  text: string;
  className?: string;
  delay?: number;
}

export const CharacterAssembly: React.FC<CharacterAssemblyProps> = ({
  text,
  className = '',
  delay = 0
}) => {
  const prefersReducedMotion = useReducedMotion();

  // If user prefers reduced motion, render plain text immediately
  if (prefersReducedMotion) {
    return <span className={className}>{text}</span>;
  }

  const characters = text.split('');

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05,
        delayChildren: delay,
      }
    }
  };

  const childVariants = {
    hidden: {
      opacity: 0,
      y: 25,
      scale: 0.7,
      rotate: -10
    },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      rotate: 0,
      transition: {
        type: 'spring',
        stiffness: 120,
        damping: 12,
      } as any
    }
  };

  return (
    <motion.span
      variants={containerVariants as any}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-50px' }}
      className={`inline-flex flex-wrap ${className}`}
    >
      {characters.map((char, index) => (
        <motion.span
          key={index}
          variants={childVariants as any}
          className="inline-block origin-center"
          style={{ whiteSpace: char === ' ' ? 'pre' : 'normal' }}
        >
          {char}
        </motion.span>
      ))}
    </motion.span>
  );
};
