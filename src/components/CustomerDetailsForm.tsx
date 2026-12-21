import React, { useState } from 'react';
import { ArrowLeft, Send } from 'lucide-react';
import {
  BOOKING_SECTION_COPY,
  BookingFormErrors,
  BookingState,
  SALON_CONFIG,
  buildWhatsAppBookingUrl,
  validateCustomerDetails,
} from '../utils/bookingConfig';

export interface CustomerDetailsFormProps {
  booking: BookingState;
  onUpdateField: (field: 'fullName' | 'mobile' | 'specialRequests', value: string) => void;
  ready: boolean;
  onPrepare: () => void;
  onBack: () => void;
}

export const CustomerDetailsForm: React.FC<CustomerDetailsFormProps> = ({
  booking,
  onUpdateField,
  ready,
  onPrepare,
  onBack,
}) => {
  const [errors, setErrors] = useState<BookingFormErrors>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const result = validateCustomerDetails(booking.fullName, booking.mobile);
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }
    setErrors({});

    const whatsappUrl = buildWhatsAppBookingUrl(
      booking,
      SALON_CONFIG.whatsappNumber
    );

    if (whatsappUrl) {
      onPrepare();
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label="Customer booking information form"
      data-testid="customer-details-form"
      className="pos-panel pos-form"
    >
      <div className="pos-fields">
        {/* Full Name */}
        <div>
          <label
            htmlFor="booking-fullname"
            className="pos-label"
          >
            Full name
          </label>
          <input
            id="booking-fullname"
            name="fullName"
            type="text"
            required
            autoComplete="name"
            value={booking.fullName}
            onChange={(e) => {
              onUpdateField('fullName', e.target.value);
              if (errors.fullName) {
                setErrors((prev) => ({ ...prev, fullName: undefined }));
              }
            }}
            placeholder="e.g. Aarav Mehta"
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={errors.fullName ? 'fullname-error' : undefined}
            data-testid="booking-input-fullname"
            className="pos-input"
          />
          {errors.fullName && (
            <p
              id="fullname-error"
              className="mt-1.5 text-sm text-red-300"
            >
              {errors.fullName}
            </p>
          )}
        </div>

        {/* Mobile Number */}
        <div>
          <label
            htmlFor="booking-mobile"
            className="pos-label"
          >
            Mobile number
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-base text-[#c9c1a8]">
              +91
            </span>
            <input
              id="booking-mobile"
              name="mobile"
              type="tel"
              required
              autoComplete="tel"
              value={booking.mobile}
              onChange={(e) => {
                onUpdateField('mobile', e.target.value);
                if (errors.mobile) {
                  setErrors((prev) => ({ ...prev, mobile: undefined }));
                }
              }}
              placeholder="98250 12345"
              aria-invalid={Boolean(errors.mobile)}
              aria-describedby={errors.mobile ? 'mobile-error' : undefined}
              data-testid="booking-input-mobile"
              className="pos-input pl-14!"
            />
          </div>
          {errors.mobile && (
            <p
              id="mobile-error"
              className="mt-1.5 text-sm text-red-300"
            >
              {errors.mobile}
            </p>
          )}
        </div>

        {/* Special Requests (Optional) */}
        <div>
          <label
            htmlFor="booking-requests"
            className="pos-label"
          >
            Special requests (optional)
          </label>
          <textarea
            id="booking-requests"
            name="specialRequests"
            rows={2}
            value={booking.specialRequests}
            onChange={(e) => onUpdateField('specialRequests', e.target.value)}
            placeholder="Any specific styling instructions, scalp care notes, or beard trimming preferences..."
            data-testid="booking-input-requests"
            className="pos-input"
          />
        </div>
      </div>

      {ready ? (
        <p role="status" data-testid="booking-request-sent-banner" className="pos-note pos-note-ready">
          {BOOKING_SECTION_COPY.statusMessage} Tap Send in WhatsApp to deliver it.
        </p>
      ) : (
        <p className="pos-note">
          WhatsApp opens with your message ready. Tap Send, and the salon will confirm your preferred time.
        </p>
      )}

      <div className="pos-actions">
        <button type="button" onClick={onBack} data-testid="booking-back-step3" className="pos-ghost">
          <ArrowLeft size={18} aria-hidden /> Date &amp; time
        </button>
        <button type="submit" data-testid="booking-submit-whatsapp" className="pos-go">
          Open WhatsApp <Send size={17} aria-hidden />
        </button>
      </div>
    </form>
  );
};
