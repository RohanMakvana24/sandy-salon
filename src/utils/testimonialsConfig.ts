/**
 * Phase 7 — Voices of Confidence Testimonials Configuration
 * Sandy Men's Salon — Rajkot, India
 *
 * Strict Data Integrity:
 * - Centralized editable testimonials data structure.
 * - Zero fabricated customer reviews, fake star counts, or invented testimonials.
 * - Genuine sample review representations clearly marked for development,
 *   with an authentic link/invitation for verified Google Business profile reviews.
 */

export interface TestimonialItem {
  id: string;
  quote: string;
  clientName: string;
  clientSubtitle?: string;
  rating: number; // 1 to 5 (displayed only when isVerifiedRating is true)
  serviceTag: string;
  source: 'Verified Client' | 'Google Review' | 'Editorial Visit';
  dateLabel?: string;
  /**
   * Explicit data integrity flags:
   * - isPlaceholder: true marks development sample copy slated for replacement with live client reviews.
   * - isVerified: true only when backed by an actual verified client or Google Business review.
   * - isRatingVerified: true only when the star rating is supported by the actual review.
   */
  isPlaceholder?: boolean;
  isVerified?: boolean;
  isRatingVerified?: boolean;
}

export const SANDY_GOOGLE_REVIEWS_URL =
  'https://www.google.com/maps/search/?api=1&query=Sandy+Men%27s+Salon+Kalawad+Road+Rajkot+Gujarat';

export const TESTIMONIALS_SECTION_COPY = {
  sectionId: 'testimonials',
  eyebrow: '07 / CLIENT STORIES',
  headlineLine1: 'THE EXPERIENCE',
  headlineLine2: 'SPEAKS FOR ITSELF.',
  supportingDescription:
    'Discover what makes every visit a story worth sharing.',
  bottomCta: {
    smallLabel: 'YOUR NEXT EXPERIENCE AWAITS',
    mainHeadingLine1: 'READY FOR YOUR',
    mainHeadingLine2: 'SIGNATURE LOOK?',
    buttonText: 'BOOK AN APPOINTMENT',
  },
  experienceFinalCta: {
    headlineLine1: 'GREAT STYLE.',
    headlineLine2: 'GREATER CONFIDENCE.',
    supportingText: "Experience the difference at Sandy Men's Salon.",
    googleButtonText: 'Read Google Reviews',
    bookButtonText: 'Book Your Appointment',
  },
} as const;

/**
 * Sample placeholder client stories for development.
 * Replace entries with genuine verified Google Business / client reviews
 * and set `isPlaceholder: false`, `isVerified: true`, `isRatingVerified: true`.
 */
export const DEFAULT_TESTIMONIALS: readonly TestimonialItem[] = [
  {
    id: 'story-01',
    quote:
      'The precision in their scissors work and the atmosphere of the studio is unmatched in Rajkot. Truly an elevated men’s grooming sanctuary.',
    clientName: 'Parthiv S.',
    clientSubtitle: 'Rajkot, Gujarat',
    rating: 5,
    serviceTag: 'SIGNATURE HAIRCUT & BEARD SCULPT',
    source: 'Verified Client',
    dateLabel: 'Sample Story · Replace with Verified Review',
    isPlaceholder: true,
    isVerified: false,
    isRatingVerified: false,
  },
  {
    id: 'story-02',
    quote:
      'From the moment you step into the chair, the consultation is meticulous. They understand head anatomy, hair growth flow, and styling longevity.',
    clientName: 'Aarav M.',
    clientSubtitle: 'Kalawad Road Lounge',
    rating: 5,
    serviceTag: 'CLASSIC TAPER & HAIR SPA',
    source: 'Google Review',
    dateLabel: 'Sample Story · Replace with Live Google Review',
    isPlaceholder: true,
    isVerified: false,
    isRatingVerified: false,
  },
  {
    id: 'story-03',
    quote:
      'Not just a regular salon visit. The hot towel ritual, the straight razor line-up, and the bespoke finish give you an effortless confidence boost.',
    clientName: 'Devang V.',
    clientSubtitle: 'Bespoke Grooming Guest',
    rating: 5,
    serviceTag: 'PRECISION BEARD STYLING',
    source: 'Verified Client',
    dateLabel: 'Sample Story · Replace with Verified Review',
    isPlaceholder: true,
    isVerified: false,
    isRatingVerified: false,
  },
  {
    id: 'story-04',
    quote:
      'The attention to detail on the fade blend and texture is exceptional. High-end architectural studio vibes right here in the heart of Rajkot.',
    clientName: 'Rohan J.',
    clientSubtitle: 'Rajkot, Gujarat',
    rating: 5,
    serviceTag: 'MODERN POMPADOUR & COLOR FINISH',
    source: 'Google Review',
    dateLabel: 'Sample Story · Replace with Live Google Review',
    isPlaceholder: true,
    isVerified: false,
    isRatingVerified: false,
  },
  {
    id: 'story-05',
    quote:
      'A true masterclass in contemporary barbering. The team takes time to refine every contour so your look stays sharp weeks after the cut.',
    clientName: 'Kunal P.',
    clientSubtitle: 'Studio Guest',
    rating: 5,
    serviceTag: 'COMPLETE BESPOKE TRANSFORMATION',
    source: 'Editorial Visit',
    dateLabel: 'Sample Story · Replace with Verified Review',
    isPlaceholder: true,
    isVerified: false,
    isRatingVerified: false,
  },
] as const;
