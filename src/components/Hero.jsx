import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLandingPage } from '../context/LandingPageContext';
import { useBooking } from '../context/BookingContext';
import './Hero.css';

function Hero() {
  const { hero } = useLandingPage();
  const { openBookingDrawer } = useBooking();
  const slides = useMemo(() => hero.slides || [], [hero.slides]);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  useEffect(() => {
    if (!hero.rotation?.enabled || slides.length <= 1) return undefined;

    const intervalId = window.setInterval(() => {
      setActiveSlideIndex((current) => (current + 1) % slides.length);
    }, hero.rotation.intervalMs || 4500);

    return () => window.clearInterval(intervalId);
  }, [slides, hero.rotation]);

  const activeSlide = slides[activeSlideIndex] || null;
  const heading = activeSlide?.heading || 'Luxury nail artistry crafted for you';
  const subheading = activeSlide?.subheading || 'In-studio at Saham Plaza, Abuja or luxury Home Service at your doorstep.';

  return (
    <section className="hero-video-section" id="home">
      {/* Full-bleed looping studio video */}
      <video
        className="hero-bg-video"
        src="/studio-video.mp4"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
      />
      <div className="hero-bg-scrim" aria-hidden="true" />

      <div className="hero-video-inner">
        <div className="hero-video-content">
          {/* Bold white editorial headline */}
          <AnimatePresence mode="wait">
            <motion.h1
              key={activeSlide?.id || 'default-heading'}
              className="hero-video-headline"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.65, ease: [0.215, 0.61, 0.355, 1] }}
            >
              {heading}
            </motion.h1>
          </AnimatePresence>

          {/* Direct subcopy over subtle dark fade */}
          <motion.p
            className="hero-direct-subcopy"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1, ease: 'easeOut' }}
          >
            {subheading}
          </motion.p>

          {/* Clean white pill CTA directly on hero */}
          <motion.button
            type="button"
            className="hero-glass-cta"
            onClick={() => openBookingDrawer()}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.18, ease: 'easeOut' }}
          >
            Book Appointment
          </motion.button>
        </div>
      </div>
    </section>
  );
}

export default Hero;
