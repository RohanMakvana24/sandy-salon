import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { NAV_ITEMS } from '../utils/navigation';

export const FooterNavigation = ({ onNavigate }: { onNavigate?: (id: string) => void }) => {
  const link = (id: string) => ({
    href: '#' + id,
    onClick(event: React.MouseEvent<HTMLAnchorElement>) {
      if (!onNavigate || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      onNavigate(id);
    },
  });

  return (
    <div className="salon-links">
      <a {...link('home')} aria-label="Sandy Men's Salon home" className="salon-logo">sb</a>
      <nav aria-label="Footer">
        {NAV_ITEMS.filter(item => ['services', 'gallery', 'pricing', 'contact'].includes(item.id))
          .map(({ id, label }) => (
            // The service selector displays the prices.
            <a key={id} {...link(id === 'pricing' ? 'services' : id)}>{label}</a>
          ))}
      </nav>
      <a {...link('booking')} className="salon-book">Book Appointment <ArrowUpRight size={20} /></a>
    </div>
  );
};
