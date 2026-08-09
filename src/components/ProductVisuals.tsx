import React from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';

// Nice Appalam - slightly irregular, golden, thin, crisp, with toasted blisters
export const NiceAppalamVisual: React.FC<{ size?: number; interactive?: boolean }> = ({
  size = 280,
  interactive = true
}) => {
  // Motion values for interactive 3D tilt
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const rotateX = useTransform(y, [-100, 100], [15, -15]);
  const rotateY = useTransform(x, [-100, 100], [-15, 15]);

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const mouseX = event.clientX - rect.left - width / 2;
    const mouseY = event.clientY - rect.top - height / 2;
    x.set(mouseX);
    y.set(mouseY);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        perspective: 1000,
        width: size,
        height: size,
        rotateX: interactive ? rotateX : 0,
        rotateY: interactive ? rotateY : 0,
      }}
      transition={{ type: 'spring', stiffness: 150, damping: 20 }}
      className="relative flex items-center justify-center select-none cursor-grab active:cursor-grabbing"
    >
      {/* 3D Drop Shadow layer */}
      <div
        className="absolute inset-0 rounded-full bg-charcoal/15 blur-xl filter"
        style={{
          width: '90%',
          height: '90%',
          transform: 'translateY(24px) scaleY(0.6) rotateX(60deg)',
          opacity: 0.8,
        }}
      />

      {/* The main Appalam SVG */}
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 300 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="filter drop-shadow-md transform duration-150"
      >
        <defs>
          {/* Main golden appetizing gradient */}
          <radialGradient id="appalamGrad" cx="45%" cy="45%" r="55%" fx="35%" fy="35%">
            <stop offset="0%" stopColor="#F9D788" />
            <stop offset="35%" stopColor="#E9B755" />
            <stop offset="75%" stopColor="#D89D31" />
            <stop offset="100%" stopColor="#B67B1B" />
          </radialGradient>

          {/* Blister/bubble inner shadow effect */}
          <radialGradient id="blisterGrad" cx="30%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFF3D4" stopOpacity="0.8" />
            <stop offset="50%" stopColor="#E0AC43" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#96610E" stopOpacity="0.7" />
          </radialGradient>

          {/* Golden crispy highlight gradient */}
          <linearGradient id="edgeHighlight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF8E7" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#9E690E" stopOpacity="0.3" />
          </linearGradient>
        </defs>

        {/* Slightly irregular organic Appalam shape (not a perfect circle) */}
        <path
          d="M150 15
             C 195 13,  235 32,  265 65
             C 295 98,  288 145, 282 185
             C 275 225, 245 265, 205 278
             C 165 290, 115 285, 80 268
             C 45 250,  18 215,  15 170
             C 12 125,  30 85,   60 55
             C 90 25,   110 17,  150 15 Z"
          fill="url(#appalamGrad)"
          stroke="url(#edgeHighlight)"
          strokeWidth="3"
        />

        {/* Tactile Toasted spots/blisters representing authentic homemade cooking */}
        {/* Blister 1 - large center left */}
        <circle cx="100" cy="110" r="14" fill="url(#blisterGrad)" opacity="0.85" />
        <path d="M 100 96 A 14 14 0 0 1 114 110" stroke="#FFF" strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />

        {/* Blister 2 - medium top right */}
        <circle cx="190" cy="95" r="12" fill="url(#blisterGrad)" opacity="0.9" />
        <path d="M 190 83 A 12 12 0 0 1 202 95" stroke="#FFF" strokeWidth="1" strokeLinecap="round" opacity="0.4" />

        {/* Blister 3 - smaller bottom center */}
        <circle cx="145" cy="205" r="10" fill="url(#blisterGrad)" opacity="0.8" />

        {/* Blister 4 - small near top left */}
        <circle cx="130" cy="65" r="8" fill="url(#blisterGrad)" opacity="0.8" />

        {/* Blister 5 - near bottom left */}
        <circle cx="75" cy="175" r="15" fill="url(#blisterGrad)" opacity="0.85" />

        {/* Blister 6 - near bottom right */}
        <circle cx="215" cy="180" r="13" fill="url(#blisterGrad)" opacity="0.85" />

        {/* Tiny toasted micro-specks to represent organic traditional composition */}
        <circle cx="90" cy="140" r="2.5" fill="#5F3A06" opacity="0.45" />
        <circle cx="170" cy="150" r="1.8" fill="#5F3A06" opacity="0.5" />
        <circle cx="135" cy="120" r="3" fill="#80500B" opacity="0.4" />
        <circle cx="205" cy="130" r="2" fill="#5F3A06" opacity="0.35" />
        <circle cx="160" cy="80" r="2" fill="#80500B" opacity="0.4" />
        <circle cx="115" cy="235" r="2.2" fill="#5F3A06" opacity="0.5" />
        <circle cx="230" cy="115" r="1.5" fill="#80500B" opacity="0.4" />
        <circle cx="165" cy="245" r="2.8" fill="#5F3A06" opacity="0.45" />

        {/* Salt or spice fine crystals */}
        <circle cx="110" cy="155" r="1.2" fill="#FFF" opacity="0.6" />
        <circle cx="185" cy="125" r="1" fill="#FFF" opacity="0.7" />
        <circle cx="140" cy="175" r="1.5" fill="#FFF" opacity="0.5" />
      </svg>
    </motion.div>
  );
};

