import React, { createContext, useContext, useState } from 'react';

const BookingContext = createContext();

const INITIAL_BOOKING = {
  serviceType: 'studio', // 'studio' | 'home'
  homeAddress: '',
  services: [],
  guests: [],
  date: null,
  timeSlot: null,
  notes: '',
};

export const BookingProvider = ({ children }) => {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [bookingData, setBookingData] = useState(INITIAL_BOOKING);

  const openBookingDrawer = (serviceType = 'studio') => {
    setCurrentStep(0);
    setBookingData({ ...INITIAL_BOOKING, serviceType });
    setIsDrawerOpen(true);
    document.body.style.overflow = 'hidden';
  };

  const openBookingWithService = (service, serviceType = 'studio') => {
    const basePrice = parseFloat(service.basePrice ?? service.price) || 0;
    const multiplier = serviceType === 'home' ? 2 : 1;
    setCurrentStep(0);
    setBookingData({
      ...INITIAL_BOOKING,
      serviceType,
      services: [{
        ...service,
        id: `svc-${Date.now()}-${Math.random()}`,
        basePrice,
        price: basePrice * multiplier,
        duration: service.duration || 30
      }],
    });
    setIsDrawerOpen(true);
    document.body.style.overflow = 'hidden';
  };

  const closeBookingDrawer = () => {
    setIsDrawerOpen(false);
    setCurrentStep(0);
    setBookingData(INITIAL_BOOKING);
    document.body.style.overflow = '';
  };

  const setServiceType = (nextType) => {
    const multiplier = nextType === 'home' ? 2 : 1;
    setBookingData(prev => {
      const prevMult = prev.serviceType === 'home' ? 2 : 1;
      if (prev.serviceType === nextType) return prev;
      const reprice = (s) => {
        const base = s.basePrice != null ? parseFloat(s.basePrice) : (parseFloat(s.price) || 0) / prevMult;
        return { ...s, basePrice: base, price: base * multiplier };
      };
      return {
        ...prev,
        serviceType: nextType,
        services: prev.services.map(reprice),
        guests: prev.guests.map(g => ({ ...g, services: g.services.map(reprice) })),
      };
    });
  };

  const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, 5));
  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 0));
  const goToStep = (step) => setCurrentStep(step);

  const updateBooking = (updates) => {
    setBookingData(prev => ({ ...prev, ...updates }));
  };

  const addService = (service) => {
    setBookingData(prev => {
      const multiplier = prev.serviceType === 'home' ? 2 : 1;
      const basePrice = parseFloat(service.basePrice ?? service.price) || 0;
      return {
        ...prev,
        services: [...prev.services, { ...service, basePrice, price: basePrice * multiplier, id: `svc-${Date.now()}-${Math.random()}` }]
      };
    });
  };

  const removeService = (serviceId) => {
    setBookingData(prev => ({
      ...prev,
      services: prev.services.filter(s => s.id !== serviceId)
    }));
  };

  const addGuest = (id) => {
    setBookingData(prev => ({
      ...prev,
      guests: [...prev.guests, { id: id || `guest-${Date.now()}`, name: '', services: [] }]
    }));
  };

  const removeGuest = (guestId) => {
    setBookingData(prev => ({
      ...prev,
      guests: prev.guests.filter(g => g.id !== guestId)
    }));
  };

  const updateGuest = (guestId, updates) => {
    setBookingData(prev => ({
      ...prev,
      guests: prev.guests.map(g => g.id === guestId ? { ...g, ...updates } : g)
    }));
  };

  const addGuestService = (guestId, service) => {
    setBookingData(prev => {
      const multiplier = prev.serviceType === 'home' ? 2 : 1;
      const basePrice = parseFloat(service.basePrice ?? service.price) || 0;
      return {
        ...prev,
        guests: prev.guests.map(g => g.id === guestId ? {
          ...g,
          services: [...g.services, { ...service, basePrice, price: basePrice * multiplier, id: `gsvc-${Date.now()}-${Math.random()}` }]
        } : g)
      };
    });
  };

  const removeGuestService = (guestId, serviceId) => {
    setBookingData(prev => ({
      ...prev,
      guests: prev.guests.map(g => g.id === guestId ? {
        ...g,
        services: g.services.filter(s => s.id !== serviceId)
      } : g)
    }));
  };

  const getTotalPrice = () => {
    const myTotal = bookingData.services.reduce((sum, s) => sum + (parseFloat(s.price) || 0), 0);
    const guestTotal = bookingData.guests.reduce((sum, g) => 
      sum + g.services.reduce((gSum, s) => gSum + (parseFloat(s.price) || 0), 0), 0);
    return myTotal + guestTotal;
  };

  const getTotalDuration = () => {
    const myDur = bookingData.services.reduce((sum, s) => sum + (s.duration || 30), 0);
    const guestDur = bookingData.guests.reduce((sum, g) => 
      sum + g.services.reduce((gSum, s) => gSum + (s.duration || 30), 0), 0);
    return myDur + guestDur;
  };

  return (
    <BookingContext.Provider value={{
      isDrawerOpen,
      currentStep,
      bookingData,
      openBookingDrawer,
      openBookingWithService,
      closeBookingDrawer,
      nextStep,
      prevStep,
      goToStep,
      updateBooking,
      setServiceType,
      addService,
      removeService,
      addGuest,
      removeGuest,
      updateGuest,
      addGuestService,
      removeGuestService,
      getTotalPrice,
      getTotalDuration,
    }}>
      {children}
    </BookingContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useBooking = () => {
  const context = useContext(BookingContext);
  if (!context) throw new Error('useBooking must be used within BookingProvider');
  return context;
};
