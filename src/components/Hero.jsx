import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLandingPage } from '../context/LandingPageContext';
import { useBooking } from '../context/BookingContext';
import './Hero.css';

function Hero() {
  const { hero } = useLandingPage();
  const { openBookingDrawer } = useBooking();
  const slides = useMemo(() => hero.slides || [], [hero.slides]);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Fix React's missing HTML `muted` attribute bug on iOS Safari
    video.defaultMuted = true;
    video.muted = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');

    const tryPlay = () => {
      const promise = video.play();
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {
          // If iOS Low Power Mode blocks autoplay, start on the user's first touch
          const resumeOnTouch = () => {
            video.muted = true;
            video.play().catch(() => {});
            window.removeEventListener('touchstart', resumeOnTouch);
            window.removeEventListener('pointerdown', resumeOnTouch);
          };
          window.addEventListener('touchstart', resumeOnTouch, { once: true, passive: true });
          window.addEventListener('pointerdown', resumeOnTouch, { once: true, passive: true });
        });
      }
    };

    tryPlay();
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

  return (
    <section className="hero-video-section" id="home">
      {/* Instant poster frame (prevents blank flash and hides iOS Low Power Mode play button) */}
      <img
        src="/studio-poster.jpg"
        alt=""
        aria-hidden="true"
        className="hero-bg-poster"
      />

      {/* Full-bleed looping studio video — only visible once actively playing */}
      <video
        ref={videoRef}
        className={`hero-bg-video ${videoPlaying ? 'is-playing' : ''}`}
        src="/studio-video.mp4"
        poster="/studio-poster.jpg"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        onPlaying={() => setVideoPlaying(true)}
        onPause={() => setVideoPlaying(false)}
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
