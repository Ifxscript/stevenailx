import { useState } from 'react';
import { useBooking } from '../../context/BookingContext';
import { formatDisplayDate, formatDisplayTime } from '../../lib/bookingUtils';
import { Clock, Calendar, MapPin, Home } from 'lucide-react';

function BookingReview() {
  const { bookingData, updateBooking, getTotalPrice, getTotalDuration, nextStep, goToStep } = useBooking();
  const [addressError, setAddressError] = useState('');

  const isHomeService = bookingData.serviceType === 'home';

  const handleProceed = () => {
    if (isHomeService && !String(bookingData.homeAddress || '').trim()) {
      setAddressError('Please enter your home address (street, estate, and area in Abuja) to continue.');
      return;
    }
    setAddressError('');
    nextStep();
  };

  return (
    <div className="step-container">
      <div className="step-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <h3 style={{ margin: 0 }}>Review your booking</h3>
          {isHomeService && (
            <span className="home-service-badge">
              <Home size={12} /> Home Service
            </span>
          )}
        </div>
      </div>

      <div className="review-info-card">
        <div className="review-info-row">
          <Calendar size={22} className="review-info-icon" />
          <div>
            <span className="review-label">Date &amp; Time</span>
            <span className="review-value">
              {bookingData.date ? formatDisplayDate(bookingData.date) : '—'} · {bookingData.timeSlot ? formatDisplayTime(bookingData.timeSlot) : '—'}
            </span>
          </div>
        </div>

        <div className="review-info-row">
          <Clock size={22} className="review-info-icon" />
          <div>
            <span className="review-label">Duration</span>
            <span className="review-value">~{getTotalDuration()} minutes</span>
          </div>
        </div>

        <div className="review-info-row">
          {isHomeService ? <Home size={22} className="review-info-icon" /> : <MapPin size={22} className="review-info-icon" />}
          <div>
            <span className="review-label">{isHomeService ? 'Home Service Location' : 'Location'}</span>
            <span className="review-value">
              {isHomeService
                ? (bookingData.homeAddress?.trim() || 'Enter your Abuja address below')
                : 'Saham Plaza, behind New Banex, Shop A20, Abuja'}
            </span>
          </div>
        </div>
      </div>

      {isHomeService && (
        <div className="home-address-field">
          <label htmlFor="home-service-address">
            <Home size={15} />
            Your Address <span className="home-address-required">(required)</span>
          </label>
          <textarea
            id="home-service-address"
            rows={2}
            value={bookingData.homeAddress || ''}
            onChange={(e) => {
              updateBooking({ homeAddress: e.target.value });
              if (addressError) setAddressError('');
            }}
            placeholder="House/flat number, street, estate & area (e.g. Plot 12, Maitama, Abuja)"
          />
          {addressError && <p className="home-address-error">{addressError}</p>}
        </div>
      )}

      <div className="review-services-header">
        <span className="review-services-label">Services</span>
        <button className="review-edit-btn" onClick={() => goToStep(0)}>Edit</button>
      </div>

      {bookingData.services.map(s => (
        <div key={s.id} className="review-service-row">
          <span>{s.name}</span>
          <span>₦{Number(s.price).toLocaleString()}</span>
        </div>
      ))}

      {bookingData.guests.filter(g => g.name && g.services.length > 0).map(guest => (
        <div key={guest.id}>
          <div className="review-guest-label">👤 {guest.name} (Guest)</div>
          {guest.services.map(s => (
            <div key={s.id} className="review-service-row">
              <span>{s.name}</span>
              <span>₦{Number(s.price).toLocaleString()}</span>
            </div>
          ))}
        </div>
      ))}

      <div className="review-total-divider" />
      <div className="review-total">
        <span>Total</span>
        <span>₦{getTotalPrice().toLocaleString()}</span>
      </div>

      <div className="notes-field">
        <label>
          Special requests <span className="notes-optional">(optional)</span>
        </label>
        <textarea
          value={bookingData.notes || ''}
          onChange={(e) => updateBooking({ notes: e.target.value })}
          placeholder="Any notes for Steve…"
        />
      </div>

      <div className="step-footer">
        <p className="cancellation-note">A deposit confirms your slot — you'll choose the amount next.</p>
        <button className="step-continue-btn confirm" onClick={handleProceed}>
          Proceed to Payment
        </button>
      </div>
    </div>
  );
}

export default BookingReview;