// Onion Vadagam - textured dark-golden brown sun-dried spice & onion balls/fritters
export const OnionVadagamVisual: React.FC<{ size?: number; interactive?: boolean }> = ({
  size = 280,
  interactive = true
}) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const rotateX = useTransform(y, [-100, 100], [15, -15]);
  const rotateY = useTransform(x, [-100, 100], [-15, 15]);

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const mouseX = event.clientX - rect.left - width / 2;
    const mouseY = event.clientY - rect.top - height / 2;
    x.set(mouseX);
    y.set(mouseY);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        perspective: 1000,
        width: size,
        height: size,
        rotateX: interactive ? rotateX : 0,
        rotateY: interactive ? rotateY : 0,
      }}
      transition={{ type: 'spring', stiffness: 150, damping: 20 }}
      className="relative flex items-center justify-center select-none cursor-grab active:cursor-grabbing"
    >
      {/* Dynamic shadows */}
      <div
        className="absolute inset-0 rounded-full bg-charcoal/20 blur-xl filter"
        style={{
          width: '85%',
          height: '85%',
          transform: 'translateY(28px) scaleY(0.55) rotateX(60deg)',
          opacity: 0.85,
        }}
      />

      <svg
        width="100%"
        height="100%"
        viewBox="0 0 300 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="filter drop-shadow-lg transform duration-150"
      >
        <defs>
          {/* Rich textured brown gradient for the Vadagam body */}
          <radialGradient id="vadagamGrad1" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#C28947" />
            <stop offset="45%" stopColor="#9C5D24" />
            <stop offset="85%" stopColor="#70360D" />
            <stop offset="100%" stopColor="#4A2004" />
          </radialGradient>

          <radialGradient id="vadagamGrad2" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#D99E5C" />
            <stop offset="50%" stopColor="#A86A32" />
            <stop offset="85%" stopColor="#7D3E10" />
            <stop offset="100%" stopColor="#542506" />
          </radialGradient>

          {/* Caramelized onion flake gradient */}
          <linearGradient id="onionFlake" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6C2E1A" />
            <stop offset="100%" stopColor="#2E1108" />
          </linearGradient>

          <linearGradient id="onionHighlight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F5D0A9" />
            <stop offset="100%" stopColor="#9E5F2D" />
          </linearGradient>
        </defs>

        {/* Group representing a pile of 3 overlapping traditional sun-dried Vadagams */}

        {/* Back-left Vadagam */}
        <g transform="translate(45, 110) scale(0.75)" className="filter drop-shadow-md">
          <path
            d="M80 30 C120 15, 160 35, 165 75 C170 115, 140 155, 95 160 C50 165, 20 135, 15 95 C10 55, 40 45, 80 30 Z"
            fill="url(#vadagamGrad2)"
          />
          {/* Textured spices and seeds on back Vadagam */}
          <circle cx="80" cy="65" r="4" fill="#1C140E" />
          <circle cx="110" cy="90" r="5" fill="#3D5025" /> {/* curry leaf bit */}
          <circle cx="60" cy="110" r="3" fill="#D99E5C" />
          <rect x="95" y="110" width="12" height="6" rx="2" transform="rotate(25 95 110)" fill="url(#onionFlake)" />
        </g>

        {/* Back-right Vadagam */}
        <g transform="translate(130, 105) scale(0.78)" className="filter drop-shadow-md">
          <path
            d="M90 25 C135 10, 170 40, 168 80 C166 120, 130 150, 90 155 C50 160, 25 125, 30 85 C35 45, 45 40, 90 25 Z"
            fill="url(#vadagamGrad2)"
          />
          {/* Spices */}
          <circle cx="70" cy="80" r="4.5" fill="#1C140E" />
          <circle cx="120" cy="60" r="3.5" fill="#F0BF85" />
          <circle cx="100" cy="105" r="4" fill="#32451C" />
          <rect x="65" y="115" width="10" height="5" rx="1.5" transform="rotate(-35 65 115)" fill="url(#onionFlake)" />
        </g>

        {/* Main Front center Vadagam */}
        <g transform="translate(65, 55)">
          {/* Irregular bumpy textured main shape */}
          <path
            d="M95 20
               C 135 10, 175 35, 185 75
               C 195 115, 170 165, 125 175
               C 80 185, 30 155, 20 115
               C 10 75, 55 30, 95 20 Z"
            fill="url(#vadagamGrad1)"
            stroke="#542506"
            strokeWidth="1.5"
          />

          {/* Textured bumpy shadow layers inside */}
          <path d="M 60 40 Q 110 30 150 60" stroke="#FFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.15" />
          <path d="M 40 120 Q 90 155 140 130" stroke="#000" strokeWidth="3" strokeLinecap="round" opacity="0.25" />

          {/* Caramelized onion pieces (flat dark-red/brown rectangular flakes) */}
          <rect x="75" y="45" width="16" height="7" rx="2" transform="rotate(15 75 45)" fill="url(#onionFlake)" stroke="#1F0701" strokeWidth="0.5" />
          <rect x="130" y="70" width="14" height="8" rx="2.5" transform="rotate(-40 130 70)" fill="url(#onionFlake)" stroke="#1F0701" strokeWidth="0.5" />
          <rect x="55" y="95" width="18" height="7.5" rx="2" transform="rotate(65 55 95)" fill="url(#onionFlake)" stroke="#1F0701" strokeWidth="0.5" />
          <rect x="105" y="115" width="15" height="7" rx="2" transform="rotate(-15 105 115)" fill="url(#onionFlake)" stroke="#1F0701" strokeWidth="0.5" />
          <rect x="110" y="35" width="12" height="6" rx="1.5" transform="rotate(80 110 35)" fill="url(#onionFlake)" />

          {/* Soft onion slice slivers (pinkish/white translucent curves) */}
          <path d="M 85 85 Q 105 75 115 95" stroke="url(#onionHighlight)" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
          <path d="M 120 125 Q 135 115 145 135" stroke="url(#onionHighlight)" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.75" />

          {/* Mustard seeds (small dark spheres) */}
          <circle cx="50" cy="70" r="3.5" fill="#1C140E" />
          <circle cx="53" cy="72" r="1.2" fill="#FFF" opacity="0.3" /> {/* Highlight */}

          <circle cx="150" cy="100" r="4" fill="#150E09" />
          <circle cx="152" cy="102" r="1.5" fill="#FFF" opacity="0.3" />

          <circle cx="95" cy="85" r="3.8" fill="#1C140E" />
          <circle cx="97" cy="87" r="1.2" fill="#FFF" opacity="0.4" />

          <circle cx="85" cy="140" r="4.2" fill="#150E09" />
          <circle cx="135" cy="50" r="3" fill="#1C140E" />

          {/* Curry Leaves bits (dark green textured specks) */}
          <path d="M 65 50 C 65 50, 75 50, 80 58 C 75 62, 65 58, 65 50 Z" fill="#2E401A" stroke="#1D2A10" strokeWidth="0.5" />
          <path d="M 145 115 C 145 115, 155 120, 153 128 C 145 130, 140 123, 145 115 Z" fill="#3D5425" stroke="#233215" strokeWidth="0.5" />
          <path d="M 100 135 C 100 135, 110 142, 107 149 C 99 149, 95 143, 100 135 Z" fill="#2E401A" />

          {/* Urad dal or spices (light creamy specs) */}
          <ellipse cx="75" cy="115" rx="3" ry="1.8" transform="rotate(35 75 115)" fill="#F5D29E" />
          <ellipse cx="125" cy="95" rx="2.5" ry="1.5" transform="rotate(-25 125 95)" fill="#F9DEC0" />
          <ellipse cx="115" cy="65" rx="3.2" ry="1.7" transform="rotate(10 115 65)" fill="#F5D29E" />
        </g>
      </svg>
    </motion.div>
  );
};

