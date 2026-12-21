import React from 'react';
import { Check } from 'lucide-react';
import { DEFAULT_GROOMING_SERVICES, GroomingServiceItem, SERVICE_ESTIMATES } from '../utils/servicesKinematics';

export interface ServiceSelectionProps {
  services?: readonly GroomingServiceItem[];
  selectedServices: readonly GroomingServiceItem[];
  onSelectService: (service: GroomingServiceItem) => void;
}

/** Register keys: pressing one prints that service on the ticket. */
export const ServiceSelection: React.FC<ServiceSelectionProps> = ({
  services = DEFAULT_GROOMING_SERVICES, selectedServices, onSelectService,
}) => (
  <fieldset>
    <legend className="pos-hint">Choose one or more services</legend>
    <div className="pos-keys">
      {services.map(item => {
        const { minutes, price } = SERVICE_ESTIMATES[item.objectType];
        return (
          <label key={item.id} className="pos-key" data-testid={`booking-service-tile-${item.number}`}>
            <input type="checkbox" name="salon-service" value={item.id} className="sr-only"
              checked={selectedServices.some(service => service.id === item.id)} onChange={() => onSelectService(item)} />
            <span className="pos-cap">
              <img src={`/assets/services/${item.objectType}.png`} alt="" width={384} height={384} loading="lazy" />
              <strong>{item.title}</strong>
              <span className="pos-rate"><b>₹{price.toLocaleString('en-IN')}</b> {minutes} min</span>
              <span className="pos-tick"><Check size={14} strokeWidth={3.2} aria-hidden /></span>
            </span>
          </label>
        );
      })}
    </div>
  </fieldset>
);
