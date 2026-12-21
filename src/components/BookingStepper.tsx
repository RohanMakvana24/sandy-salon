import React from 'react';
import { BOOKING_SECTION_COPY } from '../utils/bookingConfig';

export interface BookingStepperProps {
  currentStep: 1 | 2 | 3;
  onSelectStep: (step: 1 | 2 | 3) => void;
  canNavigateToStep2: boolean;
  canNavigateToStep3: boolean;
}

export const BookingStepper: React.FC<BookingStepperProps> = ({
  currentStep,
  onSelectStep,
  canNavigateToStep2,
  canNavigateToStep3,
}) => {
  const steps = BOOKING_SECTION_COPY.steps;

  return (
    <nav aria-label="Booking steps" className="pos-steps">
      {steps.map(({ number, short }) => (
        <button
          key={number}
          type="button"
          aria-current={number === currentStep ? 'step' : undefined}
          data-testid={`booking-step-btn-${number}`}
          disabled={number === 2 ? !canNavigateToStep2 : number === 3 && !canNavigateToStep3}
          onClick={() => onSelectStep(number)}
        >
          <span>0{number}</span>{short.toLowerCase()}
        </button>
      ))}
    </nav>
  );
};
