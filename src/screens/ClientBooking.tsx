import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, TextInput, Image } from 'react-native';
import { Theme } from '../styles/theme';
import { useSalon, Service, Stylist } from '../context/SalonContext';
import { Button } from '../components/Button';

export const ClientBooking: React.FC = () => {
  const { services, stylists, getAvailableSlots, addBooking } = useSalon();
  
  // State
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedStylist, setSelectedStylist] = useState<Stylist | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('2026-05-25');
  const [selectedTime, setSelectedTime] = useState<string>('');
  
  // Customer & Payment Form
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [ccNumber, setCcNumber] = useState('');
  const [ccExpiry, setCcExpiry] = useState('');
  const [ccCvv, setCcCvv] = useState('');
  
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'hair' | 'color' | 'nails' | 'spa' | 'makeup'>('all');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedBooking, setCompletedBooking] = useState<any>(null);

  // Generate next 7 days for slot selection
  const getNext7Days = () => {
    const dates = [];
    const baseDate = new Date(2026, 4, 25); // May 25, 2026
    const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    for (let i = 0; i < 7; i++) {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() + i);
      const year = d.getFullYear();
      const month = (d.getMonth() + 1).toString().padStart(2, '0');
      const day = d.getDate().toString().padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;
      
      dates.push({
        fullDate: dateStr,
        dayNum: d.getDate(),
        dayName: daysOfWeek[d.getDay()],
        monthName: months[d.getMonth()]
      });
    }
    return dates;
  };

  const next7Days = getNext7Days();

  // Price calculation helper
  const calculatePrice = () => {
    if (!selectedService) return { base: 0, markup: 0, total: 0, deposit: 0 };
    const base = selectedService.price;
    const multiplier = selectedStylist ? selectedStylist.markup : 1.0;
    const total = Math.round(base * multiplier);
    const deposit = Math.round(total * 0.20); // 20% Deposit
    const markup = total - base;
    return { base, markup, total, deposit };
  };

  const priceDetails = calculatePrice();

  // Reset Booking Wizard
  const resetBooking = () => {
    setSelectedService(null);
    setSelectedStylist(null);
    setSelectedDate('2026-05-25');
    setSelectedTime('');
    setClientName('');
    setClientPhone('');
    setClientEmail('');
    setNotes('');
    setCcNumber('');
    setCcExpiry('');
    setCcCvv('');
    setStep(1);
    setCompletedBooking(null);
  };

  // Submit Booking
  const handleSubmitBooking = () => {
    if (!clientName || !clientPhone || !clientEmail || !selectedService || !selectedStylist || !selectedTime) {
      alert('Please fill out all fields.');
      return;
    }

    setIsSubmitting(true);
    
    setTimeout(() => {
      const newBooking = addBooking({
        clientName,
        clientPhone,
        clientEmail,
        service: selectedService,
        stylist: selectedStylist,
        date: selectedDate,
        time: selectedTime,
        depositPaid: priceDetails.deposit,
        totalAmount: priceDetails.total,
        notes,
        status: 'confirmed'
      });

      setCompletedBooking(newBooking);
      setIsSubmitting(false);
      setStep(5);
    }, 1500);
  };

  // Filter services
  const filteredServices = services.filter(
    s => categoryFilter === 'all' || s.category === categoryFilter
  );

  return (
    <View style={styles.container}>
      {/* Wizard Progress Bar (Only show if not success screen) */}
      {step < 5 && (
        <View style={styles.wizardProgress}>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${((step - 1) / 3) * 100}%` }]} />
          </View>
          <View style={styles.stepsRow}>
            {[1, 2, 3, 4].map((num) => (
              <Pressable
                key={num}
                disabled={num > step && !completedBooking}
                onPress={() => setStep(num as any)}
                style={[
                  styles.stepDot,
                  step === num && styles.stepDotActive,
                  step > num && styles.stepDotCompleted
                ]}
              >
                <Text style={[styles.stepDotText, step >= num && styles.stepDotTextActive]}>
                  {num}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {/* Screen Title */}
      {step < 5 && (
        <Text style={styles.stepTitle}>
          {step === 1 && 'Select Service'}
          {step === 2 && 'Select Stylist'}
          {step === 3 && 'Choose Date & Time'}
          {step === 4 && 'Secure Checkout'}
        </Text>
      )}

      {/* Content Wizard */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* STEP 1: SERVICE SELECTION */}
        {step === 1 && (
          <View style={styles.stepContainer}>
            {/* Category Pills */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoriesScroll}>
              {(['all', 'hair', 'color', 'nails', 'spa', 'makeup'] as const).map((cat) => (
                <Pressable
                  key={cat}
                  onPress={() => setCategoryFilter(cat)}
                  style={[styles.categoryPill, categoryFilter === cat && styles.categoryPillActive]}
                >
                  <Text style={[styles.categoryPillText, categoryFilter === cat && styles.categoryPillTextActive]}>
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {/* Service Lists */}
            {filteredServices.map((service) => {
              const isSelected = selectedService?.id === service.id;
              
              // Category Color Border
              const catTheme = Theme.colors.categories[service.category] || { border: Theme.colors.border };

              return (
                <Pressable
                  key={service.id}
                  onPress={() => setSelectedService(service)}
                  style={[
                    styles.card,
                    isSelected && styles.cardSelected,
                    { borderLeftColor: catTheme.text, borderLeftWidth: 4 }
                  ]}
                >
                  <View style={styles.cardHeader}>
                    <Text style={styles.serviceName}>{service.name}</Text>
                    <Text style={styles.servicePrice}>${service.price}</Text>
                  </View>
                  <Text style={styles.serviceDesc}>{service.description}</Text>
                  
                  <View style={styles.cardFooter}>
                    <Text style={styles.serviceDuration}>⏱ {service.duration} mins</Text>
                    <View style={[styles.smallBadge, { backgroundColor: catTheme.bg, borderColor: catTheme.border }]}>
                      <Text style={{ color: catTheme.text, fontSize: 10, fontWeight: '700' }}>
                        {service.category.toUpperCase()}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}

            <Button
              title="Continue"
              disabled={!selectedService}
              onPress={() => setStep(2)}
              style={styles.stepButton}
            />
          </View>
        )}

        {/* STEP 2: STYLIST SELECTION */}
        {step === 2 && (
          <View style={styles.stepContainer}>
            {stylists.map((stylist) => {
              const isSelected = selectedStylist?.id === stylist.id;
              return (
                <Pressable
                  key={stylist.id}
                  onPress={() => setSelectedStylist(stylist)}
                  style={[styles.card, isSelected && styles.cardSelected]}
                >
                  <View style={styles.stylistRow}>
                    <Text style={styles.stylistAvatar}>{stylist.avatar}</Text>
                    <View style={styles.stylistMeta}>
                      <View style={styles.stylistTitleRow}>
                        <Text style={styles.stylistName}>{stylist.name}</Text>
                        <View style={[
                          styles.tierBadge,
                          stylist.tier === 'master' && styles.masterBadge,
                          stylist.tier === 'senior' && styles.seniorBadge
                        ]}>
                          <Text style={styles.tierBadgeText}>
                            {stylist.tier.toUpperCase()}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.specialtiesText}>
                        {stylist.specialties.join(' • ')}
                      </Text>
                      <Text style={styles.ratingText}>⭐️ {stylist.rating} (Customer reviews)</Text>
                    </View>
                  </View>

                  <View style={styles.stylistFooter}>
                    <Text style={styles.pricingTierInfo}>
                      {stylist.tier === 'master' && '✦ Master level Pricing (+25% Markup)'}
                      {stylist.tier === 'senior' && '✦ Senior level Pricing (+10% Markup)'}
                      {stylist.tier === 'junior' && '✦ Standard Pricing (No Markup)'}
                    </Text>
                    <Text style={styles.bufferText}>⏱ {stylist.buffer} min break buffer</Text>
                  </View>
                </Pressable>
              );
            })}

            <View style={styles.dualButtons}>
              <Button
                title="Back"
                variant="outline"
                onPress={() => setStep(1)}
                style={styles.backButton}
              />
              <Button
                title="Continue"
                disabled={!selectedStylist}
                onPress={() => setStep(3)}
                style={styles.forwardButton}
              />
            </View>
          </View>
        )}

        {/* STEP 3: DATE & TIME SELECTOR */}
        {step === 3 && (
          <View style={styles.stepContainer}>
            {/* Week date row */}
            <Text style={styles.sectionLabel}>Select Date</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.daysScroll}>
              {next7Days.map((item) => {
                const isSelected = selectedDate === item.fullDate;
                return (
                  <Pressable
                    key={item.fullDate}
                    onPress={() => {
                      setSelectedDate(item.fullDate);
                      setSelectedTime(''); // reset slot
                    }}
                    style={[styles.dayCard, isSelected && styles.dayCardActive]}
                  >
                    <Text style={[styles.dayName, isSelected && styles.dayTextActive]}>{item.dayName}</Text>
                    <Text style={[styles.dayNum, isSelected && styles.dayTextActive]}>{item.dayNum}</Text>
                    <Text style={[styles.monthName, isSelected && styles.dayTextActive]}>{item.monthName}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={[styles.sectionLabel, { marginTop: 24 }]}>
              Available Slots for {selectedStylist?.name}
            </Text>
            
            {/* Load dynamic slots */}
            {selectedStylist && selectedService && (
              <View>
                {(() => {
                  const slots = getAvailableSlots(selectedDate, selectedStylist.id, selectedService.duration);
                  
                  if (slots.length === 0) {
                    return (
                      <View style={styles.noSlotsCard}>
                        <Text style={styles.noSlotsText}>⚠️ No available bookings slots left for this date.</Text>
                        <Text style={styles.noSlotsSub}>Please select another stylist or choose a different day above.</Text>
                      </View>
                    );
                  }

                  return (
                    <View style={styles.slotsGrid}>
                      {slots.map((slot) => {
                        const isSelected = selectedTime === slot;
                        return (
                          <Pressable
                            key={slot}
                            onPress={() => setSelectedTime(slot)}
                            style={[styles.slotItem, isSelected && styles.slotItemActive]}
                          >
                            <Text style={[styles.slotText, isSelected && styles.slotTextActive]}>
                              {slot}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  );
                })()}
              </View>
            )}

            <View style={styles.dualButtons}>
              <Button
                title="Back"
                variant="outline"
                onPress={() => setStep(2)}
                style={styles.backButton}
              />
              <Button
                title="Continue"
                disabled={!selectedTime}
                onPress={() => setStep(4)}
                style={styles.forwardButton}
              />
            </View>
          </View>
        )}

        {/* STEP 4: SECURE CHECKOUT */}
        {step === 4 && selectedService && selectedStylist && (
          <View style={styles.stepContainer}>
            {/* Appointment Summary Box */}
            <View style={styles.summaryBox}>
              <Text style={styles.summaryTitle}>Appointment Summary</Text>
              
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLeft}>Service</Text>
                <Text style={styles.summaryRight}>{selectedService.name}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLeft}>Stylist</Text>
                <Text style={styles.summaryRight}>{selectedStylist.name} ({selectedStylist.tier})</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLeft}>Time Slot</Text>
                <Text style={styles.summaryRightGold}>
                  {selectedDate} @ {selectedTime}
                </Text>
              </View>
              
              <View style={styles.divider} />
              
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLeft}>Base Service Price</Text>
                <Text style={styles.summaryRight}>${priceDetails.base}</Text>
              </View>
              {priceDetails.markup > 0 && (
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLeft}>Stylist Markup</Text>
                  <Text style={styles.summaryRight}>+${priceDetails.markup}</Text>
                </View>
              )}
              
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total Estimated Price</Text>
                <Text style={styles.totalValue}>${priceDetails.total}</Text>
              </View>

              {/* Deposit Split */}
              <View style={styles.depositBox}>
                <View style={styles.depositRow}>
                  <Text style={styles.depositLabel}>20% Deposit Due Now</Text>
                  <Text style={styles.depositValue}>${priceDetails.deposit}</Text>
                </View>
                <View style={styles.depositRow}>
                  <Text style={styles.depositSubLabel}>Balance Due at Salon</Text>
                  <Text style={styles.depositSubValue}>${priceDetails.total - priceDetails.deposit}</Text>
                </View>
              </View>
            </View>

            {/* Customer Details Form */}
            <Text style={styles.formSectionTitle}>Client Details</Text>
            
            <View style={styles.formGroup}>
              <Text style={styles.inputLabel}>Full Name *</Text>
              <TextInput
                placeholder="Sofia Coppola"
                placeholderTextColor="#666"
                value={clientName}
                onChangeText={setClientName}
                style={styles.textInput}
              />
            </View>

            <View style={styles.formRow}>
              <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
                <Text style={styles.inputLabel}>Phone *</Text>
                <TextInput
                  placeholder="+1 (555) 000-0000"
                  placeholderTextColor="#666"
                  keyboardType="phone-pad"
                  value={clientPhone}
                  onChangeText={setClientPhone}
                  style={styles.textInput}
                />
              </View>
              <View style={[styles.formGroup, { flex: 1, marginLeft: 8 }]}>
                <Text style={styles.inputLabel}>Email *</Text>
                <TextInput
                  placeholder="sofia@coppola.com"
                  placeholderTextColor="#666"
                  keyboardType="email-address"
                  value={clientEmail}
                  onChangeText={setClientEmail}
                  style={styles.textInput}
                />
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.inputLabel}>Special Instructions or Hair Notes</Text>
              <TextInput
                placeholder="Mention color preferences, allergies, or any details..."
                placeholderTextColor="#666"
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={3}
                style={[styles.textInput, { height: 80, paddingTop: 10 }]}
              />
            </View>

            {/* Credit Card Details */}
            <Text style={styles.formSectionTitle}>Secure Card Hold / Deposit</Text>
            <Text style={styles.cardSubText}>A 20% partial deposit is required to lock this slot. Cancellation fees apply within 24 hours.</Text>

            <View style={styles.formGroup}>
              <Text style={styles.inputLabel}>Card Number</Text>
              <TextInput
                placeholder="4111 •••• •••• 1111"
                placeholderTextColor="#666"
                keyboardType="number-pad"
                value={ccNumber}
                onChangeText={setCcNumber}
                style={styles.textInput}
              />
            </View>

            <View style={styles.formRow}>
              <View style={[styles.formGroup, { flex: 2, marginRight: 8 }]}>
                <Text style={styles.inputLabel}>Expiry Date</Text>
                <TextInput
                  placeholder="MM/YY"
                  placeholderTextColor="#666"
                  value={ccExpiry}
                  onChangeText={setCcExpiry}
                  style={styles.textInput}
                />
              </View>
              <View style={[styles.formGroup, { flex: 1, marginLeft: 8 }]}>
                <Text style={styles.inputLabel}>CVV</Text>
                <TextInput
                  placeholder="123"
                  placeholderTextColor="#666"
                  keyboardType="number-pad"
                  secureTextEntry
                  value={ccCvv}
                  onChangeText={setCcCvv}
                  style={styles.textInput}
                />
              </View>
            </View>

            <View style={styles.dualButtons}>
              <Button
                title="Back"
                variant="outline"
                disabled={isSubmitting}
                onPress={() => setStep(3)}
                style={styles.backButton}
              />
              <Button
                title="Book Appointment"
                loading={isSubmitting}
                disabled={!clientName || !clientPhone || !clientEmail}
                onPress={handleSubmitBooking}
                style={styles.forwardButton}
              />
            </View>
          </View>
        )}

        {/* STEP 5: SUCCESS BLOCK */}
        {step === 5 && completedBooking && (
          <View style={styles.successContainer}>
            <View style={styles.successIconOuter}>
              <View style={styles.successIconInner}>
                <Text style={styles.successCheck}>✓</Text>
              </View>
            </View>

            <Text style={styles.successHeadline}>Booking Confirmed!</Text>
            <Text style={styles.successSub}>Thank you, {completedBooking.clientName}. Your slot has been fully registered.</Text>

            <View style={styles.confirmReceipt}>
              <Text style={styles.receiptTitle}>Your Appointment</Text>
              <View style={styles.receiptItem}>
                <Text style={styles.receiptLabel}>Service:</Text>
                <Text style={styles.receiptValue}>{completedBooking.service.name}</Text>
              </View>
              <View style={styles.receiptItem}>
                <Text style={styles.receiptLabel}>Stylist:</Text>
                <Text style={styles.receiptValue}>{completedBooking.stylist.name} ({completedBooking.stylist.tier})</Text>
              </View>
              <View style={styles.receiptItem}>
                <Text style={styles.receiptLabel}>Time:</Text>
                <Text style={styles.receiptValueGold}>{completedBooking.date} @ {completedBooking.time}</Text>
              </View>
              <View style={styles.receiptItem}>
                <Text style={styles.receiptLabel}>Deposit:</Text>
                <Text style={styles.receiptValue}>${completedBooking.depositPaid} (Paid via Visa)</Text>
              </View>
            </View>

            <View style={styles.notificationAlertBox}>
              <Text style={styles.notiBoxEmoji}>🔔</Text>
              <View style={styles.notiBoxText}>
                <Text style={styles.notiBoxTitle}>Auto Reminders Scheduled</Text>
                <Text style={styles.notiBoxDesc}>
                  We will send you an email at T-48 hours and a 1-click SMS confirmation trigger at T-2 hours to prevent no-shows.
                </Text>
              </View>
            </View>

            <Button
              title="Add to Google/Apple Calendar"
              variant="outline"
              onPress={() => alert('Calendar Invite generated and added to device calendar!')}
              style={{ width: '100%', marginBottom: 12 }}
            />

            <Button
              title="Schedule Another Visit"
              onPress={resetBooking}
              style={{ width: '100%' }}
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.bg
  },
  wizardProgress: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8,
    position: 'relative'
  },
  progressTrack: {
    height: 3,
    backgroundColor: Theme.colors.border,
    borderRadius: 99,
    position: 'absolute',
    left: 48,
    right: 48,
    top: 30,
    zIndex: 1
  },
  progressFill: {
    height: '100%',
    backgroundColor: Theme.colors.accent,
    borderRadius: 99
  },
  stepsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 2
  },
  stepDot: {
    width: 32,
    height: 32,
    borderRadius: 99,
    backgroundColor: Theme.colors.card,
    borderColor: Theme.colors.border,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepDotActive: {
    borderColor: Theme.colors.accent,
    backgroundColor: Theme.colors.card
  },
  stepDotCompleted: {
    backgroundColor: Theme.colors.accent,
    borderColor: Theme.colors.accent
  },
  stepDotText: {
    color: Theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: '700'
  },
  stepDotTextActive: {
    color: '#0F0F11'
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Theme.colors.textPrimary,
    paddingHorizontal: 20,
    paddingTop: 10,
    letterSpacing: 0.5
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 80
  },
  stepContainer: {
    width: '100%'
  },
  categoriesScroll: {
    marginBottom: 16,
    flexDirection: 'row'
  },
  categoryPill: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 99,
    backgroundColor: Theme.colors.card,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    marginRight: 8,
    height: 36
  },
  categoryPillActive: {
    backgroundColor: Theme.colors.accent,
    borderColor: Theme.colors.accent
  },
  categoryPillText: {
    color: Theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: '600'
  },
  categoryPillTextActive: {
    color: '#0F0F11',
    fontWeight: '700'
  },
  card: {
    backgroundColor: Theme.colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 16,
    marginBottom: 12
  },
  cardSelected: {
    borderColor: Theme.colors.accent,
    backgroundColor: Theme.colors.cardSelected,
    borderWidth: 2
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6
  },
  serviceName: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.textPrimary
  },
  servicePrice: {
    fontSize: 16,
    fontWeight: '800',
    color: Theme.colors.accent
  },
  serviceDesc: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    lineHeight: 18,
    marginBottom: 12
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  serviceDuration: {
    fontSize: 11,
    color: Theme.colors.textSecondary
  },
  smallBadge: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2
  },
  stepButton: {
    marginTop: 16,
    width: '100%'
  },

  // Stylists styles
  stylistRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  stylistAvatar: {
    fontSize: 36,
    marginRight: 16
  },
  stylistMeta: {
    flex: 1
  },
  stylistTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4
  },
  stylistName: {
    fontSize: 16,
    fontWeight: '700',
    color: Theme.colors.textPrimary
  },
  tierBadge: {
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
    backgroundColor: '#3E3E42'
  },
  masterBadge: {
    backgroundColor: 'rgba(212, 175, 55, 0.15)',
    borderColor: Theme.colors.accent,
    borderWidth: 1
  },
  seniorBadge: {
    backgroundColor: 'rgba(251, 146, 60, 0.15)',
    borderColor: '#FB923C',
    borderWidth: 1
  },
  tierBadgeText: {
    fontSize: 8,
    fontWeight: '700',
    color: Theme.colors.textPrimary
  },
  specialtiesText: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    marginBottom: 2
  },
  ratingText: {
    fontSize: 11,
    color: Theme.colors.accent
  },
  stylistFooter: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    paddingTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  pricingTierInfo: {
    fontSize: 10,
    color: Theme.colors.accent,
    fontWeight: '500'
  },
  bufferText: {
    fontSize: 10,
    color: Theme.colors.textSecondary
  },
  dualButtons: {
    flexDirection: 'row',
    marginTop: 20,
    gap: 12
  },
  backButton: {
    flex: 1
  },
  forwardButton: {
    flex: 2
  },

  // Date and slots styles
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 10
  },
  daysScroll: {
    flexDirection: 'row',
    marginBottom: 10
  },
  dayCard: {
    width: 60,
    height: 75,
    borderRadius: 12,
    backgroundColor: Theme.colors.card,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10
  },
  dayCardActive: {
    backgroundColor: Theme.colors.accent,
    borderColor: Theme.colors.accent
  },
  dayName: {
    fontSize: 10,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
    marginBottom: 2
  },
  dayNum: {
    fontSize: 18,
    fontWeight: '800',
    color: Theme.colors.textPrimary,
    marginBottom: 2
  },
  monthName: {
    fontSize: 9,
    color: Theme.colors.textSecondary
  },
  dayTextActive: {
    color: '#0F0F11'
  },
  noSlotsCard: {
    backgroundColor: 'rgba(239, 68, 68, 0.05)',
    borderColor: 'rgba(239, 68, 68, 0.2)',
    borderWidth: 1,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginTop: 10
  },
  noSlotsText: {
    color: Theme.colors.error,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4
  },
  noSlotsSub: {
    color: Theme.colors.textSecondary,
    fontSize: 12,
    textAlign: 'center'
  },
  slotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 8
  },
  slotItem: {
    width: '22%',
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: Theme.colors.card,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center'
  },
  slotItemActive: {
    backgroundColor: Theme.colors.accent,
    borderColor: Theme.colors.accent
  },
  slotText: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.textPrimary
  },
  slotTextActive: {
    color: '#0F0F11'
  },

  // Checkout styles
  summaryBox: {
    backgroundColor: Theme.colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 16,
    marginBottom: 24
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    marginBottom: 14
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8
  },
  summaryLeft: {
    fontSize: 12,
    color: Theme.colors.textSecondary
  },
  summaryRight: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.textPrimary
  },
  summaryRightGold: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.accent
  },
  divider: {
    height: 1,
    backgroundColor: Theme.colors.border,
    marginVertical: 12
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 16
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.textPrimary
  },
  totalValue: {
    fontSize: 20,
    fontWeight: '900',
    color: Theme.colors.accent
  },
  depositBox: {
    backgroundColor: 'rgba(212, 175, 55, 0.08)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.2)',
    padding: 12
  },
  depositRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4
  },
  depositLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.textPrimary
  },
  depositValue: {
    fontSize: 15,
    fontWeight: '800',
    color: Theme.colors.accent
  },
  depositSubLabel: {
    fontSize: 10,
    color: Theme.colors.textSecondary
  },
  depositSubValue: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    fontWeight: '600'
  },
  formSectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Theme.colors.textPrimary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
    marginTop: 8
  },
  cardSubText: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    lineHeight: 16,
    marginBottom: 16
  },
  formGroup: {
    marginBottom: 16
  },
  formRow: {
    flexDirection: 'row'
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
    marginBottom: 6
  },
  textInput: {
    backgroundColor: Theme.colors.card,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 10,
    padding: 12,
    color: Theme.colors.textPrimary,
    fontSize: 13,
    fontFamily: Theme.fonts.sans
  },

  // Success styles
  successContainer: {
    alignItems: 'center',
    paddingVertical: 20
  },
  successIconOuter: {
    width: 72,
    height: 72,
    borderRadius: 99,
    backgroundColor: 'rgba(74, 222, 128, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16
  },
  successIconInner: {
    width: 48,
    height: 48,
    borderRadius: 99,
    backgroundColor: Theme.colors.success,
    alignItems: 'center',
    justifyContent: 'center'
  },
  successCheck: {
    color: '#0F0F11',
    fontSize: 24,
    fontWeight: '900'
  },
  successHeadline: {
    fontSize: 22,
    fontWeight: '800',
    color: Theme.colors.textPrimary,
    marginBottom: 6,
    textAlign: 'center'
  },
  successSub: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 24,
    paddingHorizontal: 20
  },
  confirmReceipt: {
    backgroundColor: Theme.colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 18,
    width: '100%',
    marginBottom: 20
  },
  receiptTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Theme.colors.textPrimary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
    textAlign: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
    paddingBottom: 8
  },
  receiptItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8
  },
  receiptLabel: {
    fontSize: 12,
    color: Theme.colors.textSecondary
  },
  receiptValue: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.textPrimary
  },
  receiptValueGold: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.accent
  },
  notificationAlertBox: {
    backgroundColor: 'rgba(96, 165, 250, 0.08)',
    borderColor: 'rgba(96, 165, 250, 0.2)',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    width: '100%',
    marginBottom: 24
  },
  notiBoxEmoji: {
    fontSize: 18,
    marginRight: 10,
    marginTop: 2
  },
  notiBoxText: {
    flex: 1
  },
  notiBoxTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    marginBottom: 2
  },
  notiBoxDesc: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    lineHeight: 15
  }
});
