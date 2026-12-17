import React from 'react';
import {
  DEFAULT_TESTIMONIALS,
  TestimonialItem,
} from '../utils/testimonialsConfig';
import { BarberReviewExperience } from './barber-reviews/BarberReviewExperience';

export interface TestimonialsSectionProps {
  testimonials?: readonly TestimonialItem[];
  onBookAppointment: () => void;
}

export const TestimonialsSection: React.FC<TestimonialsSectionProps> = ({
  testimonials = DEFAULT_TESTIMONIALS,
  onBookAppointment,
}) => {
  return (
    <BarberReviewExperience
      testimonials={testimonials}
      onBookAppointment={onBookAppointment}
    />
  );
};
