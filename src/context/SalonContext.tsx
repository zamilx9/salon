import React, { createContext, useContext, useState, useEffect } from 'react';

// Define Interfaces
export interface Service {
  id: string;
  name: string;
  category: 'hair' | 'color' | 'nails' | 'spa' | 'makeup';
  price: number;
  duration: number; // in minutes
  description: string;
}

export interface Stylist {
  id: string;
  name: string;
  avatar: string;
  specialties: string[];
  rating: number;
  tier: 'junior' | 'senior' | 'master';
  markup: number; // multiplier
  workingHours: { start: string; end: string }; // e.g. "09:00"
  breaks: { start: string; end: string }[];
  buffer: number; // buffer in minutes
}

export interface Booking {
  id: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  service: Service;
  stylist: Stylist;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  endTime: string; // HH:MM
  depositPaid: number;
  totalAmount: number;
  status: 'confirmed' | 'checked_out' | 'cancelled';
  notes?: string;
  formula?: string; // Color/treatment formulas logged
  remindersSent: { t48: boolean; t2: boolean };
}

export interface ClientFormulaRecord {
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  formulas: { date: string; serviceName: string; text: string; stylistName: string }[];
}

interface SalonContextType {
  services: Service[];
  stylists: Stylist[];
  bookings: Booking[];
  clientFormulas: ClientFormulaRecord[];
  activeNotification: { type: 'sms' | 'email'; title: string; body: string } | null;
  notificationSettings: { t48Enabled: boolean; t2Enabled: boolean };
  setNotificationSettings: React.Dispatch<React.SetStateAction<{ t48Enabled: boolean; t2Enabled: boolean }>>;
  getAvailableSlots: (date: string, stylistId: string, serviceDuration: number) => string[];
  addBooking: (bookingData: Omit<Booking, 'id' | 'endTime' | 'remindersSent'>) => Booking;
  updateBookingStatus: (id: string, status: 'confirmed' | 'checked_out' | 'cancelled') => void;
  updateBookingFormula: (id: string, formula: string) => void;
  rescheduleBooking: (id: string, date: string, time: string) => boolean;
  logClientFormula: (clientName: string, serviceName: string, formulaText: string, stylistName: string) => void;
  triggerSimulatedNotification: (type: 'sms' | 'email', title: string, body: string) => void;
  clearActiveNotification: () => void;
}

const SalonContext = createContext<SalonContextType | undefined>(undefined);

// Helper to convert time string "HH:MM" to minutes from midnight
const timeToMinutes = (timeStr: string): number => {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
};

// Helper to convert minutes to "HH:MM" string
const minutesToTime = (totalMinutes: number): string => {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
};

