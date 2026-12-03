import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLandingPage } from '../context/LandingPageContext';
import { useBooking } from '../context/BookingContext';
import './MobileStickyBar.css';

const MobileStickyBar = () => {
  const { totalServicesCount } = useLandingPage();
  const { openBookingDrawer } = useBooking();
  const [isFloating, setIsFloating] = useState(true);
  const [isVisible, setIsVisible] = useState(false);
  const wrapperRef = useRef(null);
  
  // Extract WhatsApp link from socials for consistency
  
  useEffect(() => {
    const handleScroll = () => {
      // Stay hidden over the hero; only appear once the user scrolls down
      setIsVisible(window.scrollY > 120);

      if (!wrapperRef.current) return;

      const rect = wrapperRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const barHeight = 80; // Should match CSS
      
      if (rect.top > viewportHeight - barHeight) {
        setIsFloating(true);
      } else {
        setIsFloating(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);
    
    // Initial check
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  return (
    <div className="sticky-bar-wrapper" ref={wrapperRef}>
      <AnimatePresence>
        {isVisible && (
          <motion.div 
            className={`mobile-sticky-bar ${isFloating ? 'floating' : 'docked'}`}
            initial={isFloating ? { y: 100, opacity: 0 } : {}}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            <div className="sticky-bar-content">
              <div className="sticky-bar-left">
                <span className="services-count">
                  {totalServicesCount} services available
                </span>
              </div>
              <div className="sticky-bar-right">
                <button 
                  className="sticky-book-btn"
                  onClick={() => openBookingDrawer()}
                >
                  Book Now
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MobileStickyBar;
