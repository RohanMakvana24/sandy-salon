import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import './booking-pos.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  BOOKING_SECTION_COPY,
  BookingState,
} from '../utils/bookingConfig';
import {
  DEFAULT_GROOMING_SERVICES,
  GroomingServiceItem,
} from '../utils/servicesKinematics';
import { BookingHeader } from './BookingHeader';
import { BookingStepper } from './BookingStepper';
import { ServiceSelection } from './ServiceSelection';
import { BookingCalendar } from './BookingCalendar';
import { PreferredTimeSelector } from './PreferredTimeSelector';
import { CustomerDetailsForm } from './CustomerDetailsForm';
import { BookingSummary } from './BookingSummary';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

export interface BookingSectionProps {
  initialServiceId?: string;
  request?: { service: GroomingServiceItem };
}

export const BookingSection: React.FC<BookingSectionProps> = ({
  initialServiceId,
  request,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);

  // Initialize booking state
  const [booking, setBooking] = useState<BookingState>(() => {
    return {
      step: 1,
      selectedServices: [DEFAULT_GROOMING_SERVICES.find(s => s.id === initialServiceId)
        ?? DEFAULT_GROOMING_SERVICES[0]],
      selectedDate: '',
      selectedTimeSlot: '',
      fullName: '',
      mobile: '',
      specialRequests: '',
    };
  });

  const [prepared, setPrepared] = useState<BookingState | null>(null);
  const pane = useRef<HTMLDivElement>(null);
  const goToStep = (step: BookingState['step']) => {
    setBooking(prev => ({ ...prev, step }));
    requestAnimationFrame(() => {
      pane.current?.focus({ preventScroll: true });
      // The page stays put. Only phones, where the button sits below a long step, go back up to the new step's start.
      if (window.innerWidth < 1024 && pane.current && pane.current.getBoundingClientRect().top < 0) {
        pane.current.scrollIntoView({ block: 'start' });
      }
    });
  };

  useEffect(() => {
    if (request) {
      setBooking(prev => ({ ...prev, selectedServices: [request.service], step: 1 }));
    }
  }, [request]);

  // GSAP Entrance Timeline
  useEffect(() => {
    const sectionEl = sectionRef.current;
    if (!sectionEl) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      const scrollTl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionEl,
          start: 'top 82%',
          toggleActions: 'play none none none',
        },
      });

      scrollTl
        .fromTo(
          '[data-booking-reveal="eyebrow"]',
          { y: 18, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.7, ease: 'power3.out' }
        )
        .fromTo(
          '[data-booking-reveal="headline-line"]',
          { yPercent: 108, autoAlpha: 0 },
          {
            yPercent: 0,
            autoAlpha: 1,
            duration: 0.95,
            stagger: 0.12,
            ease: 'power4.out',
          },
          '-=0.45'
        );
    }, sectionEl);

    return () => {
      ctx.revert();
    };
  }, []);

  const canNavigateToStep2 = booking.selectedServices.length > 0;
  const canNavigateToStep3 =
    booking.selectedServices.length > 0 &&
    Boolean(booking.selectedDate) &&
    Boolean(booking.selectedTimeSlot);

  const handleSelectService = (service: GroomingServiceItem) => {
    setBooking((prev) => ({
      ...prev,
      selectedServices: prev.selectedServices.some(item => item.id === service.id)
        ? prev.selectedServices.filter(item => item.id !== service.id)
        : [...prev.selectedServices, service],
    }));
  };

  const handleSelectDate = (date: string) => {
    setBooking((prev) => ({
      ...prev,
      selectedDate: date,
    }));
  };

  const handleSelectTimeSlot = (slot: string) => {
    setBooking((prev) => ({
      ...prev,
      selectedTimeSlot: slot,
    }));
  };

  const handleUpdateField = (
    field: 'fullName' | 'mobile' | 'specialRequests',
    value: string
  ) => {
    setBooking((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  return (
    <section
      id={BOOKING_SECTION_COPY.sectionId}
      ref={sectionRef}
      data-testid="booking-section"
      aria-label="08 / Private Booking Experience — Sandy Men's Salon"
      className="pos"
    >
      <div className="pos-layout" data-testid="booking-studio-container">
        <div className="min-w-0">
          <BookingHeader />
          <BookingStepper
            currentStep={booking.step}
            onSelectStep={goToStep}
            canNavigateToStep2={canNavigateToStep2}
            canNavigateToStep3={canNavigateToStep3}
          />
          <div ref={pane} tabIndex={-1} className="outline-none scroll-mt-40" aria-label={BOOKING_SECTION_COPY.steps[booking.step - 1].title}>
            {/* STEP 01 — SERVICE SELECTION */}
            {booking.step === 1 && (
              <div className="animate-in fade-in duration-400">
                <ServiceSelection
                  selectedServices={booking.selectedServices}
                  onSelectService={handleSelectService}
                />
                <div className="pos-actions">
                  <button type="button" className="pos-go" onClick={() => goToStep(2)} disabled={!canNavigateToStep2}
                    data-testid="booking-continue-step1">
                    Choose date &amp; time <ArrowRight size={18} aria-hidden />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 02 — CHOOSE DATE & TIME */}
            {booking.step === 2 && (
              <div className="animate-in fade-in duration-400">
                <div className="pos-when">
                  <BookingCalendar selectedDate={booking.selectedDate} onSelectDate={handleSelectDate} />
                  <PreferredTimeSelector
                    selectedTimeSlot={booking.selectedTimeSlot}
                    onSelectTimeSlot={handleSelectTimeSlot}
                  />
                </div>
                <div className="pos-actions">
                  <button type="button" className="pos-ghost" onClick={() => goToStep(1)} data-testid="booking-back-step2">
                    <ArrowLeft size={18} aria-hidden /> Services
                  </button>
                  <button type="button" className="pos-go" onClick={() => goToStep(3)} disabled={!canNavigateToStep3}
                    data-testid="booking-continue-step2">
                    Your details <ArrowRight size={18} aria-hidden />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 03 — YOUR DETAILS & CONFIRMATION */}
            {booking.step === 3 && (
              <div className="animate-in fade-in duration-400">
                <CustomerDetailsForm
                  booking={booking}
                  ready={prepared === booking}
                  onPrepare={() => setPrepared(booking)}
                  onUpdateField={handleUpdateField}
                  onBack={() => goToStep(2)}
                />
              </div>
            )}
          </div>
        </div>
        <BookingSummary booking={booking} ready={prepared === booking} />
      </div>
    </section>
  );
};