export const SalonProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // 1. Services Mock Data
  const [services] = useState<Service[]>([
    {
      id: 's1',
      name: 'Signature Haircut',
      category: 'hair',
      price: 80,
      duration: 45,
      description: 'Luxury hair tailoring, invigorating shampoo, hot towel scalp massage, and dynamic blowout styling.'
    },
    {
      id: 's2',
      name: 'Balayage Transformation',
      category: 'color',
      price: 220,
      duration: 180,
      description: 'Full hand-painted natural dimension, custom pastel/tonal glaze, and intense structure repair treatment.'
    },
    {
      id: 's3',
      name: 'Keratin Smoothing Therapy',
      category: 'hair',
      price: 250,
      duration: 120,
      description: 'Advanced frizz-taming smooth keratin treatment, locking in absolute shine and sealing hair cuticles.'
    },
    {
      id: 's4',
      name: 'Luxury Gel Manicure',
      category: 'nails',
      price: 50,
      duration: 45,
      description: 'Detailed cuticle refinement, botanical scrub, relaxing hand reflexology, and long-lasting gel coating.'
    },
    {
      id: 's5',
      name: 'Champagne Hot Stone Pedicure',
      category: 'nails',
      price: 75,
      duration: 60,
      description: 'Organic bubble soak, sugarcane polish, hot basalt stone volcanic wrap, and ultra-nourishing lotion.'
    },
    {
      id: 's6',
      name: 'Vapor & Glow Facial',
      category: 'spa',
      price: 110,
      duration: 60,
      description: 'Deep pore ozone steam extraction, plant-enzyme exfoliation, vitamin cocktail mist, and blue LED light therapy.'
    },
    {
      id: 's7',
      name: 'Sculpting Lift Facial',
      category: 'spa',
      price: 140,
      duration: 75,
      description: 'Non-invasive microcurrent muscle lifting, dense collagen matrix mask, and cold-globes lymphatic contouring.'
    },
    {
      id: 's8',
      name: 'Red Carpet Glam',
      category: 'makeup',
      price: 120,
      duration: 60,
      description: 'Full flawless camera-ready airbrush face sculpt, customized faux mink lashes, and professional settings.'
    }
  ]);

  // 2. Stylists Mock Data
  const [stylists] = useState<Stylist[]>([
    {
      id: 'st1',
      name: 'Elena Rostova',
      avatar: '👩‍🎨',
      specialties: ['Precision Haircut', 'Blowouts', 'Keratin'],
      rating: 4.9,
      tier: 'master',
      markup: 1.25, // 25% markup
      workingHours: { start: '09:00', end: '18:00' },
      breaks: [{ start: '13:00', end: '14:00' }],
      buffer: 15 // 15 mins buffer after booking
    },
    {
      id: 'st2',
      name: 'Marcus Vance',
      avatar: '👨‍🎨',
      specialties: ['Balayage', 'Blondes', 'Vivid Color'],
      rating: 4.8,
      tier: 'senior',
      markup: 1.10, // 10% markup
      workingHours: { start: '10:00', end: '19:00' },
      breaks: [{ start: '14:00', end: '15:00' }],
      buffer: 20 // 20 mins buffer after booking
    },
    {
      id: 'st3',
      name: 'Sasha Grey',
      avatar: '👩‍⚕️',
      specialties: ['Gel Nails', 'Facials', 'Red Carpet Glam'],
      rating: 4.7,
      tier: 'junior',
      markup: 1.0, // Standard pricing
      workingHours: { start: '09:00', end: '17:00' },
      breaks: [{ start: '12:00', end: '12:45' }],
      buffer: 10 // 10 mins buffer after booking
    }
  ]);

  // 3. Pre-populated Bookings
  // Dynamic dates based on the local system time (2026-05-25)
  const todayStr = '2026-05-25';
  const tomorrowStr = '2026-05-26';

  const [bookings, setBookings] = useState<Booking[]>([
    {
      id: 'b1',
      clientName: 'Sophia Loren',
      clientPhone: '+1 (555) 019-2831',
      clientEmail: 'sophia@loren.com',
      service: {
        id: 's1',
        name: 'Signature Haircut',
        category: 'hair',
        price: 80,
        duration: 45,
        description: 'Luxury hair tailoring...'
      },
      stylist: {
        id: 'st1',
        name: 'Elena Rostova',
        avatar: '👩‍🎨',
        specialties: ['Precision Haircut'],
        rating: 4.9,
        tier: 'master',
        markup: 1.25,
        workingHours: { start: '09:00', end: '18:00' },
        breaks: [{ start: '13:00', end: '14:00' }],
        buffer: 15
      },
      date: todayStr,
      time: '10:00',
      endTime: '10:45',
      depositPaid: 25,
      totalAmount: 100, // 80 * 1.25
      status: 'confirmed',
      notes: 'Wants a subtle face-framing layer. Keep length and add texturing.',
      remindersSent: { t48: true, t2: false }
    },
    {
      id: 'b2',
      clientName: 'Audrey Hepburn',
      clientPhone: '+1 (555) 018-9922',
      clientEmail: 'audrey@hepburn.com',
      service: {
        id: 's4',
        name: 'Luxury Gel Manicure',
        category: 'nails',
        price: 50,
        duration: 45,
        description: 'Detailed cuticle refinement...'
      },
      stylist: {
        id: 'st3',
        name: 'Sasha Grey',
        avatar: '👩‍⚕️',
        specialties: ['Gel Nails'],
        rating: 4.7,
        tier: 'junior',
        markup: 1.0,
        workingHours: { start: '09:00', end: '17:00' },
        breaks: [{ start: '12:00', end: '12:45' }],
        buffer: 10
      },
      date: todayStr,
      time: '11:00',
      endTime: '11:45',
      depositPaid: 15,
      totalAmount: 50,
      status: 'checked_out',
      notes: 'Prefers soft nude shades. Wants a glossy finish.',
      formula: 'Base: Gelish Soft Pink #42, two coats. Top coat: Super Glossy Gel.',
      remindersSent: { t48: true, t2: true }
    },
    {
      id: 'b3',
      clientName: 'Elizabeth Taylor',
      clientPhone: '+1 (555) 017-8811',
      clientEmail: 'liz@taylor.com',
      service: {
        id: 's2',
        name: 'Balayage Transformation',
        category: 'color',
        price: 220,
        duration: 180,
        description: 'Full hand-painted natural...'
      },
      stylist: {
        id: 'st2',
        name: 'Marcus Vance',
        avatar: '👨‍🎨',
        specialties: ['Balayage'],
        rating: 4.8,
        tier: 'senior',
        markup: 1.10,
        workingHours: { start: '10:00', end: '19:00' },
        breaks: [{ start: '14:00', end: '15:00' }],
        buffer: 20
      },
      date: todayStr,
      time: '15:00',
      endTime: '18:00',
      depositPaid: 50,
      totalAmount: 242, // 220 * 1.10
      status: 'confirmed',
      notes: 'Wants cool-toned caramel highlights. Previously dye-treated hair.',
      formula: 'Powder Lightener: 30g Clay Lightener + 60g 20 Vol. Glaze/Toner: 9GI + 9V Shades EQ, processed 20m.',
      remindersSent: { t48: true, t2: false }
    },
    {
      id: 'b4',
      clientName: 'Marilyn Monroe',
      clientPhone: '+1 (555) 016-5544',
      clientEmail: 'marilyn@monroe.com',
      service: {
        id: 's8',
        name: 'Red Carpet Glam',
        category: 'makeup',
        price: 120,
        duration: 60,
        description: 'Full flawless camera-ready...'
      },
      stylist: {
        id: 'st1',
        name: 'Elena Rostova',
        avatar: '👩‍🎨',
        specialties: ['Blowouts'],
        rating: 4.9,
        tier: 'master',
        markup: 1.25,
        workingHours: { start: '09:00', end: '18:00' },
        breaks: [{ start: '13:00', end: '14:00' }],
        buffer: 15
      },
      date: tomorrowStr,
      time: '14:30',
      endTime: '15:30',
      depositPaid: 30,
      totalAmount: 150, // 120 * 1.25
      status: 'confirmed',
      notes: 'Signature bold red lip, vintage Hollywood curls. Photo shoot at 6 PM.',
      remindersSent: { t48: false, t2: false }
    }
  ]);

  // 4. CRM Client Formulas
  const [clientFormulas, setClientFormulas] = useState<ClientFormulaRecord[]>([
    {
      clientName: 'Audrey Hepburn',
      clientPhone: '+1 (555) 018-9922',
      clientEmail: 'audrey@hepburn.com',
      formulas: [
        {
          date: '2026-05-25',
          serviceName: 'Luxury Gel Manicure',
          text: 'Base: Gelish Soft Pink #42, two coats. Top coat: Super Glossy Gel.',
          stylistName: 'Sasha Grey'
        }
      ]
    },
    {
      clientName: 'Elizabeth Taylor',
      clientPhone: '+1 (555) 017-8811',
      clientEmail: 'liz@taylor.com',
      formulas: [
        {
          date: '2026-05-25',
          serviceName: 'Balayage Transformation',
          text: 'Powder Lightener: 30g Clay Lightener + 60g 20 Vol. Glaze/Toner: 9GI + 9V Shades EQ, processed 20m.',
          stylistName: 'Marcus Vance'
        }
      ]
    }
  ]);

  // 5. Notification Simulator State
  const [activeNotification, setActiveNotification] = useState<{ type: 'sms' | 'email'; title: string; body: string } | null>(null);
  const [notificationSettings, setNotificationSettings] = useState({
    t48Enabled: true,
    t2Enabled: true
  });

  // 6. Availability Matcher Engine
  const getAvailableSlots = (date: string, stylistId: string, serviceDuration: number): string[] => {
    const stylist = stylists.find(st => st.id === stylistId);
    if (!stylist) return [];

    const startMinutes = timeToMinutes(stylist.workingHours.start);
    const endMinutes = timeToMinutes(stylist.workingHours.end);
    
    // Fetch bookings on this date for this stylist
    const stylistBookings = bookings.filter(
      b => b.date === date && b.stylist.id === stylistId && b.status !== 'cancelled'
    );

    const slots: string[] = [];

    // Generate potential slots every 15 minutes
    for (let time = startMinutes; time + serviceDuration <= endMinutes; time += 15) {
      const slotStart = time;
      const slotEnd = time + serviceDuration;

      // 1. Check overlaps with working hours (already bounds checked by loop condition)
      
      // 2. Check overlaps with lunch breaks
      let overlapsBreak = false;
      for (const brk of stylist.breaks) {
        const breakStart = timeToMinutes(brk.start);
        const breakEnd = timeToMinutes(brk.end);
        // Overlaps if slotStart < breakEnd && slotEnd > breakStart
        if (slotStart < breakEnd && slotEnd > breakStart) {
          overlapsBreak = true;
          break;
        }
      }
      if (overlapsBreak) continue;

      // 3. Check overlaps with existing bookings, including the stylist's buffer
      let overlapsBooking = false;
      for (const booking of stylistBookings) {
        const bookStart = timeToMinutes(booking.time);
        const bookEnd = timeToMinutes(booking.endTime);
        const bookEndWithBuffer = bookEnd + stylist.buffer;
        
        // A new booking slot [S, E] overlaps with an existing booking [B_S, B_E]
        // taking buffers into account:
        // - We cannot start inside the existing booking + buffer: slotStart < bookEndWithBuffer
        // - We cannot end after the existing booking starts if we overlap it: slotEnd > bookStart
        // But wait! Is there a buffer needed before the existing booking?
        // Yes, if our slot ends at slotEnd, and we need our buffer, then slotEnd + stylist.buffer > bookStart.
        // So the effective occupied block is [bookStart - stylist.buffer, bookEnd + stylist.buffer]
        const occupiedStart = bookStart - stylist.buffer;
        const occupiedEnd = bookEnd + stylist.buffer;

        if (slotStart < occupiedEnd && slotEnd > occupiedStart) {
          overlapsBooking = true;
          break;
        }
      }
      
      if (!overlapsBooking) {
        slots.push(minutesToTime(slotStart));
      }
    }

    return slots;
  };

  // 7. Add Booking
  const addBooking = (bookingData: Omit<Booking, 'id' | 'endTime' | 'remindersSent'>): Booking => {
    const id = 'b' + (bookings.length + 1);
    
    // Calculate End Time
    const startMins = timeToMinutes(bookingData.time);
    const endMins = startMins + bookingData.service.duration;
    const endTime = minutesToTime(endMins);

    const newBooking: Booking = {
      ...bookingData,
      id,
      endTime,
      remindersSent: { t48: false, t2: false }
    };

    setBookings(prev => [newBooking, ...prev]);

    // Automatically simulate immediate confirmation email
    setTimeout(() => {
      triggerSimulatedNotification(
        'email',
        'Appointment Confirmed! 🌟',
        `Hi ${bookingData.clientName}, your appointment with ${bookingData.stylist.name} for a ${bookingData.service.name} is confirmed on ${bookingData.date} at ${bookingData.time}. Deposit of $${bookingData.depositPaid} received.`
      );
    }, 1000);

    return newBooking;
  };

  // 8. Update Booking Status
  const updateBookingStatus = (id: string, status: 'confirmed' | 'checked_out' | 'cancelled') => {
    setBookings(prev =>
      prev.map(b => (b.id === id ? { ...b, status } : b))
    );
  };

  // 9. Update Booking Formula
  const updateBookingFormula = (id: string, formula: string) => {
    setBookings(prev =>
      prev.map(b => {
        if (b.id === id) {
          // Log in CRM historical record as well
          logClientFormula(b.clientName, b.service.name, formula, b.stylist.name);
          return { ...b, formula };
        }
        return b;
      })
    );
  };

  // 10. Reschedule Booking (with active availability conflict checking)
  const rescheduleBooking = (id: string, date: string, time: string): boolean => {
    const booking = bookings.find(b => b.id === id);
    if (!booking) return false;

    // Check if slot is available
    const availableSlots = getAvailableSlots(date, booking.stylist.id, booking.service.duration);
    
    // Allow rescheduling to the SAME slot or check if it's in the available list
    const isCurrentSlot = booking.date === date && booking.time === time;
    if (!isCurrentSlot && !availableSlots.includes(time)) {
      return false; // Time conflict
    }

    const startMins = timeToMinutes(time);
    const endMins = startMins + booking.service.duration;
    const endTime = minutesToTime(endMins);

    setBookings(prev =>
      prev.map(b => (b.id === id ? { ...b, date, time, endTime } : b))
    );

    // Simulate SMS notification for rescheduling
    triggerSimulatedNotification(
      'sms',
      'Salon Booking Rescheduled 📅',
      `Your appointment for ${booking.service.name} has been moved to ${date} at ${time}. We look forward to seeing you!`
    );

    return true;
  };

  // 11. Log Client Formula to CRM
  const logClientFormula = (clientName: string, serviceName: string, formulaText: string, stylistName: string) => {
    setClientFormulas(prev => {
      const clientIndex = prev.findIndex(
        c => c.clientName.toLowerCase() === clientName.toLowerCase()
      );

      const newFormulaEntry = {
        date: new Date().toISOString().split('T')[0],
        serviceName,
        text: formulaText,
        stylistName
      };

      if (clientIndex !== -1) {
        // Client exists, check if formula already exists for today/service (avoid duplicates)
        const clientRecord = prev[clientIndex];
        const isDuplicate = clientRecord.formulas.some(
          f => f.date === newFormulaEntry.date && f.serviceName === serviceName && f.text === formulaText
        );
        if (isDuplicate) return prev;

        const updatedRecord = {
          ...clientRecord,
          formulas: [newFormulaEntry, ...clientRecord.formulas]
        };
        const newRecords = [...prev];
        newRecords[clientIndex] = updatedRecord;
        return newRecords;
      } else {
        // Create new client record
        const newRecord: ClientFormulaRecord = {
          clientName,
          clientPhone: '+1 (555) 000-0000',
          clientEmail: `${clientName.toLowerCase().replace(/\s+/g, '')}@example.com`,
          formulas: [newFormulaEntry]
        };
        return [...prev, newRecord];
      }
    });
  };

  // 12. Trigger Simulated Toast Notifications
  const triggerSimulatedNotification = (type: 'sms' | 'email', title: string, body: string) => {
    setActiveNotification({ type, title, body });
  };

  const clearActiveNotification = () => {
    setActiveNotification(null);
  };

  return (
    <SalonContext.Provider
      value={{
        services,
        stylists,
        bookings,
        clientFormulas,
        activeNotification,
        notificationSettings,
        setNotificationSettings,
        getAvailableSlots,
        addBooking,
        updateBookingStatus,
        updateBookingFormula,
        rescheduleBooking,
        logClientFormula,
        triggerSimulatedNotification,
        clearActiveNotification
      }}
    >
      {children}
    </SalonContext.Provider>
  );
};

export const useSalon = () => {
  const context = useContext(SalonContext);
  if (context === undefined) {
    throw new Error('useSalon must be used within a SalonProvider');
  }
  return context;
};
