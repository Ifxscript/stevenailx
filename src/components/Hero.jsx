import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLandingPage } from '../context/LandingPageContext';
import { useBooking } from '../context/BookingContext';
import './Hero.css';

const HERO_MEDIA = [
  { id: 'studio-video', type: 'video', src: '/studio-video.mp4', poster: '/studio-poster.jpg', duration: 7000 },
  { id: 'hero-1', type: 'image', src: '/hero/hero-1.jpg', duration: 4800 },
  { id: 'hero-2', type: 'image', src: '/hero/hero-2.jpg', duration: 4800 },
  { id: 'hero-3', type: 'image', src: '/hero/hero-3.jpg', duration: 4800 },
  { id: 'hero-4', type: 'image', src: '/hero/hero-4.jpg', duration: 4800 },
  { id: 'hero-5', type: 'image', src: '/hero/hero-5.jpg', duration: 4800 },
  { id: 'hero-6', type: 'image', src: '/hero/hero-6.jpg', duration: 4800 },
  { id: 'hero-7', type: 'image', src: '/hero/hero-7.jpg', duration: 4800 },
];

function Hero() {
  const { hero } = useLandingPage();
  const { openBookingDrawer } = useBooking();
  const slides = useMemo(() => hero.slides || [], [hero.slides]);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const videoRef = useRef(null);

  const isVideoActive = HERO_MEDIA[activeMediaIndex]?.type === 'video';

  // Ensure iOS Safari muted/playsinline video autoplay and play/pause sync with active slide
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.defaultMuted = true;
    video.muted = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');

    if (!isVideoActive) {
      video.pause();
      return;
    }

    const promise = video.play();
    if (promise && typeof promise.catch === 'function') {
      promise.catch(() => {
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
  }, [isVideoActive]);

  // Cycle full-bleed background media (video + 7 studio photos)
  useEffect(() => {
    const duration = HERO_MEDIA[activeMediaIndex]?.duration || 5000;
    const timer = window.setTimeout(() => {
      setActiveMediaIndex((current) => (current + 1) % HERO_MEDIA.length);
    }, duration);
    return () => window.clearTimeout(timer);
  }, [activeMediaIndex]);

  // Cycle hero copy slides if configured in Firestore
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
      {/* Slide 0: Video + instant poster fallback */}
      <div className={`hero-media-layer ${isVideoActive ? 'is-active' : ''}`} aria-hidden={!isVideoActive}>
        <img
          src="/studio-poster.jpg"
          alt=""
          aria-hidden="true"
          className="hero-bg-poster"
        />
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
      </div>

      {/* Slides 1..7: Full-bleed editorial photos */}
      {HERO_MEDIA.slice(1).map((item, idx) => {
        const mediaIdx = idx + 1;
        const active = activeMediaIndex === mediaIdx;
        return (
          <div
            key={item.id}
            className={`hero-media-layer hero-image-layer ${active ? 'is-active' : ''}`}
            aria-hidden={!active}
          >
            <img
              src={item.src}
              alt=""
              loading={idx < 2 ? 'eager' : 'lazy'}
              decoding="async"
              className="hero-bg-image"
            />
          </div>
        );
      })}

      <div className="hero-bg-scrim" aria-hidden="true" />

      <div className="hero-video-inner">
        <div className="hero-video-row">
          <div className="hero-video-content">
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

            <motion.p
              className="hero-direct-subcopy"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1, ease: 'easeOut' }}
            >
              {subheading}
            </motion.p>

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

          {/* Subtle slideshow indicators */}
          <div className="hero-slide-dots" role="tablist" aria-label="Hero showcase">
            {HERO_MEDIA.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={activeMediaIndex === idx}
                aria-label={`Show slide ${idx + 1}`}
                className={`hero-slide-dot ${activeMediaIndex === idx ? 'is-active' : ''}`}
                onClick={() => setActiveMediaIndex(idx)}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;
