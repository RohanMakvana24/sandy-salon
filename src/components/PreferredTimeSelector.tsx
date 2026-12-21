import React from 'react';
import {
  BOOKING_SECTION_COPY,
  SALON_REQUEST_TIMESLOTS,
} from '../utils/bookingConfig';

export interface PreferredTimeSelectorProps {
  selectedTimeSlot: string;
  onSelectTimeSlot: (slot: string) => void;
  slots?: readonly string[];
}

export const PreferredTimeSelector: React.FC<PreferredTimeSelectorProps> = ({
  selectedTimeSlot,
  onSelectTimeSlot,
  slots = SALON_REQUEST_TIMESLOTS,
}) => {
  return (
    <div
      role="group"
      aria-label="Preferred appointment time selection"
      data-testid="preferred-time-selector"
      className="pos-panel"
    >
      <div className="pos-month"><h4>Preferred time</h4></div>
      <div className="pos-slots">
        {slots.map((slot) => (
          <button
            key={slot}
            type="button"
            aria-pressed={selectedTimeSlot === slot}
            data-testid={`timeslot-btn-${slot.replace(/\s+/g, '-').toLowerCase()}`}
            onClick={() => onSelectTimeSlot(slot)}
          >
            {slot}
          </button>
        ))}
      </div>
      <p>{BOOKING_SECTION_COPY.disclaimer} Times are in IST.</p>
    </div>
  );
};
