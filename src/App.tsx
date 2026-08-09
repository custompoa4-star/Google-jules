import React, { useState, useEffect } from 'react';
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useSpring,
  useReducedMotion
} from 'framer-motion';
import {
  ShoppingBag,
  Menu,
  X,
  MessageSquare,
  Check,
  ChevronRight,
  MapPin,
  User,
  Phone,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  Zap,
  ArrowRight
} from 'lucide-react';
import {
  NiceAppalamVisual,
  OnionVadagamVisual,
  WheelAppalamVisual
} from './components/ProductVisuals';

// Character-by-character text-roll navigation link
const TextRollLink: React.FC<{
  href: string;
  label: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void
}> = ({ href, label, onClick }) => {
  return (
    <a
      href={href}
      onClick={onClick}
      className="relative block overflow-hidden group text-charcoal font-semibold text-sm tracking-wider uppercase px-4 py-2"
    >
      <div className="flex overflow-hidden relative">
        {/* Normal state */}
        <span className="flex transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] group-hover:-translate-y-full">
          {label.split('').map((char, index) => (
            <span
              key={index}
              style={{ transitionDelay: `${index * 25}ms` }}
              className="inline-block transition-transform duration-500"
            >
              {char === ' ' ? '\u00A0' : char}
            </span>
          ))}
        </span>
        {/* Hover/Active state rolling from below */}
        <span className="flex absolute top-0 left-0 transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] translate-y-full group-hover:translate-y-0">
          {label.split('').map((char, index) => (
            <span
              key={index}
              style={{ transitionDelay: `${index * 25}ms` }}
              className="inline-block text-primary font-bold transition-transform duration-500"
            >
              {char === ' ' ? '\u00A0' : char}
            </span>
          ))}
        </span>
      </div>
    </a>
  );
};

interface FallingItem {
  id: number;
  x: number; // percentage across screen width
  y: number; // top offset in pixels (inside the game box container)
  speed: number;
  size: number;
  rotation: number;
  rotationSpeed: number;
  type: 'Nice Appalam' | 'Onion Vadagam' | 'Wheel Appalam';
}

interface ScorePop {
  id: number;
  x: number;
  y: number;
  text: string;
}