// Wheel Appalam - spoked orange/yellow vibrant crunchy snack wheel
export const WheelAppalamVisual: React.FC<{ size?: number; interactive?: boolean }> = ({
  size = 280,
  interactive = true
}) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const rotateX = useTransform(y, [-100, 100], [15, -15]);
  const rotateY = useTransform(x, [-100, 100], [-15, 15]);

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const mouseX = event.clientX - rect.left - width / 2;
    const mouseY = event.clientY - rect.top - height / 2;
    x.set(mouseX);
    y.set(mouseY);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        perspective: 1000,
        width: size,
        height: size,
        rotateX: interactive ? rotateX : 0,
        rotateY: interactive ? rotateY : 0,
      }}
      transition={{ type: 'spring', stiffness: 150, damping: 20 }}
      className="relative flex items-center justify-center select-none cursor-grab active:cursor-grabbing"
    >
      {/* 3D Drop Shadow */}
      <div
        className="absolute inset-0 rounded-full bg-charcoal/15 blur-xl filter"
        style={{
          width: '90%',
          height: '90%',
          transform: 'translateY(24px) scaleY(0.6) rotateX(60deg)',
          opacity: 0.8,
        }}
      />

      <svg
        width="100%"
        height="100%"
        viewBox="0 0 300 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="filter drop-shadow-md transform duration-150"
      >
        <defs>
          {/* Vibrantly appetizing orange/yellow gradient */}
          <radialGradient id="wheelGrad" cx="45%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#F9C65F" />
            <stop offset="50%" stopColor="#ED8F34" />
            <stop offset="85%" stopColor="#DC6C1A" />
            <stop offset="100%" stopColor="#BC4C09" />
          </radialGradient>

          <linearGradient id="wheelHighlight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFEFD3" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#A43C04" stopOpacity="0.4" />
          </linearGradient>

          <radialGradient id="bubbleGrad" cx="30%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFF2D4" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#AF4507" stopOpacity="0.8" />
          </radialGradient>
        </defs>

        {/* Outer Wheel Rim - slightly warped and wavy to feel handmade */}
        <path
          d="M 150 20
             C 215 17,  275 60,  280 125
             C 285 190, 240 265, 175 278
             C 110 291, 35 240,  20 175
             C 5 110,   60 35,   110 23
             C 125 19,  135 21,  150 20 Z"
          stroke="url(#wheelGrad)"
          strokeWidth="22"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          className="filter drop-shadow"
        />

        {/* Highlight ring on outer rim */}
        <path
          d="M 150 25 C 210 22, 265 62, 270 125 C 275 185, 230 255, 170 268 C 110 281, 40 230, 28 170"
          stroke="url(#wheelHighlight)"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
          opacity="0.6"
        />

        {/* Inner hub ring */}
        <circle
          cx="148"
          cy="146"
          r="34"
          stroke="url(#wheelGrad)"
          strokeWidth="15"
          fill="none"
          className="filter drop-shadow-sm"
        />
        <circle
          cx="146"
          cy="144"
          r="34"
          stroke="url(#wheelHighlight)"
          strokeWidth="2"
          fill="none"
          opacity="0.5"
        />

        {/* Wheel Spokes (Connecting Rim to Hub) with handmade waviness */}
        {/* Spoke 1: 12 o'clock */}
        <path d="M 148 50 Q 146 95 148 112" stroke="url(#wheelGrad)" strokeWidth="16" strokeLinecap="round" />
        <path d="M 146 52 L 146 112" stroke="url(#wheelHighlight)" strokeWidth="2.5" opacity="0.5" />

        {/* Spoke 2: 2 o'clock */}
        <path d="M 230 90 Q 192 120 178 128" stroke="url(#wheelGrad)" strokeWidth="15" strokeLinecap="round" />
        <path d="M 228 92 L 178 128" stroke="url(#wheelHighlight)" strokeWidth="2" opacity="0.4" />

        {/* Spoke 3: 4 o'clock */}
        <path d="M 240 195 Q 195 170 178 162" stroke="url(#wheelGrad)" strokeWidth="15" strokeLinecap="round" />
        <path d="M 238 193 L 178 162" stroke="url(#wheelHighlight)" strokeWidth="2" opacity="0.4" />

        {/* Spoke 4: 6 o'clock */}
        <path d="M 148 245 Q 149 195 148 180" stroke="url(#wheelGrad)" strokeWidth="16" strokeLinecap="round" />
        <path d="M 148 245 L 148 180" stroke="url(#wheelHighlight)" strokeWidth="2.5" opacity="0.5" />

        {/* Spoke 5: 8 o'clock */}
        <path d="M 65 200 Q 105 170 120 160" stroke="url(#wheelGrad)" strokeWidth="15" strokeLinecap="round" />
        <path d="M 65 200 L 120 160" stroke="url(#wheelHighlight)" strokeWidth="2" opacity="0.4" />

        {/* Spoke 6: 10 o'clock */}
        <path d="M 60 95 Q 102 120 118 130" stroke="url(#wheelGrad)" strokeWidth="15" strokeLinecap="round" />
        <path d="M 60 95 L 118 130" stroke="url(#wheelHighlight)" strokeWidth="2" opacity="0.4" />

        {/* Tiny air blisters from frying/puffing */}
        <circle cx="150" cy="38" r="7" fill="url(#bubbleGrad)" />
        <circle cx="215" cy="72" r="6" fill="url(#bubbleGrad)" />
        <circle cx="255" cy="150" r="8" fill="url(#bubbleGrad)" />
        <circle cx="195" cy="230" r="7" fill="url(#bubbleGrad)" />
        <circle cx="90" cy="225" r="8" fill="url(#bubbleGrad)" />
        <circle cx="45" cy="130" r="7" fill="url(#bubbleGrad)" />
        <circle cx="148" cy="146" r="6" fill="url(#bubbleGrad)" />
        <circle cx="105" cy="100" r="5" fill="url(#bubbleGrad)" />
        <circle cx="190" cy="155" r="5" fill="url(#bubbleGrad)" />
      </svg>
    </motion.div>
  );
};
