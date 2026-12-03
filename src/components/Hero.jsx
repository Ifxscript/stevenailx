import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Award, ArrowDownRight, Pause, Play } from 'lucide-react';
import { useLandingPage } from '../context/LandingPageContext';
import { useBooking } from '../context/BookingContext';
import './Hero.css';

function getAbujaTime() {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Lagos',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    return new Date().toTimeString().slice(0, 8);
  }
}

function Hero() {
  const { hero, about } = useLandingPage();
  const { openBookingDrawer } = useBooking();
  const slides = useMemo(() => hero.slides || [], [hero.slides]);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [abujaTime, setAbujaTime] = useState(getAbujaTime);
  const [isVideoPaused, setIsVideoPaused] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (isVideoPaused) {
      video.pause();
    } else {
      video.play().catch(() => {});
    }
  }, [isVideoPaused]);

  useEffect(() => {
    const id = window.setInterval(() => setAbujaTime(getAbujaTime()), 1000);
    return () => window.clearInterval(id);
  }, []);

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

  // Today's studio hours label for bottom strip
  const todayLabel = useMemo(() => {
    const dayName = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    const todayEntry = (about?.hours || []).find(h => h.name?.toLowerCase() === dayName);
    if (!todayEntry) return 'SAHAM PLAZA, ABUJA';
    if (!todayEntry.isOpen) return 'CLOSED TODAY';
    return `OPEN · ${todayEntry.hours.replace(/12:00 am/i, '12:00 pm')}`;
  }, [about?.hours]);

  return (
    <section className="hero-video-section" id="home">
      {/* Full-bleed looping studio video */}
      <video
        ref={videoRef}
        className="hero-bg-video"
        src="/studio-video.mp4"
        autoPlay={!isVideoPaused}
        muted
        loop
        playsInline
        preload="auto"
      />
      <div className="hero-bg-scrim" aria-hidden="true" />

      <div className="hero-video-inner">
        <div className="hero-video-content">
          {/* Frosted badge pill */}
          <motion.div
            className="hero-award-pill"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          >
            <Award size={14} />
            <span>Abuja&apos;s Premier Nail &amp; Beauty Studio</span>
          </motion.div>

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

          {/* Frosted glass CTA card */}
          <motion.div
            className="hero-glass-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.12, ease: 'easeOut' }}
          >
            <p className="hero-glass-subcopy">{subheading}</p>
            <button
              type="button"
              className="hero-glass-cta"
              onClick={() => openBookingDrawer()}
            >
              Book Appointment
            </button>
          </motion.div>

          <motion.a
            href="#services"
            className="hero-secondary-link"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.25 }}
          >
            <span>Explore Services &amp; Prices</span>
            <ArrowDownRight size={15} />
          </motion.a>
        </div>

        {/* Bottom hairline metadata strip */}
        <div className="hero-bottom-strip">
          <span className="hero-strip-item">
            ABUJA <span className="hero-strip-bracket">[ {abujaTime} ]</span>
          </span>
          <div className="hero-strip-right">
            <span className="hero-strip-item">{todayLabel}</span>
            <button
              type="button"
              className="hero-video-toggle"
              onClick={() => setIsVideoPaused(p => !p)}
              aria-label={isVideoPaused ? 'Play background video' : 'Pause background video'}
              aria-pressed={isVideoPaused}
            >
              {isVideoPaused ? <Play size={12} /> : <Pause size={12} />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;