export default function App() {
  const prefersReducedMotion = useReducedMotion();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Game states
  const [gameScore, setGameScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isGamePlaying, setIsGamePlaying] = useState(false);
  const [gameTimeLeft, setGameTimeLeft] = useState(30);
  const [fallingItems, setFallingItems] = useState<FallingItem[]>([]);
  const [scorePops, setScorePops] = useState<ScorePop[]>([]);

  // Load high score from localStorage on mount
  useEffect(() => {
    const savedHighScore = localStorage.getItem('housewives_foods_game_highscore');
    if (savedHighScore) {
      setHighScore(parseInt(savedHighScore, 10));
    }
  }, []);

  // Start the mini game
  const startMiniGame = () => {
    setGameScore(0);
    setGameTimeLeft(30);
    setFallingItems([]);
    setScorePops([]);
    setIsGamePlaying(true);
  };

  // Stop/End the mini game
  const endMiniGame = React.useCallback(() => {
    setIsGamePlaying(false);
    setFallingItems([]);
    setGameScore(prev => {
      if (prev > highScore) {
        setHighScore(prev);
        localStorage.setItem('housewives_foods_game_highscore', prev.toString());
      }
      return prev;
    });
  }, [highScore]);

  // Game tick handling falling elements
  useEffect(() => {
    if (!isGamePlaying) return;

    let animFrameId: number;
    let lastTime = performance.now();
    let spawnTimer = 0;

    const gameTick = (now: number) => {
      const delta = (now - lastTime) / 1000; // seconds
      lastTime = now;

      // Update falling positions
      setFallingItems(prev => {
        return prev
          .map(item => ({
            ...item,
            y: item.y + item.speed * delta * 60, // normalizes standard 60fps speed
            rotation: item.rotation + item.rotationSpeed * delta * 60
          }))
          // Keep items that haven't reached the bottom of the 450px container
          .filter(item => item.y < 460);
      });

      // Spawn item check every ~1.2s or random intervals
      spawnTimer += delta;
      if (spawnTimer >= 0.8) {
        spawnTimer = 0;
        const itemTypes: ('Nice Appalam' | 'Onion Vadagam' | 'Wheel Appalam')[] = [
          'Nice Appalam',
          'Onion Vadagam',
          'Wheel Appalam'
        ];
        const chosenType = itemTypes[Math.floor(Math.random() * itemTypes.length)];

        const newItem: FallingItem = {
          id: Date.now() + Math.random(),
          x: Math.random() * 85 + 5, // Keep within margins (5% to 90%)
          y: -40,
          speed: Math.random() * 2 + 1.8, // Fall speed pixels per tick frame
          size: Math.random() * 20 + 40, // 40px to 60px size
          rotation: Math.random() * 360,
          rotationSpeed: (Math.random() - 0.5) * 4,
          type: chosenType
        };

        setFallingItems(prev => [...prev, newItem]);
      }

      animFrameId = requestAnimationFrame(gameTick);
    };

    animFrameId = requestAnimationFrame(gameTick);

    return () => {
      cancelAnimationFrame(animFrameId);
    };
  }, [isGamePlaying]);

  // Handle game timer countdown
  useEffect(() => {
    if (!isGamePlaying) return;

    const timer = setInterval(() => {
      setGameTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          endMiniGame();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isGamePlaying, highScore, endMiniGame]);

  // Click/tap handler on active falling items
  const catchItem = (id: number, e: React.MouseEvent | React.TouchEvent, itemX: number, itemY: number, itemType: string) => {
    e.preventDefault();
    e.stopPropagation();

    // Prevent catching if game already finished or inactive
    if (!isGamePlaying) return;

    // Calculate score points depending on product type
    let points = 10;
    let visualText = '+10';
    if (itemType === 'Onion Vadagam') {
      points = 15;
      visualText = 'Onion Spice! +15';
    } else if (itemType === 'Wheel Appalam') {
      points = 20;
      visualText = 'Puffed Wheel! +20';
    }

    setGameScore(prev => prev + points);

    // Add immediate score popping feedback
    const popId = Date.now() + Math.random();
    setScorePops(prev => [...prev, { id: popId, x: itemX, y: itemY, text: visualText }]);

    // Remove score pop after 800ms
    setTimeout(() => {
      setScorePops(prev => prev.filter(pop => pop.id !== popId));
    }, 800);

    // Remove caught item
    setFallingItems(prev => prev.filter(item => item.id !== id));
  };

  // Form submission state
  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    city: '',
    product: '',
    honeypot: '' // Spam prevention field
  });
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // Scroll Progress for SVG drawing paths
  const { scrollYProgress } = useScroll();
  const springScroll = useSpring(scrollYProgress, { stiffness: 100, damping: 30 });
  const pathLength = useTransform(springScroll, [0.15, 0.8], [0, 1]);

  // Cooldown countdown for submission spam protection
  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  // Handle smooth scroll to section
  const handleScrollTo = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    const targetElement = document.getElementById(targetId);
    if (targetElement) {
      targetElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // When clicking Product CTA, select in form and scroll to order form
  const selectAndOrderProduct = (productName: string) => {
    setFormData(prev => ({ ...prev, product: productName }));
    const orderForm = document.getElementById('order');
    if (orderForm) {
      orderForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Input Sanitization helper to neutralize potential XSS script injections
  const sanitizeInput = (input: string): string => {
    return input
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;');
  };

  // Load localStorage rate-limiting cooldown on mount
  useEffect(() => {
    const lastSubmitTime = localStorage.getItem('last_order_submitted_timestamp');
    if (lastSubmitTime) {
      const elapsedSeconds = Math.floor((Date.now() - parseInt(lastSubmitTime, 10)) / 1000);
      if (elapsedSeconds < 30) {
        setCooldown(30 - elapsedSeconds);
      }
    }
  }, []);

  // Form input change handler
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    // Input length limitations & validation on change (Buffer overflow & database flooding protection)
    if (name === 'name' && value.length > 50) return;
    if (name === 'mobile' && value.length > 15) return;
    if (name === 'city' && value.length > 50) return;

    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Clear error for that field
    if (formErrors[name]) {
      setFormErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // Form submission validation & handling
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 1. Cooldown restriction check (Persisted and Session-wide rate limiting)
    const lastSubmitTime = localStorage.getItem('last_order_submitted_timestamp');
    if (lastSubmitTime) {
      const elapsedSeconds = Math.floor((Date.now() - parseInt(lastSubmitTime, 10)) / 1000);
      if (elapsedSeconds < 30) {
        const remaining = 30 - elapsedSeconds;
        setCooldown(remaining);
        setFormErrors({ form: `Security Block: Rate limit active. Please wait ${remaining} seconds.` });
        return;
      }
    }

    if (cooldown > 0) {
      setFormErrors({ form: `Security Block: Rate limit active. Please wait ${cooldown} seconds.` });
      return;
    }

    // 2. Honeypot check (Bots fill visible/hidden inputs automatically)
    if (formData.honeypot !== '') {
      // Quietly ignore or fake success to bot
      setSubmitSuccess(true);
      return;
    }

    // 3. Form validations and strict input verification
    const errors: { [key: string]: string } = {};
    const sanitizedName = sanitizeInput(formData.name.trim());
    const sanitizedMobile = sanitizeInput(formData.mobile.trim());
    const sanitizedCity = sanitizeInput(formData.city.trim());

    if (!sanitizedName) {
      errors.name = 'Your name is required';
    } else if (sanitizedName.length < 2) {
      errors.name = 'Name must be at least 2 characters';
    }

    const cleanedMobile = sanitizedMobile.replace(/\D/g, '');
    if (!sanitizedMobile) {
      errors.mobile = 'Mobile number is required';
    } else if (cleanedMobile.length < 8 || cleanedMobile.length > 15) {
      errors.mobile = 'Enter a valid mobile number (8-15 digits)';
    }

    if (!sanitizedCity) {
      errors.city = 'City name is required';
    } else if (sanitizedCity.length < 2) {
      errors.city = 'City name must be at least 2 characters';
    }

    // Valid product list white-listing
    const allowedProducts = ['Nice Appalam', 'Onion Vadagam', 'Wheel Appalam', 'Others (Contact)'];
    if (!formData.product || !allowedProducts.includes(formData.product)) {
      errors.product = 'Invalid product selected';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    // Prepare endpoint submit
    setIsSubmitting(true);
    setFormErrors({});

    try {
      // Write to localStorage immediately to secure rate limit even before server responds
      localStorage.setItem('last_order_submitted_timestamp', Date.now().toString());

      // Securely POST JSON string payload to script.google.com Apps Script Web App
      const payload = {
        name: sanitizedName,
        mobile: sanitizedMobile,
        city: sanitizedCity,
        product: formData.product
      };

      const endpoint = 'https://script.google.com/macros/s/AKfycbxR3QSFV3gxpea5Llzkjx-CZpaKruYg2TgfsUaXY39jKSqJxDY-pdlTtXEdnGrXhfic/exec';

      // We use Content-Type text/plain so the browser issues a simple request, bypassing
      // the CORS OPTIONS preflight request that Google Apps Script Web Apps often reject.
      // The Google Apps Script is programmed to read the raw body e.postData.contents and parse it.
      await fetch(endpoint, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'text/plain',
        },
        body: JSON.stringify(payload),
      });

      // Show requested success message only
      setSubmitSuccess(true);

      // Cooldown cooldown to prevent rapid multi-clicks
      setCooldown(30);

      // Clear the form
      setFormData({
        name: '',
        mobile: '',
        city: '',
        product: '',
        honeypot: ''
      });

    } catch (err) {
      console.error('Order submission error:', err);
      // Fallback response showing graceful feedback without revealing internal mechanics
      setFormErrors({ form: 'An unexpected connection issue occurred. Please try again or reach us on WhatsApp.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen selection:bg-primary selection:text-white overflow-hidden pb-12">
      {/* Subtle editorial paper grain texture overlay */}
      <div className="grain-overlay" />

      {/* --- FLOATING PILL NAVIGATION --- */}
      <div className="fixed top-6 left-0 right-0 z-50 px-4 flex justify-center">
        <motion.nav
          initial={prefersReducedMotion ? {} : { y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 120, damping: 18 }}
          className="glass-nav rounded-full px-4 sm:px-6 py-2.5 flex items-center justify-between w-full max-w-4xl transition-all duration-300"
        >
          {/* Brand Logo */}
          <a
            href="#home"
            onClick={(e) => handleScrollTo(e, 'home')}
            className="flex items-center gap-2 group cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white font-bold text-sm shadow-md transition-transform duration-300 group-hover:rotate-12">
              🍳
            </div>
            <span className="font-serif font-black text-lg sm:text-xl tracking-tight text-charcoal">
              Housewives <span className="text-primary font-bold">Foods</span>
            </span>
          </a>

          {/* Desktop Nav Items */}
          <div className="hidden md:flex items-center gap-1">
            <TextRollLink href="#home" label="Home" onClick={(e) => handleScrollTo(e, 'home')} />
            <TextRollLink href="#products" label="Products" onClick={(e) => handleScrollTo(e, 'products')} />
            <TextRollLink href="#story" label="Story" onClick={(e) => handleScrollTo(e, 'story')} />
            <TextRollLink href="#game" label="Game" onClick={(e) => handleScrollTo(e, 'game')} />
            <TextRollLink href="#order" label="Order" onClick={(e) => handleScrollTo(e, 'order')} />
          </div>

          {/* CTA & Mobile trigger */}
          <div className="flex items-center gap-2">
            <a
              href="#order"
              onClick={(e) => handleScrollTo(e, 'order')}
              className="relative hidden sm:inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-charcoal text-cream font-semibold text-xs tracking-wider uppercase overflow-hidden group shadow-md transition-all duration-300 hover:bg-primary hover:shadow-lg active:scale-95"
            >
              <span className="relative z-10 flex items-center gap-1.5">
                Order Now <ShoppingBag className="w-3.5 h-3.5" />
              </span>
            </a>

            {/* Mobile menu button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-full text-charcoal hover:bg-cream-dark transition-colors duration-200"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </motion.nav>
      </div>

      {/* Mobile Menu Slidedown */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed top-24 left-4 right-4 z-40 bg-cream/95 backdrop-blur-xl border border-primary/10 rounded-3xl p-6 shadow-2xl flex flex-col gap-4 md:hidden"
          >
            <a
              href="#home"
              onClick={(e) => handleScrollTo(e, 'home')}
              className="text-lg font-bold text-charcoal border-b border-cream-dark pb-2"
            >
              Home
            </a>
            <a
              href="#products"
              onClick={(e) => handleScrollTo(e, 'products')}
              className="text-lg font-bold text-charcoal border-b border-cream-dark pb-2"
            >
              Our Products
            </a>
            <a
              href="#story"
              onClick={(e) => handleScrollTo(e, 'story')}
              className="text-lg font-bold text-charcoal border-b border-cream-dark pb-2"
            >
              Our Story
            </a>
            <a
              href="#game"
              onClick={(e) => handleScrollTo(e, 'game')}
              className="text-lg font-bold text-charcoal border-b border-cream-dark pb-2"
            >
              Mini Game
            </a>
            <a
              href="#order"
              onClick={(e) => handleScrollTo(e, 'order')}
              className="text-lg font-bold text-charcoal pb-2"
            >
              Order Form
            </a>
            <a
              href="#order"
              onClick={(e) => handleScrollTo(e, 'order')}
              className="w-full bg-primary text-white text-center py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2"
            >
              Order Now <ShoppingBag className="w-4 h-4" />
            </a>
          </motion.div>
        )}
      </AnimatePresence>


      {/* --- HERO SECTION --- */}
      <section
        id="home"
        className="relative pt-36 pb-20 md:py-48 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-12 lg:gap-20 min-h-screen"
      >
        {/* Floating/stray background elements */}
        <div className="absolute top-1/4 left-10 w-24 h-24 bg-gold/10 rounded-full blur-2xl pointer-events-none animate-pulse" />
        <div className="absolute bottom-1/3 right-10 w-32 h-32 bg-primary/10 rounded-full blur-2xl pointer-events-none animate-pulse" />

        {/* Left Side: Typography & Copy */}
        <div className="flex-1 text-center lg:text-left z-10">
          <motion.div
            initial={prefersReducedMotion ? {} : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary font-semibold text-xs tracking-wider uppercase mb-6"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
            Traditional Homemade Quality
          </motion.div>

          <motion.h1
            initial={prefersReducedMotion ? {} : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="text-5xl sm:text-6xl lg:text-7.5xl font-serif font-black leading-[1.08] text-charcoal tracking-tight mb-8"
          >
            Crispy. <br className="hidden sm:inline" />
            <span className="text-primary italic font-medium">Honest.</span> <br />
            Homemade.
          </motion.h1>

          <motion.p
            initial={prefersReducedMotion ? {} : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-lg sm:text-xl text-charcoal/80 font-light leading-relaxed max-w-xl mx-auto lg:mx-0 mb-10"
          >
            Savor the crunch of premium sun-dried Appalam and Vadagam crafted with age-old recipes, rich hand-ground spices, and pure local ingredients. No additives, just pure culinary nostalgia.
          </motion.p>

          {/* Interactive CTAs with spring bounciness */}
          <motion.div
            initial={prefersReducedMotion ? {} : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="flex flex-col sm:flex-row justify-center lg:justify-start items-center gap-4"
          >
            <a
              href="#products"
              onClick={(e) => handleScrollTo(e, 'products')}
              className="w-full sm:w-auto text-center px-8 py-4 rounded-full bg-primary text-white font-bold tracking-wide transition-all duration-300 hover:bg-primary-dark shadow-lg hover:shadow-primary/20 active:scale-95 flex items-center justify-center gap-2"
            >
              Explore Our Products <ArrowRight className="w-5 h-5" />
            </a>

            <a
              href="#order"
              onClick={(e) => handleScrollTo(e, 'order')}
              className="w-full sm:w-auto text-center px-8 py-4 rounded-full bg-white text-charcoal border border-charcoal/15 font-bold tracking-wide transition-all duration-300 hover:bg-cream-dark active:scale-95 flex items-center justify-center gap-2"
            >
              Order Now
            </a>
          </motion.div>

          {/* Features checkmark footer */}
          <motion.div
            initial={prefersReducedMotion ? {} : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-12 pt-8 border-t border-charcoal/10"
          >
            <div className="flex items-center gap-2.5 justify-center lg:justify-start text-xs font-semibold text-charcoal/70">
              <div className="w-5 h-5 rounded-full bg-green/10 flex items-center justify-center text-green">
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
              100% Traditional
            </div>
            <div className="flex items-center gap-2.5 justify-center lg:justify-start text-xs font-semibold text-charcoal/70">
              <div className="w-5 h-5 rounded-full bg-green/10 flex items-center justify-center text-green">
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
              No Preservatives
            </div>
            <div className="flex items-center gap-2.5 justify-center lg:justify-start text-xs font-semibold text-charcoal/70 col-span-2 sm:col-span-1">
              <div className="w-5 h-5 rounded-full bg-green/10 flex items-center justify-center text-green">
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
              Sun-Dried Authenticity
            </div>
          </motion.div>
        </div>

        {/* Right Side: Interactive 3D Appalam with floating spices */}
        <div className="flex-1 relative flex items-center justify-center w-full min-h-[350px] lg:min-h-[450px]">
          {/* Subtle floating background shapes */}
          <motion.div
            animate={{ y: [0, -15, 0], rotate: [0, 10, 0] }}
            transition={{ repeat: Infinity, duration: 7, ease: 'easeInOut' }}
            className="absolute top-10 right-10 w-20 h-20 bg-gold/15 rounded-full blur-xl pointer-events-none"
          />
          <motion.div
            animate={{ y: [0, 20, 0], rotate: [0, -15, 0] }}
            transition={{ repeat: Infinity, duration: 9, ease: 'easeInOut' }}
            className="absolute bottom-10 left-5 w-24 h-24 bg-primary/10 rounded-full blur-xl pointer-events-none"
          />

          {/* Interactive Floating Spice Grains (SVGs) */}
          <motion.div
            animate={prefersReducedMotion ? {} : { y: [-5, 5, -5], rotate: [0, 12, 0] }}
            transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
            className="absolute top-16 left-12 p-3 bg-white/70 backdrop-blur-md rounded-2xl shadow-md border border-white/50 text-xs font-medium flex items-center gap-1.5 text-charcoal animate-float-medium z-10"
          >
            🌾 Hand-rolled
          </motion.div>

          <motion.div
            animate={prefersReducedMotion ? {} : { y: [8, -8, 8], rotate: [0, -10, 0] }}
            transition={{ repeat: Infinity, duration: 5, ease: 'easeInOut' }}
            className="absolute bottom-12 right-12 p-3 bg-white/70 backdrop-blur-md rounded-2xl shadow-md border border-white/50 text-xs font-medium flex items-center gap-1.5 text-charcoal animate-float-slow z-10"
          >
            ☀️ Sun-dried
          </motion.div>

          {/* Large Hero 3D interactive Appalam component */}
          <div className="relative z-20 scale-105 sm:scale-125 lg:scale-135 transition-transform duration-300">
            <NiceAppalamVisual size={280} interactive={true} />

            {/* Playful circular overlay indicating it is interactive */}
            <div className="absolute -bottom-4 left-1/2 transform -translate-x-1/2 bg-charcoal text-cream text-[10px] tracking-widest font-bold uppercase py-1 px-3 rounded-full shadow pointer-events-none border border-white/10 opacity-75">
              Hover to Tilt
            </div>
          </div>
        </div>
      </section>


      {/* --- KINETIC SCROLLING TEXT --- */}
      <div className="w-full bg-[#1C1A19] py-8 overflow-hidden relative border-y border-primary/20">
        <div className="flex whitespace-nowrap gap-12 select-none">
          <div className="flex animate-[marquee_20s_linear_infinite] shrink-0 gap-12 text-cream font-serif text-3xl sm:text-4xl lg:text-5xl font-black uppercase tracking-wider">
            <span>• Housewives Foods</span>
            <span className="text-primary italic font-light">Nice Appalam</span>
            <span>• Pure Authentic Ingredients</span>
            <span className="text-gold italic font-light">Onion Vadagam</span>
            <span>• Sun-Dried Crunch</span>
            <span className="text-primary italic font-light">Wheel Appalam</span>
            <span>• Handcrafted with Love</span>
          </div>
          <div className="flex animate-[marquee_20s_linear_infinite] shrink-0 gap-12 text-cream font-serif text-3xl sm:text-4xl lg:text-5xl font-black uppercase tracking-wider">
            <span>• Housewives Foods</span>
            <span className="text-primary italic font-light">Nice Appalam</span>
            <span>• Pure Authentic Ingredients</span>
            <span className="text-gold italic font-light">Onion Vadagam</span>
            <span>• Sun-Dried Crunch</span>
            <span className="text-primary italic font-light">Wheel Appalam</span>
            <span>• Handcrafted with Love</span>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes marquee {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-100%); }
        }
      `}</style>


      {/* --- PRODUCT SHOWCASE --- */}
      <section id="products" className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-20">
        <div className="text-center max-w-3xl mx-auto mb-20">
          <span className="text-primary font-bold text-xs tracking-widest uppercase bg-primary/10 px-4 py-1.5 rounded-full">
            Taste Tradition
          </span>
          <h2 className="text-4xl sm:text-5xl font-serif font-black text-charcoal mt-4 mb-6 leading-tight">
            Our Handcrafted Delicacies
          </h2>
          <p className="text-lg text-charcoal/70 leading-relaxed font-light">
            We offer our absolute best, crafted with local organic ingredients and sun-dried in pristine conditions to guarantee the perfect flavor and crispiness.
          </p>
        </div>

        {/* Product Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
          {/* Product 1: Nice Appalam */}
          <motion.div
            whileHover={prefersReducedMotion ? {} : { y: -10 }}
            className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl hover:shadow-2xl transition-all duration-300 border border-charcoal/5 flex flex-col justify-between group relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 right-0 h-2 bg-primary" />
            <div>
              {/* Product Visual */}
              <div className="h-64 flex items-center justify-center bg-cream/30 rounded-2xl p-4 mb-6 relative overflow-hidden group-hover:bg-cream/60 transition-colors duration-300">
                <NiceAppalamVisual size={190} interactive={false} />
              </div>
              <h3 className="text-2xl font-serif font-black text-charcoal mb-3 group-hover:text-primary transition-colors duration-200">
                Nice Appalam
              </h3>
              <p className="text-sm text-charcoal/70 leading-relaxed font-light mb-6">
                The ultimate classic. Paper-thin, crispy round wafers sun-dried to perfection. Brings a traditional, rich snap to any meal. Best enjoyed roasted or lightly fried.
              </p>
            </div>
            <button
              onClick={() => selectAndOrderProduct('Nice Appalam')}
              className="w-full py-3 px-5 rounded-2xl bg-charcoal text-cream text-xs tracking-wider uppercase font-bold transition-all duration-300 hover:bg-primary hover:text-white flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
            >
              Order Nice Appalam <ChevronRight className="w-4 h-4" />
            </button>
          </motion.div>

          {/* Product 2: Onion Vadagam */}
          <motion.div
            whileHover={prefersReducedMotion ? {} : { y: -10 }}
            className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl hover:shadow-2xl transition-all duration-300 border border-charcoal/5 flex flex-col justify-between group relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 right-0 h-2 bg-gold" />
            <div>
              {/* Product Visual */}
              <div className="h-64 flex items-center justify-center bg-cream/30 rounded-2xl p-4 mb-6 relative overflow-hidden group-hover:bg-cream/60 transition-colors duration-300">
                <OnionVadagamVisual size={190} interactive={false} />
              </div>
              <h3 className="text-2xl font-serif font-black text-charcoal mb-3 group-hover:text-gold transition-colors duration-200">
                Onion Vadagam
              </h3>
              <p className="text-sm text-charcoal/70 leading-relaxed font-light mb-6">
                A highly-fragrant traditional blend of caramelized shallots, hand-ground mustard, cumin, and fresh curry leaves. Elevates sambar, rasam, or rice with unmatched South Indian aroma.
              </p>
            </div>
            <button
              onClick={() => selectAndOrderProduct('Onion Vadagam')}
              className="w-full py-3 px-5 rounded-2xl bg-charcoal text-cream text-xs tracking-wider uppercase font-bold transition-all duration-300 hover:bg-gold hover:text-charcoal flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
            >
              Order Onion Vadagam <ChevronRight className="w-4 h-4" />
            </button>
          </motion.div>

          {/* Product 3: Wheel Appalam */}
          <motion.div
            whileHover={prefersReducedMotion ? {} : { y: -10 }}
            className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl hover:shadow-2xl transition-all duration-300 border border-charcoal/5 flex flex-col justify-between group relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 right-0 h-2 bg-green" />
            <div>
              {/* Product Visual */}
              <div className="h-64 flex items-center justify-center bg-cream/30 rounded-2xl p-4 mb-6 relative overflow-hidden group-hover:bg-cream/60 transition-colors duration-300">
                <WheelAppalamVisual size={190} interactive={false} />
              </div>
              <h3 className="text-2xl font-serif font-black text-charcoal mb-3 group-hover:text-green transition-colors duration-200">
                Wheel Appalam
              </h3>
              <p className="text-sm text-charcoal/70 leading-relaxed font-light mb-6">
                Loved by children and adults alike! The fun, spoked wheel-shaped Appalam puffs up beautifully when fried, offering a very crunchy, delicious snack perfect for tea-time.
              </p>
            </div>
            <button
              onClick={() => selectAndOrderProduct('Wheel Appalam')}
              className="w-full py-3 px-5 rounded-2xl bg-charcoal text-cream text-xs tracking-wider uppercase font-bold transition-all duration-300 hover:bg-green hover:text-white flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
            >
              Order Wheel Appalam <ChevronRight className="w-4 h-4" />
            </button>
          </motion.div>
        </div>

        {/* Custom request alert banner */}
        <div className="mt-12 p-6 rounded-2xl bg-primary/5 border border-primary/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-center sm:text-left">
            <span className="text-3xl">🏺</span>
            <div>
              <h4 className="font-serif font-bold text-lg text-charcoal">Looking for other custom products?</h4>
              <p className="text-sm text-charcoal/70">Reach out to us on WhatsApp or request in our custom form options!</p>
            </div>
          </div>
          <a
            href="https://wa.me/919710197354?text=Hey!%20I%20like%20to%20try%20the%20Appalam%20that%20you%20are%20selling"
            target="_blank"
            rel="noopener noreferrer"
            className="py-2.5 px-6 rounded-full bg-white border border-primary/20 text-primary font-bold text-xs tracking-wider uppercase hover:bg-primary hover:text-white transition-all duration-300 shadow flex items-center gap-1.5"
          >
            <MessageSquare className="w-4 h-4" /> Chat With Us
          </a>
        </div>
      </section>


      {/* --- BRAND STORY --- */}
      <section id="story" className="py-24 bg-[#FAF7F2] relative overflow-hidden">
        {/* Dynamic scroll-driven path line connecting Story to Order */}
        <div className="absolute top-0 bottom-0 left-1/2 transform -translate-x-1/2 w-[2px] bg-charcoal/5 hidden md:block z-0">
          <svg className="absolute inset-0 w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
            <motion.path
              style={{ pathLength }}
              d="M 1 0 V 1500"
              stroke="#E05A36"
              strokeWidth="2"
              className="scroll-path-svg"
            />
          </svg>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            {/* Left Side: Elegant typography + Image Grid */}
            <div className="space-y-8">
              <span className="text-green font-bold text-xs tracking-widest uppercase bg-green/10 px-4 py-1.5 rounded-full">
                Authentic Heritage
              </span>
              <h2 className="text-4xl sm:text-5xl font-serif font-black text-charcoal leading-tight">
                From Our Kitchen <br />
                <span className="text-primary italic font-medium">To Yours</span>
              </h2>

              <p className="text-lg text-charcoal/80 font-light leading-relaxed">
                At Housewives Foods, we believe true flavor cannot be manufactured on a generic corporate assembly line. It is born in local sunlit terraces, stirred in massive traditional brass vessels, and hand-rolled with generational wisdom.
              </p>

              <div className="space-y-4 text-sm text-charcoal/70">
                <p>
                  Our journey began when a collective of passionate housewives resolved to share their secret family recipes of crisp, light, perfectly fried Appalams and aromatic Onion Vadagams. We source standard quality urad dal, fragrant shallots, organic spices, and wood-pressed oils.
                </p>
                <p>
                  Every piece we dry under the sun is a testament to honest craftsmanship, clean traditional methods, and authentic South Indian heritage. When you bite into our Appalam, you taste the sun, the soil, and the maternal warmth of our traditional kitchens.
                </p>
              </div>

              {/* Decorative signature-like branding */}
              <div className="pt-4">
                <span className="font-serif italic font-bold text-xl text-primary block">Housewives Foods Family</span>
                <span className="text-xs text-charcoal/50 uppercase tracking-widest mt-1 block">Est. Traditional Quality</span>
              </div>
            </div>

            {/* Right Side: Visual Showcase of the traditional process */}
            <div className="relative">
              {/* Stacked polaroid-like cards */}
              <div className="space-y-6 sm:space-y-8">
                {/* Process Card 1 */}
                <motion.div
                  initial={prefersReducedMotion ? {} : { opacity: 0, x: 50 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: '-100px' }}
                  className="bg-white p-5 rounded-2xl shadow-lg border border-charcoal/5 transform hover:rotate-1 transition-transform duration-300"
                >
                  <div className="h-48 rounded-xl bg-cream flex items-center justify-center font-serif italic text-charcoal/40 text-sm p-6 border-2 border-dashed border-charcoal/10 text-center">
                    "Each Vadagam is patiently sun-dried over several days to seal the pure, robust flavor of premium onions and native spices."
                  </div>
                  <div className="flex justify-between items-center mt-4">
                    <span className="font-serif font-bold text-charcoal text-base">☀️ Patient Sun-Drying</span>
                    <span className="text-[10px] bg-gold/15 text-gold font-bold px-2 py-0.5 rounded-full uppercase">Step 01</span>
                  </div>
                </motion.div>

                {/* Process Card 2 */}
                <motion.div
                  initial={prefersReducedMotion ? {} : { opacity: 0, x: -50 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: '-100px' }}
                  className="bg-white p-5 rounded-2xl shadow-lg border border-charcoal/5 transform hover:-rotate-1 transition-transform duration-300 md:ml-12"
                >
                  <div className="h-48 rounded-xl bg-cream flex items-center justify-center font-serif italic text-charcoal/40 text-sm p-6 border-2 border-dashed border-charcoal/10 text-center">
                    "Our Appalam dough is hand-ground, oil-infused, and painstakingly rolled into extremely thin circles to ensure perfect crispy frying."
                  </div>
                  <div className="flex justify-between items-center mt-4">
                    <span className="font-serif font-bold text-charcoal text-base">🌾 Generational Hand-Rolling</span>
                    <span className="text-[10px] bg-primary/15 text-primary font-bold px-2 py-0.5 rounded-full uppercase">Step 02</span>
                  </div>
                </motion.div>
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* --- INTERACTIVE MINI GAME --- */}
      <section id="game" className="py-24 bg-[#FFFDFC] border-y border-charcoal/5 scroll-mt-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-primary font-bold text-xs tracking-widest uppercase bg-primary/10 px-4 py-1.5 rounded-full">
              Optional Mini Game
            </span>
            <h2 className="text-3xl sm:text-4xl font-serif font-black text-charcoal mt-4 mb-4">
              Catch the Appalam!
            </h2>
            <p className="text-sm text-charcoal/70 font-light">
              Tap or click the falling delicacies under 30 seconds to score points! Complete the fun challenge before placing your delicious order.
            </p>
          </div>

          <div className="bg-cream rounded-3xl border border-charcoal/10 shadow-xl overflow-hidden relative p-4 sm:p-6 flex flex-col items-center">
            {/* Game Dashboard Header */}
            <div className="w-full flex flex-col sm:flex-row justify-between items-center gap-4 border-b border-charcoal/10 pb-4 mb-4">
              <div className="flex gap-6">
                <div className="text-center sm:text-left">
                  <span className="text-xs uppercase tracking-wider text-charcoal/50 block font-bold">Score</span>
                  <span className="text-2xl font-serif font-black text-primary">{gameScore}</span>
                </div>
                <div className="text-center sm:text-left">
                  <span className="text-xs uppercase tracking-wider text-charcoal/50 block font-bold">High Score</span>
                  <span className="text-2xl font-serif font-black text-charcoal">{highScore}</span>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="bg-charcoal text-cream font-mono font-bold px-4 py-2 rounded-xl text-sm flex items-center gap-2">
                  <span>⏱️ Time Left:</span>
                  <span className="text-primary font-black text-base">{gameTimeLeft}s</span>
                </div>

                {!isGamePlaying ? (
                  <button
                    onClick={startMiniGame}
                    className="px-6 py-2 rounded-xl bg-primary text-white font-bold text-sm hover:bg-primary-dark transition-all duration-200 active:scale-95 shadow cursor-pointer"
                  >
                    Start Challenge 🎮
                  </button>
                ) : (
                  <button
                    onClick={endMiniGame}
                    className="px-6 py-2 rounded-xl bg-charcoal text-cream font-bold text-sm hover:bg-red-600 transition-all duration-200 active:scale-95 cursor-pointer"
                  >
                    Stop Game 🛑
                  </button>
                )}
              </div>
            </div>

            {/* Main Interactive Falling Game Canvas Area */}
            <div className="w-full h-[450px] bg-white rounded-2xl relative overflow-hidden border border-charcoal/5 shadow-inner select-none flex items-center justify-center">
              {!isGamePlaying && (
                <div className="text-center max-w-sm px-6 space-y-4 z-10 bg-white/90 backdrop-blur-md p-6 rounded-2xl border border-charcoal/10 shadow-lg">
                  <div className="text-5xl">🍳</div>
                  <h3 className="font-serif font-black text-xl text-charcoal">Are your reflexes ready?</h3>
                  <p className="text-xs text-charcoal/60 leading-relaxed">
                    Tap the falling sun-dried treats to grab high scores! Nice Appalam (+10 pts), Onion Vadagam (+15 pts), and Wheel Appalam (+20 pts).
                  </p>
                  <button
                    onClick={startMiniGame}
                    className="w-full py-3 rounded-xl bg-primary text-white font-bold text-sm tracking-wider uppercase hover:bg-primary-dark active:scale-95 transition-all cursor-pointer"
                  >
                    Play Game Now
                  </button>
                </div>
              )}

              {/* Falling Game items */}
              {isGamePlaying && fallingItems.map(item => {
                return (
                  <div
                    key={item.id}
                    className="absolute cursor-pointer select-none active:scale-90 transition-transform touch-none"
                    style={{
                      left: `${item.x}%`,
                      top: `${item.y}px`,
                      width: `${item.size}px`,
                      height: `${item.size}px`,
                      transform: `rotate(${item.rotation}deg)`,
                      zIndex: 20
                    }}
                    onMouseDown={(e) => catchItem(item.id, e, item.x, item.y, item.type)}
                    onTouchStart={(e) => catchItem(item.id, e, item.x, item.y, item.type)}
                  >
                    {item.type === 'Nice Appalam' && (
                      <div className="w-full h-full relative">
                        <NiceAppalamVisual size={item.size} interactive={false} />
                      </div>
                    )}
                    {item.type === 'Onion Vadagam' && (
                      <div className="w-full h-full relative">
                        <OnionVadagamVisual size={item.size} interactive={false} />
                      </div>
                    )}
                    {item.type === 'Wheel Appalam' && (
                      <div className="w-full h-full relative">
                        <WheelAppalamVisual size={item.size} interactive={false} />
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Score Pop indicators */}
              {scorePops.map(pop => (
                <div
                  key={pop.id}
                  className="absolute text-xs sm:text-sm font-black text-primary font-serif select-none pointer-events-none animate-bounce"
                  style={{
                    left: `${pop.x}%`,
                    top: `${pop.y}px`,
                    transform: 'translate(-50%, -50%)',
                    zIndex: 30,
                    textShadow: '0 2px 4px rgba(224, 90, 54, 0.25)'
                  }}
                >
                  {pop.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* --- ORDER SECTION (PREMIUM ORDER FORM WITH ADVANCED SECURITY HARDENING) --- */}
      <section id="order" className="py-24 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto scroll-mt-20">
        <motion.div
          initial={prefersReducedMotion ? {} : { opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="bg-white rounded-[32px] p-8 sm:p-12 shadow-2xl border border-charcoal/5 relative overflow-hidden"
        >
          {/* Subtle decoration elements */}
          <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-primary via-gold to-green" />

          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="inline-flex items-center gap-1 text-primary font-bold text-xs tracking-widest uppercase bg-primary/10 px-4 py-1.5 rounded-full mb-3">
              <ShieldCheck className="w-3.5 h-3.5" /> Secure Ordering System
            </span>
            <h2 className="text-3xl sm:text-4xl font-serif font-black text-charcoal">
              Bring Tradition Home
            </h2>
            <p className="text-sm text-charcoal/60 mt-2 font-light">
              Submit your ordering request. Our traditional team will review details and instantly reach out to finalize packaging & secure dispatch!
            </p>
          </div>

          <AnimatePresence mode="wait">
            {!submitSuccess ? (
              <motion.form
                onSubmit={handleFormSubmit}
                className="space-y-6"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {/* Frontend General error prompt */}
                {formErrors.form && (
                  <div className="p-4 rounded-xl bg-primary/10 border border-primary/20 text-primary-dark text-xs flex items-center gap-3 font-semibold">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <span>{formErrors.form}</span>
                  </div>
                )}

                {/* Honeypot Spam Prevention field - completely invisible to real users but filled by malicious bots */}
                <div className="hidden aria-hidden" aria-hidden="true">
                  <label htmlFor="honeypot">Leave this empty:</label>
                  <input
                    type="text"
                    id="honeypot"
                    name="honeypot"
                    value={formData.honeypot}
                    onChange={handleInputChange}
                    tabIndex={-1}
                    autoComplete="off"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Field: Name */}
                  <div className="space-y-2">
                    <label htmlFor="name" className="text-xs font-bold uppercase tracking-wider text-charcoal/80 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-primary" /> Full Name
                    </label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      required
                      placeholder="e.g. Aris Ibrahim"
                      value={formData.name}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-3.5 rounded-xl border bg-cream/20 text-sm transition-all duration-200 outline-none focus:bg-white ${
                        formErrors.name
                          ? 'border-primary ring-2 ring-primary/10'
                          : 'border-charcoal/10 focus:border-primary focus:ring-2 focus:ring-primary/10'
                      }`}
                    />
                    {formErrors.name && (
                      <p className="text-primary text-xs font-semibold flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> {formErrors.name}
                      </p>
                    )}
                  </div>

                  {/* Field: Mobile Number */}
                  <div className="space-y-2">
                    <label htmlFor="mobile" className="text-xs font-bold uppercase tracking-wider text-charcoal/80 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-primary" /> Mobile Number
                    </label>
                    <input
                      type="tel"
                      id="mobile"
                      name="mobile"
                      required
                      placeholder="e.g. +91 9710197354"
                      value={formData.mobile}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-3.5 rounded-xl border bg-cream/20 text-sm transition-all duration-200 outline-none focus:bg-white ${
                        formErrors.mobile
                          ? 'border-primary ring-2 ring-primary/10'
                          : 'border-charcoal/10 focus:border-primary focus:ring-2 focus:ring-primary/10'
                      }`}
                    />
                    {formErrors.mobile && (
                      <p className="text-primary text-xs font-semibold flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> {formErrors.mobile}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Field: City */}
                  <div className="space-y-2">
                    <label htmlFor="city" className="text-xs font-bold uppercase tracking-wider text-charcoal/80 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-primary" /> City
                    </label>
                    <input
                      type="text"
                      id="city"
                      name="city"
                      required
                      placeholder="e.g. Chennai, Bangalore"
                      value={formData.city}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-3.5 rounded-xl border bg-cream/20 text-sm transition-all duration-200 outline-none focus:bg-white ${
                        formErrors.city
                          ? 'border-primary ring-2 ring-primary/10'
                          : 'border-charcoal/10 focus:border-primary focus:ring-2 focus:ring-primary/10'
                      }`}
                    />
                    {formErrors.city && (
                      <p className="text-primary text-xs font-semibold flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> {formErrors.city}
                      </p>
                    )}
                  </div>

                  {/* Field: Product Select dropdown */}
                  <div className="space-y-2">
                    <label htmlFor="product" className="text-xs font-bold uppercase tracking-wider text-charcoal/80 flex items-center gap-1.5">
                      <ShoppingBag className="w-3.5 h-3.5 text-primary" /> Product Selection
                    </label>
                    <select
                      id="product"
                      name="product"
                      required
                      value={formData.product}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-3.5 rounded-xl border bg-cream/20 text-sm transition-all duration-200 outline-none focus:bg-white appearance-none ${
                        formErrors.product
                          ? 'border-primary ring-2 ring-primary/10'
                          : 'border-charcoal/10 focus:border-primary focus:ring-2 focus:ring-primary/10'
                      }`}
                    >
                      <option value="" disabled>-- Select your Delicacy --</option>
                      <option value="Nice Appalam">Nice Appalam (Traditional crisp)</option>
                      <option value="Onion Vadagam">Onion Vadagam (Fragrant spices)</option>
                      <option value="Wheel Appalam">Wheel Appalam (Fun family snack)</option>
                      <option value="Others (Contact)">Others (Contact WhatsApp for custom order)</option>
                    </select>
                    {formErrors.product && (
                      <p className="text-primary text-xs font-semibold flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> {formErrors.product}
                      </p>
                    )}
                  </div>
                </div>

                {/* Submitting Button */}
                <button
                  type="submit"
                  disabled={isSubmitting || cooldown > 0}
                  className="w-full mt-4 py-4 px-6 rounded-2xl bg-primary text-white font-bold tracking-wider text-sm uppercase transition-all duration-300 hover:bg-primary-dark shadow-lg shadow-primary/15 hover:shadow-primary/25 active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Submitting Order request...
                    </span>
                  ) : cooldown > 0 ? (
                    `Cooldown Active (${cooldown}s)`
                  ) : (
                    <span className="flex items-center gap-2">
                      Submit Order <ChevronRight className="w-4 h-4" />
                    </span>
                  )}
                </button>
              </motion.form>
            ) : (
              // EXTREMELY SIMPLE requested success state:
              // Display ONLY: "Done! Your order has been submitted."
              <motion.div
                className="py-12 text-center space-y-6"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
              >
                <div className="w-16 h-16 rounded-full bg-green/10 text-green flex items-center justify-center mx-auto shadow-md">
                  <Check className="w-8 h-8 stroke-[3]" />
                </div>
                <h3 className="text-2xl sm:text-3xl font-serif font-black text-charcoal">
                  Done! Your order has been submitted.
                </h3>
                <p className="text-sm text-charcoal/60 max-w-md mx-auto">
                  Thank you for supporting Housewives Foods. Our team is processing your request and will contact you shortly to confirm.
                </p>
                <button
                  onClick={() => setSubmitSuccess(false)}
                  className="px-6 py-2.5 rounded-full bg-charcoal text-cream font-bold text-xs uppercase tracking-wider transition-colors duration-200 hover:bg-primary hover:text-white"
                >
                  Place another order
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </section>


      {/* --- WHATSAPP FLOATING BUTTON FOR MOBILE --- */}
      <div className="fixed bottom-6 right-6 z-50">
        <motion.a
          href="https://wa.me/919710197354?text=Hey!%20I%20like%20to%20try%20the%20Appalam%20that%20you%20are%20selling"
          target="_blank"
          rel="noopener noreferrer"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="w-14 h-14 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-2xl hover:bg-[#20ba5a] transition-colors duration-300 relative group"
          title="Chat with Housewives Foods"
        >
          {/* Subtle ringing outer glow */}
          <span className="absolute inset-0 rounded-full bg-[#25D366] opacity-35 animate-ping" />
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className="w-7 h-7 relative z-10"
          >
            <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.455L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.37 9.864-9.799.002-2.63-1.023-5.101-2.885-6.97C16.387 1.967 13.91 1.94 12.012 1.94c-5.437 0-9.864 4.37-9.868 9.8.001 2.01.524 3.97 1.517 5.722l-.993 3.626 3.73-.978-.321-.186zM17.487 14.4c-.299-.149-1.768-.872-2.042-.971-.274-.1-.474-.149-.673.149-.2.299-.772.971-.947 1.17-.175.2-.349.224-.648.075-.299-.149-1.262-.465-2.403-1.484-.887-.79-1.485-1.766-1.66-2.064-.175-.299-.019-.461.13-.61.135-.133.3-.349.449-.523.149-.174.2-.299.299-.497.1-.2.05-.374-.025-.523-.075-.149-.673-1.62-.922-2.218-.242-.584-.488-.504-.673-.513-.175-.008-.374-.01-.573-.01-.2 0-.523.075-.797.374-.274.299-1.047 1.022-1.047 2.491 0 1.469 1.071 2.889 1.221 3.088.15.2 2.107 3.217 5.104 4.511.713.308 1.27.492 1.705.631.715.227 1.365.195 1.88.118.573-.087 1.768-.722 2.017-1.419.249-.697.249-1.295.174-1.419-.075-.125-.274-.2-.573-.349z" />
          </svg>
          <span className="absolute right-16 scale-0 group-hover:scale-100 transition-transform duration-200 bg-[#1C1A19] text-cream text-[10px] uppercase font-bold tracking-widest px-3 py-1.5 rounded-lg whitespace-nowrap shadow border border-white/5 font-sans">
            WhatsApp Us
          </span>
        </motion.a>
      </div>


      {/* --- WEBSITE PROMOTION SECTION --- */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
        <motion.div
          initial={prefersReducedMotion ? {} : { opacity: 0, scale: 0.98 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="relative rounded-3xl p-8 sm:p-12 bg-gradient-to-br from-[#1C1A19] to-[#282524] text-cream border border-white/5 overflow-hidden shadow-2xl"
        >
          {/* Neon background light effect */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-gold/5 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
            <div className="md:col-span-2 space-y-4 text-center md:text-left">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-gold font-bold text-xs uppercase tracking-wider">
                <Zap className="w-3.5 h-3.5 fill-gold stroke-none" /> Creative Design & Web Engineering
              </span>
              <h3 className="text-2xl sm:text-3xl font-serif font-black">
                Want a gorgeous website for your business?
              </h3>
              <p className="text-sm text-cream/70 leading-relaxed font-light">
                I build high-end, high-performance custom websites with modern UI designs, smooth animations, secure ordering structures, and fluid WhatsApp integration to double your customer conversion.
              </p>
            </div>

            <div className="flex flex-col items-center md:items-end justify-center">
              <a
                href="mailto:ibrym005@gmail.com"
                className="inline-flex items-center gap-2 px-6 py-4 rounded-xl bg-white text-charcoal font-bold text-sm tracking-wide transition-all duration-300 hover:bg-primary hover:text-white active:scale-95 shadow-md"
              >
                Hire Creative Engineer <ExternalLink className="w-4 h-4" />
              </a>
              <span className="text-xs text-cream/50 mt-3 font-mono">
                ibrym005@gmail.com
              </span>
            </div>
          </div>
        </motion.div>
      </section>


      {/* --- FOOTER --- */}
      <footer className="pt-16 pb-8 px-4 sm:px-6 lg:px-8 border-t border-charcoal/5 bg-cream/50">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8 pb-12 border-b border-charcoal/10">

          <div className="text-center md:text-left space-y-3">
            <div className="flex items-center justify-center md:justify-start gap-2">
              <span className="text-2xl">🍳</span>
              <span className="font-serif font-black text-2xl tracking-tight text-charcoal">
                Housewives <span className="text-primary font-bold">Foods</span>
              </span>
            </div>
            <p className="text-xs text-charcoal/60 max-w-sm font-light">
              Crispy. Honest. Homemade. Sharing authentic South Indian culinary tradition with your family, one crunch at a time.
            </p>
          </div>

          <div className="flex flex-col items-center md:items-end gap-2 text-center md:text-right">
            <span className="text-xs font-bold uppercase tracking-widest text-charcoal/50">Direct Ordering Line</span>
            <a
              href="https://wa.me/919710197354?text=Hey!%20I%20like%20to%20try%20the%20Appalam%20that%20you%20are%20selling"
              target="_blank"
              rel="noopener noreferrer"
              className="text-lg sm:text-xl font-bold text-primary hover:text-primary-dark transition-colors duration-200 flex items-center gap-2"
            >
              💬 +91 9710197354
            </a>
            <span className="text-[10px] text-charcoal/40">Open 24/7 for delivery inquiries</span>
          </div>
        </div>

        {/* copyright and legal disclaimer */}
        <div className="max-w-7xl mx-auto pt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-charcoal/40 font-light">
          <span>&copy; {new Date().getFullYear()} Housewives Foods. All rights reserved.</span>
          <span className="flex items-center gap-1">
            Handcrafted with 🧡 for South Indian Gastronomy
          </span>
        </div>
      </footer>
    </div>
  );
}
