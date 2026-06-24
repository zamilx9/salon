import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, TextInput, Modal } from 'react-native';
import { Theme } from '../styles/theme';
import { useSalon, Booking, Stylist } from '../context/SalonContext';
import { Button } from '../components/Button';

export const AdminDashboard: React.FC = () => {
  const {
    bookings,
    stylists,
    clientFormulas,
    getAvailableSlots,
    addBooking,
    updateBookingStatus,
    updateBookingFormula,
    rescheduleBooking,
    logClientFormula,
    triggerSimulatedNotification,
    notificationSettings,
    setNotificationSettings
  } = useSalon();

  // Admin Sub-tabs
  type AdminTab = 'calendar' | 'staff' | 'crm' | 'notifications' | 'pos';
  const [activeTab, setActiveTab] = useState<AdminTab>('calendar');

  // Active Date Filter (today)
  const [adminDate, setAdminDate] = useState<string>('2026-05-25');
  
  // Selected Stylist for Schedule Column
  const [selectedStylistId, setSelectedStylistId] = useState<string>('st1');

  // Modals / Selection States
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState('2026-05-25');
  const [rescheduleTime, setRescheduleTime] = useState('');
  
  // Formulas
  const [formulaText, setFormulaText] = useState('');

  // POS State
  const [posBooking, setPosBooking] = useState<Booking | null>(null);
  const [tipPercent, setTipPercent] = useState<number>(20);
  const [customTip, setCustomTip] = useState<string>('');
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [showRebookPrompt, setShowRebookPrompt] = useState(false);
  const [rebookSuccess, setRebookSuccess] = useState(false);

  // CRM Search
  const [crmSearch, setCrmSearch] = useState('');

  // Edit Stylist State
  const [editingStylist, setEditingStylist] = useState<Stylist | null>(null);
  const [stylistStartHour, setStylistStartHour] = useState('');
  const [stylistEndHour, setStylistEndHour] = useState('');
  const [stylistBuffer, setStylistBuffer] = useState('');

  // Helper: Get bookings for a stylist on filtered date
  const getBookingsForStylist = (stylistId: string) => {
    return bookings
      .filter(b => b.date === adminDate && b.stylist.id === stylistId)
      .sort((a, b) => a.time.localeCompare(b.time));
  };

  // Reschedule Action
  const handleReschedule = () => {
    if (!selectedBooking || !rescheduleTime) return;
    
    const success = rescheduleBooking(selectedBooking.id, rescheduleDate, rescheduleTime);
    if (success) {
      alert('Rescheduled successfully!');
      setIsRescheduling(false);
      setSelectedBooking(null);
    } else {
      alert('Time conflict! Slot overlaps with existing bookings or stylist break.');
    }
  };

  // Submit Formula Log
  const handleSaveFormula = () => {
    if (!selectedBooking || !formulaText) return;
    updateBookingFormula(selectedBooking.id, formulaText);
    alert('Chemical formula logged to client CRM card!');
    setSelectedBooking(null);
    setFormulaText('');
  };

  // POS tip calculations
  const getPosTotals = () => {
    if (!posBooking) return { subtotal: 0, deposit: 0, tip: 0, final: 0 };
    const subtotal = posBooking.totalAmount;
    const deposit = posBooking.depositPaid;
    const tip = tipPercent === -1 ? (Number(customTip) || 0) : Math.round(subtotal * (tipPercent / 100));
    const final = subtotal + tip - deposit;
    return { subtotal, deposit, tip, final };
  };

  const posTotals = getPosTotals();

  // POS Checkout trigger
  const handlePosCheckout = () => {
    if (!posBooking) return;
    setIsCheckingOut(true);
    
    setTimeout(() => {
      // Mark booking status as checked_out
      updateBookingStatus(posBooking.id, 'checked_out');
      setIsCheckingOut(false);
      
      // Auto trigger client email invoice
      triggerSimulatedNotification(
        'email',
        'Your AURA Salon Invoice 🧾',
        `Hi ${posBooking.clientName}, thank you for visiting! Total charged: $${posTotals.subtotal} + $${posTotals.tip} tip. Receipt attached.`
      );

      // Prompt re-booking
      setShowRebookPrompt(true);
    }, 1500);
  };

  // POS Smart Re-booking (1-Click)
  // Schedules a visit in exactly 6 weeks at the same time and day
  const handleOneClickRebook = () => {
    if (!posBooking) return;
    
    // Calculate date 6 weeks in future (May 25, 2026 + 42 days)
    // 6 weeks from May 25 is July 6, 2026
    const futureDate = '2026-07-06';
    
    addBooking({
      clientName: posBooking.clientName,
      clientPhone: posBooking.clientPhone,
      clientEmail: posBooking.clientEmail,
      service: posBooking.service,
      stylist: posBooking.stylist,
      date: futureDate,
      time: posBooking.time,
      depositPaid: 0, // No deposit needed for loyal re-booking prompt!
      totalAmount: posBooking.totalAmount,
      notes: 'Smart re-booking generated from POS register.',
      status: 'confirmed'
    });

    setRebookSuccess(true);
    setTimeout(() => {
      setShowRebookPrompt(false);
      setRebookSuccess(false);
      setPosBooking(null);
    }, 2000);
  };

  // Staff Save Shifting
  const handleSaveStaffSettings = () => {
    if (!editingStylist) return;
    // Mutate the local memory of stylists in context
    editingStylist.workingHours.start = stylistStartHour;
    editingStylist.workingHours.end = stylistEndHour;
    editingStylist.buffer = Number(stylistBuffer) || 15;
    
    alert(`Shifts updated for ${editingStylist.name}!`);
    setEditingStylist(null);
  };

  return (
    <View style={styles.container}>
      {/* Top Admin Sub-tabs Scroll */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabBar}>
        <Pressable
          onPress={() => setActiveTab('calendar')}
          style={[styles.tabButton, activeTab === 'calendar' && styles.tabButtonActive]}
        >
          <Text style={[styles.tabButtonText, activeTab === 'calendar' && styles.tabButtonTextActive]}>
            📅 Schedule
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setActiveTab('pos')}
          style={[styles.tabButton, activeTab === 'pos' && styles.tabButtonActive]}
        >
          <Text style={[styles.tabButtonText, activeTab === 'pos' && styles.tabButtonTextActive]}>
            💵 POS Register
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setActiveTab('staff')}
          style={[styles.tabButton, activeTab === 'staff' && styles.tabButtonActive]}
        >
          <Text style={[styles.tabButtonText, activeTab === 'staff' && styles.tabButtonTextActive]}>
            💈 Stylist Shifts
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setActiveTab('crm')}
          style={[styles.tabButton, activeTab === 'crm' && styles.tabButtonActive]}
        >
          <Text style={[styles.tabButtonText, activeTab === 'crm' && styles.tabButtonTextActive]}>
            👥 CRM & Formulas
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setActiveTab('notifications')}
          style={[styles.tabButton, activeTab === 'notifications' && styles.tabButtonActive]}
        >
          <Text style={[styles.tabButtonText, activeTab === 'notifications' && styles.tabButtonTextActive]}>
            🔔 Notifications
          </Text>
        </Pressable>
      </ScrollView>

      {/* Main Admin Scroll Box */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* SUB-VIEW 1: CALENDAR VIEW */}
        {activeTab === 'calendar' && (
          <View>
            {/* Date filter row */}
            <View style={styles.calendarControlHeader}>
              <View style={styles.dateSelectorCapsule}>
                <Pressable
                  onPress={() => setAdminDate('2026-05-25')}
                  style={[styles.miniDatePill, adminDate === '2026-05-25' && styles.miniDatePillActive]}
                >
                  <Text style={[styles.miniDateText, adminDate === '2026-05-25' && styles.miniDateTextActive]}>
                    Today (May 25)
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setAdminDate('2026-05-26')}
                  style={[styles.miniDatePill, adminDate === '2026-05-26' && styles.miniDatePillActive]}
                >
                  <Text style={[styles.miniDateText, adminDate === '2026-05-26' && styles.miniDateTextActive]}>
                    Tomorrow (May 26)
                  </Text>
                </Pressable>
              </View>

              <Text style={styles.activeDayTag}>📅 {adminDate}</Text>
            </View>

            {/* Stylist Selector Columns for Mobile (Elena vs Marcus vs Sasha) */}
            <View style={styles.stylistFilterLane}>
              {stylists.map(st => (
                <Pressable
                  key={st.id}
                  onPress={() => setSelectedStylistId(st.id)}
                  style={[styles.stylistColumnTab, selectedStylistId === st.id && styles.stylistColumnTabActive]}
                >
                  <Text style={styles.stylistColumnAvatar}>{st.avatar}</Text>
                  <Text style={[styles.stylistColumnName, selectedStylistId === st.id && styles.stylistColumnNameActive]}>
                    {st.name.split(' ')[0]}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Active Schedule Lanes */}
            <View style={styles.scheduleLaneContainer}>
              {(() => {
                const activeStylist = stylists.find(s => s.id === selectedStylistId)!;
                const activeBookings = getBookingsForStylist(selectedStylistId);
                
                return (
                  <View style={styles.laneBox}>
                    <View style={styles.laneHeader}>
                      <Text style={styles.laneTitle}>{activeStylist.name}'s Schedule</Text>
                      <Text style={styles.laneHours}>⏱ Hours: {activeStylist.workingHours.start} - {activeStylist.workingHours.end}</Text>
                    </View>

                    {activeBookings.length === 0 ? (
                      <View style={styles.emptyLane}>
                        <Text style={styles.emptyLaneText}>No bookings scheduled today.</Text>
                      </View>
                    ) : (
                      activeBookings.map(booking => {
                        const catTheme = Theme.colors.categories[booking.service.category] || { bg: '#222', text: '#fff' };
                        const isCheckedOut = booking.status === 'checked_out';
                        const isCancelled = booking.status === 'cancelled';

                        return (
                          <Pressable
                            key={booking.id}
                            onPress={() => {
                              setSelectedBooking(booking);
                              setFormulaText(booking.formula || '');
                            }}
                            style={[
                              styles.bookingStrip,
                              { backgroundColor: catTheme.bg, borderLeftColor: catTheme.text },
                              isCheckedOut && styles.checkedOutStrip,
                              isCancelled && styles.cancelledStrip
                            ]}
                          >
                            <View style={styles.stripLeft}>
                              <Text style={styles.stripTime}>{booking.time} - {booking.endTime}</Text>
                              <Text style={styles.stripClient}>{booking.clientName}</Text>
                              <Text style={styles.stripService}>{booking.service.name}</Text>
                            </View>

                            <View style={styles.stripRight}>
                              <View style={[styles.statusBadge, isCheckedOut && styles.checkedOutBadge, isCancelled && styles.cancelledBadge]}>
                                <Text style={styles.statusText}>
                                  {booking.status.toUpperCase().replace('_', ' ')}
                                </Text>
                              </View>
                              <Text style={styles.stripDeposit}>Dep Paid: ${booking.depositPaid}</Text>
                            </View>
                          </Pressable>
                        );
                      })
                    )}
                  </View>
                );
              })()}
            </View>
          </View>
        )}

        {/* SUB-VIEW 2: POS REGISTER */}
        {activeTab === 'pos' && (
          <View>
            <Text style={styles.sectionLabel}>Select Appointment to Check Out</Text>
            
            {/* Show only today's CONFIRMED bookings */}
            {bookings.filter(b => b.date === adminDate && b.status === 'confirmed').length === 0 ? (
              <View style={styles.emptyLane}>
                <Text style={styles.emptyLaneText}>No active bookings require checkout today.</Text>
                <Text style={styles.emptyLaneSub}>Change date filter in Schedule tab or book a new client session.</Text>
              </View>
            ) : (
              bookings
                .filter(b => b.date === adminDate && b.status === 'confirmed')
                .map(booking => (
                  <Pressable
                    key={booking.id}
                    onPress={() => setPosBooking(booking)}
                    style={[styles.card, posBooking?.id === booking.id && styles.cardSelected]}
                  >
                    <View style={styles.cardHeader}>
                      <Text style={styles.serviceName}>{booking.clientName}</Text>
                      <Text style={styles.servicePrice}>${booking.totalAmount}</Text>
                    </View>
                    <Text style={styles.serviceDesc}>
                      {booking.service.name} with {booking.stylist.name} @ {booking.time}
                    </Text>
                    <Text style={styles.bufferText}>Deposit Paid: ${booking.depositPaid}</Text>
                  </Pressable>
                ))
            )}

            {/* Check out details box */}
            {posBooking && (
              <View style={styles.posBillingBox}>
                <Text style={styles.billingTitle}>Checkout invoice: {posBooking.clientName}</Text>
                
                <View style={styles.billingRow}>
                  <Text style={styles.billingLeft}>Base Service + Stylist Markup</Text>
                  <Text style={styles.billingRight}>${posTotals.subtotal}</Text>
                </View>
                <View style={styles.billingRow}>
                  <Text style={styles.billingLeft}>Deduct Paid Deposit</Text>
                  <Text style={styles.billingRightGold}>-${posTotals.deposit}</Text>
                </View>
                
                {/* Tip Selector */}
                <Text style={styles.billingSectionTitle}>Add Stylist Tip</Text>
                <View style={styles.tipGrid}>
                  {[15, 18, 20, 25].map(pct => (
                    <Pressable
                      key={pct}
                      onPress={() => {
                        setTipPercent(pct);
                        setCustomTip('');
                      }}
                      style={[styles.tipButton, tipPercent === pct && styles.tipButtonActive]}
                    >
                      <Text style={[styles.tipButtonText, tipPercent === pct && styles.tipButtonTextActive]}>
                        {pct}%
                      </Text>
                    </Pressable>
                  ))}
                  <Pressable
                    onPress={() => setTipPercent(-1)}
                    style={[styles.tipButton, tipPercent === -1 && styles.tipButtonActive]}
                  >
                    <Text style={[styles.tipButtonText, tipPercent === -1 && styles.tipButtonTextActive]}>
                      Custom
                    </Text>
                  </Pressable>
                </View>

                {tipPercent === -1 && (
                  <TextInput
                    placeholder="Enter tip amount ($)"
                    placeholderTextColor="#666"
                    keyboardType="number-pad"
                    value={customTip}
                    onChangeText={setCustomTip}
                    style={[styles.textInput, { marginTop: 10 }]}
                  />
                )}

                <View style={styles.divider} />

                <View style={styles.billingRow}>
                  <Text style={styles.billingLeft}>Selected Tip Amount</Text>
                  <Text style={styles.billingRight}>+${posTotals.tip}</Text>
                </View>
                
                <View style={styles.posTotalRow}>
                  <Text style={styles.posTotalLabel}>Final Amount to Charge</Text>
                  <Text style={styles.posTotalValue}>${posTotals.final}</Text>
                </View>

                <Button
                  title="Process Payment & Close Register"
                  loading={isCheckingOut}
                  onPress={handlePosCheckout}
                  style={{ marginTop: 14 }}
                />
              </View>
            )}
          </View>
        )}

        {/* SUB-VIEW 3: STYLIST SHIFT SETTINGS */}
        {activeTab === 'staff' && (
          <View>
            {stylists.map(stylist => (
              <View key={stylist.id} style={styles.card}>
                <View style={styles.stylistRow}>
                  <Text style={styles.stylistAvatar}>{stylist.avatar}</Text>
                  <View style={styles.stylistMeta}>
                    <Text style={styles.stylistName}>{stylist.name}</Text>
                    <Text style={styles.specialtiesText}>
                      Working Hours: {stylist.workingHours.start} - {stylist.workingHours.end}
                    </Text>
                    <Text style={styles.bufferText}>Post-service buffer buffer: {stylist.buffer} minutes</Text>
                  </View>
                  <Button
                    title="Edit shift"
                    size="sm"
                    variant="outline"
                    onPress={() => {
                      setEditingStylist(stylist);
                      setStylistStartHour(stylist.workingHours.start);
                      setStylistEndHour(stylist.workingHours.end);
                      setStylistBuffer(stylist.buffer.toString());
                    }}
                  />
                </View>
              </View>
            ))}

            {editingStylist && (
              <View style={styles.summaryBox}>
                <Text style={styles.summaryTitle}>Edit {editingStylist.name}'s Shift & Buffer</Text>
                
                <View style={styles.formRow}>
                  <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
                    <Text style={styles.inputLabel}>Shift Start (HH:MM)</Text>
                    <TextInput
                      value={stylistStartHour}
                      onChangeText={setStylistStartHour}
                      style={styles.textInput}
                    />
                  </View>
                  <View style={[styles.formGroup, { flex: 1, marginLeft: 8 }]}>
                    <Text style={styles.inputLabel}>Shift End (HH:MM)</Text>
                    <TextInput
                      value={stylistEndHour}
                      onChangeText={setStylistEndHour}
                      style={styles.textInput}
                    />
                  </View>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.inputLabel}>Post-Service Break Buffer (Minutes)</Text>
                  <TextInput
                    keyboardType="number-pad"
                    value={stylistBuffer}
                    onChangeText={setStylistBuffer}
                    style={styles.textInput}
                  />
                </View>

                <View style={styles.dualButtons}>
                  <Button
                    title="Cancel"
                    variant="outline"
                    onPress={() => setEditingStylist(null)}
                    style={{ flex: 1 }}
                  />
                  <Button
                    title="Save Changes"
                    onPress={handleSaveStaffSettings}
                    style={{ flex: 1 }}
                  />
                </View>
              </View>
            )}
          </View>
        )}

        {/* SUB-VIEW 4: CLIENT CRM & FORMULAS */}
        {activeTab === 'crm' && (
          <View>
            <TextInput
              placeholder="🔍 Search clients by name..."
              placeholderTextColor="#666"
              value={crmSearch}
              onChangeText={setCrmSearch}
              style={[styles.textInput, { marginBottom: 16 }]}
            />

            {clientFormulas
              .filter(c => c.clientName.toLowerCase().includes(crmSearch.toLowerCase()))
              .map((record, idx) => (
                <View key={idx} style={styles.card}>
                  <Text style={styles.crmClientName}>👤 {record.clientName}</Text>
                  <Text style={styles.crmClientContact}>{record.clientEmail} • {record.clientPhone}</Text>
                  
                  <View style={styles.divider} />
                  
                  <Text style={styles.crmFormulaHeader}>Logged Chemical & Styling Formulas</Text>
                  
                  {record.formulas.length === 0 ? (
                    <Text style={styles.emptyFormulas}>No formula notes logged yet.</Text>
                  ) : (
                    record.formulas.map((form, fIdx) => (
                      <View key={fIdx} style={styles.formulaStrip}>
                        <View style={styles.formulaStripHead}>
                          <Text style={styles.formulaStripDate}>{form.date} • {form.serviceName}</Text>
                          <Text style={styles.formulaStripStylist}>by {form.stylistName}</Text>
                        </View>
                        <Text style={styles.formulaStripBody}>"{form.text}"</Text>
                      </View>
                    ))
                  )}
                </View>
              ))}
          </View>
        )}

        {/* SUB-VIEW 5: NOTIFICATIONS CONFIG HUB & MOCK SENDER */}
        {activeTab === 'notifications' && (
          <View>
            <View style={styles.card}>
              <Text style={styles.summaryTitle}>Notification Automated Rules</Text>
              
              <View style={styles.notifRow}>
                <View style={styles.notifMeta}>
                  <Text style={styles.notifName}>📧 T-48h Reminder Email</Text>
                  <Text style={styles.notifDesc}>Sent 48 hours prior containing calendar sync and reschedule links.</Text>
                </View>
                <Pressable
                  onPress={() => setNotificationSettings(p => ({ ...p, t48Enabled: !p.t48Enabled }))}
                  style={[styles.toggleBtn, notificationSettings.t48Enabled && styles.toggleBtnActive]}
                >
                  <Text style={styles.toggleBtnText}>{notificationSettings.t48Enabled ? 'ON' : 'OFF'}</Text>
                </Pressable>
              </View>

              <View style={styles.notifRow}>
                <View style={styles.notifMeta}>
                  <Text style={styles.notifName}>💬 T-2h SMS Reminder (1-Click Confirmation)</Text>
                  <Text style={styles.notifDesc}>Interactive SMS sent 2 hours prior. Reply '1' or tap link to confirm.</Text>
                </View>
                <Pressable
                  onPress={() => setNotificationSettings(p => ({ ...p, t2Enabled: !p.t2Enabled }))}
                  style={[styles.toggleBtn, notificationSettings.t2Enabled && styles.toggleBtnActive]}
                >
                  <Text style={styles.toggleBtnText}>{notificationSettings.t2Enabled ? 'ON' : 'OFF'}</Text>
                </Pressable>
              </View>
            </View>

            {/* Simulated notification triggers */}
            <Text style={styles.sectionLabel}>Test / Simulate Customer Reminders</Text>
            <Text style={styles.cardSubText}>Trigger mock push notifications to test how customer-facing alerts operate:</Text>

            {bookings.slice(0, 3).map((booking) => (
              <View key={booking.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.serviceName}>{booking.clientName}</Text>
                  <Text style={styles.stripTime}>{booking.time}</Text>
                </View>
                <Text style={styles.serviceDesc}>{booking.service.name} with {booking.stylist.name} ({booking.date})</Text>
                
                <View style={styles.dualButtons}>
                  <Button
                    title="Email T-48h"
                    size="sm"
                    variant="outline"
                    onPress={() => triggerSimulatedNotification(
                      'email',
                      'Appointment Reminder: AURA Salon 🗓',
                      `Hi ${booking.clientName}, your appointment for ${booking.service.name} with ${booking.stylist.name} is in 48 hours (on ${booking.date} at ${booking.time}). Please reply to confirm.`
                    )}
                    style={{ flex: 1 }}
                  />
                  <Button
                    title="SMS T-2h"
                    size="sm"
                    variant="secondary"
                    onPress={() => triggerSimulatedNotification(
                      'sms',
                      'AURA Salon Confirmation Alert 💬',
                      `Reminder: Your appointment with ${booking.stylist.name} starts in 2 hours at ${booking.time}. Please reply '1' to instantly confirm your attendance.`
                    )}
                    style={{ flex: 1 }}
                  />
                </View>
              </View>
            ))}
          </View>
        )}

      </ScrollView>

      {/* APPOINTMENT DETAILED DETAIL MODAL */}
      {selectedBooking && (
        <Modal transparent animationType="slide" visible={!!selectedBooking} onRequestClose={() => setSelectedBooking(null)}>
          <View style={styles.modalBackdrop}>
            <View style={styles.modalSheet}>
              
              <View style={styles.modalHead}>
                <Text style={styles.modalTitle}>Booking Details</Text>
                <Pressable onPress={() => { setSelectedBooking(null); setIsRescheduling(false); }}>
                  <Text style={styles.modalCloseText}>✕</Text>
                </Pressable>
              </View>

              <ScrollView style={styles.modalScroll}>
                
                {!isRescheduling ? (
                  <View>
                    <View style={styles.receiptItem}>
                      <Text style={styles.receiptLabel}>Client:</Text>
                      <Text style={styles.receiptValue}>{selectedBooking.clientName}</Text>
                    </View>
                    <View style={styles.receiptItem}>
                      <Text style={styles.receiptLabel}>Contact:</Text>
                      <Text style={styles.receiptValue}>{selectedBooking.clientPhone} • {selectedBooking.clientEmail}</Text>
                    </View>
                    <View style={styles.receiptItem}>
                      <Text style={styles.receiptLabel}>Service:</Text>
                      <Text style={styles.receiptValue}>{selectedBooking.service.name}</Text>
                    </View>
                    <View style={styles.receiptItem}>
                      <Text style={styles.receiptLabel}>Stylist:</Text>
                      <Text style={styles.receiptValue}>{selectedBooking.stylist.name}</Text>
                    </View>
                    <View style={styles.receiptItem}>
                      <Text style={styles.receiptLabel}>Scheduled:</Text>
                      <Text style={styles.receiptValueGold}>{selectedBooking.date} @ {selectedBooking.time}</Text>
                    </View>
                    <View style={styles.receiptItem}>
                      <Text style={styles.receiptLabel}>Status:</Text>
                      <Text style={styles.receiptValue}>{selectedBooking.status.toUpperCase()}</Text>
                    </View>

                    {selectedBooking.notes && (
                      <View style={{ marginTop: 10 }}>
                        <Text style={styles.inputLabel}>Client Notes:</Text>
                        <Text style={styles.notesTextBlock}>"{selectedBooking.notes}"</Text>
                      </View>
                    )}

                    {/* Chemical Formula CRM Logger */}
                    <Text style={[styles.billingSectionTitle, { marginTop: 18 }]}>Stylist Color & Chemical Formula CRM</Text>
                    <TextInput
                      placeholder="Enter active dye ratios, bleach levels, or process timers (e.g. Redken 8N + 10Vol)..."
                      placeholderTextColor="#666"
                      value={formulaText}
                      onChangeText={setFormulaText}
                      multiline
                      numberOfLines={3}
                      style={[styles.textInput, { height: 70, paddingTop: 8, marginBottom: 10 }]}
                    />

                    <Button
                      title="Log Formula to Client Record"
                      size="sm"
                      variant="outline"
                      onPress={handleSaveFormula}
                      style={{ marginBottom: 18 }}
                    />

                    <View style={styles.divider} />

                    <View style={styles.dualButtons}>
                      <Button
                        title="Reschedule Slot"
                        variant="secondary"
                        onPress={() => {
                          setIsRescheduling(true);
                          setRescheduleDate(selectedBooking.date);
                          setRescheduleTime('');
                        }}
                        style={{ flex: 1 }}
                      />
                      <Button
                        title="Cancel Appointment"
                        variant="danger"
                        onPress={() => {
                          updateBookingStatus(selectedBooking.id, 'cancelled');
                          alert('Appointment cancelled.');
                          setSelectedBooking(null);
                        }}
                        style={{ flex: 1 }}
                      />
                    </View>

                    {selectedBooking.status === 'confirmed' && (
                      <Button
                        title="Check Out & POS Invoice"
                        onPress={() => {
                          setPosBooking(selectedBooking);
                          setActiveTab('pos');
                          setSelectedBooking(null);
                        }}
                        style={{ marginTop: 12 }}
                      />
                    )}
                  </View>
                ) : (
                  // Rescheduling view inside modal
                  <View>
                    <Text style={styles.sectionLabel}>Choose New Date</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.daysScroll}>
                      {['2026-05-25', '2026-05-26', '2026-05-27', '2026-05-28'].map((dateStr) => {
                        const isSel = rescheduleDate === dateStr;
                        return (
                          <Pressable
                            key={dateStr}
                            onPress={() => {
                              setRescheduleDate(dateStr);
                              setRescheduleTime('');
                            }}
                            style={[styles.dayCard, isSel && styles.dayCardActive]}
                          >
                            <Text style={[styles.dayNum, isSel && styles.dayTextActive]}>{dateStr.split('-')[2]}</Text>
                            <Text style={[styles.monthName, isSel && styles.dayTextActive]}>May</Text>
                          </Pressable>
                        );
                      })}
                    </ScrollView>

                    <Text style={[styles.sectionLabel, { marginTop: 14 }]}>Available Times (Buffers Evaluated)</Text>
                    <View style={styles.slotsGrid}>
                      {getAvailableSlots(rescheduleDate, selectedBooking.stylist.id, selectedBooking.service.duration).map((slot) => {
                        const isSel = rescheduleTime === slot;
                        return (
                          <Pressable
                            key={slot}
                            onPress={() => setRescheduleTime(slot)}
                            style={[styles.slotItem, isSel && styles.slotItemActive]}
                          >
                            <Text style={[styles.slotText, isSel && styles.slotTextActive]}>{slot}</Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    <View style={[styles.dualButtons, { marginTop: 24 }]}>
                      <Button
                        title="Back"
                        variant="outline"
                        onPress={() => setIsRescheduling(false)}
                        style={{ flex: 1 }}
                      />
                      <Button
                        title="Save Reschedule"
                        disabled={!rescheduleTime}
                        onPress={handleReschedule}
                        style={{ flex: 2 }}
                      />
                    </View>
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}

      {/* POS 1-CLICK RE-BOOK PROMPT MODAL */}
      {showRebookPrompt && posBooking && (
        <Modal transparent animationType="fade" visible={showRebookPrompt}>
          <View style={styles.modalBackdrop}>
            <View style={styles.rebookModalSheet}>
              
              {!rebookSuccess ? (
                <View style={{ alignItems: 'center' }}>
                  <Text style={styles.rebookEmoji}>🎯</Text>
                  <Text style={styles.rebookTitle}>Checkout Successful!</Text>
                  <Text style={styles.rebookSub}>
                    Invoice processed for {posBooking.clientName}. Would you like to schedule their next re-booking in 6 weeks?
                  </Text>

                  <View style={styles.rebookDetails}>
                    <Text style={styles.rebookDetailsText}>🗓 Target: Monday, July 6, 2026</Text>
                    <Text style={styles.rebookDetailsText}>⏱ Time: {posBooking.time} (Elena Rostova)</Text>
                    <Text style={styles.rebookDetailsText}>💈 Service: {posBooking.service.name}</Text>
                    <Text style={styles.rebookDetailsSub}>* Waives booking deposit holds for return visits!</Text>
                  </View>

                  <Button
                    title="Book Now (1-Click)"
                    onPress={handleOneClickRebook}
                    style={{ width: '100%', marginBottom: 10 }}
                  />
                  <Button
                    title="Skip"
                    variant="outline"
                    onPress={() => {
                      setShowRebookPrompt(false);
                      setPosBooking(null);
                    }}
                    style={{ width: '100%' }}
                  />
                </View>
              ) : (
                <View style={{ alignItems: 'center', paddingVertical: 20 }}>
                  <View style={styles.successIconInner}>
                    <Text style={styles.successCheck}>✓</Text>
                  </View>
                  <Text style={[styles.rebookTitle, { marginTop: 14 }]}>Re-booked Successfully!</Text>
                  <Text style={styles.rebookSub}>Scheduled for Monday, July 6, 2026 at {posBooking.time}. Calendar invites sent.</Text>
                </View>
              )}

            </View>
          </View>
        </Modal>
      )}

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.bg
  },
  tabBar: {
    backgroundColor: Theme.colors.bg,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    height: 56
  },
  tabButton: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 99,
    marginRight: 8,
    backgroundColor: Theme.colors.card,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    height: 32
  },
  tabButtonActive: {
    backgroundColor: Theme.colors.accent,
    borderColor: Theme.colors.accent
  },
  tabButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.textSecondary
  },
  tabButtonTextActive: {
    color: '#0F0F11',
    fontWeight: '700'
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 80
  },

  // Calendar styles
  calendarControlHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  dateSelectorCapsule: {
    flexDirection: 'row',
    backgroundColor: Theme.colors.card,
    borderRadius: 8,
    padding: 2,
    borderWidth: 1,
    borderColor: Theme.colors.border
  },
  miniDatePill: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 6
  },
  miniDatePillActive: {
    backgroundColor: '#2D2D34'
  },
  miniDateText: {
    fontSize: 10,
    color: Theme.colors.textSecondary,
    fontWeight: '600'
  },
  miniDateTextActive: {
    color: Theme.colors.accent,
    fontWeight: '700'
  },
  activeDayTag: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.accent
  },
  stylistFilterLane: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16
  },
  stylistColumnTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Theme.colors.card,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    gap: 6
  },
  stylistColumnTabActive: {
    borderColor: Theme.colors.accent,
    backgroundColor: Theme.colors.cardSelected
  },
  stylistColumnAvatar: {
    fontSize: 16
  },
  stylistColumnName: {
    fontSize: 11,
    fontWeight: '600',
    color: Theme.colors.textSecondary
  },
  stylistColumnNameActive: {
    color: Theme.colors.textPrimary,
    fontWeight: '700'
  },
  scheduleLaneContainer: {
    width: '100%'
  },
  laneBox: {
    backgroundColor: Theme.colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 16
  },
  laneHeader: {
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
    paddingBottom: 8
  },
  laneTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.textPrimary
  },
  laneHours: {
    fontSize: 10,
    color: Theme.colors.accent
  },
  emptyLane: {
    paddingVertical: 32,
    alignItems: 'center',
    justifyContent: 'center'
  },
  emptyLaneText: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
    fontWeight: '600'
  },
  emptyLaneSub: {
    fontSize: 11,
    color: '#666',
    marginTop: 4,
    textAlign: 'center'
  },
  bookingStrip: {
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderLeftWidth: 4
  },
  checkedOutStrip: {
    opacity: 0.5,
    borderLeftColor: Theme.colors.border
  },
  cancelledStrip: {
    opacity: 0.3,
    backgroundColor: '#1E1E22',
    borderLeftColor: Theme.colors.error
  },
  stripLeft: {
    flex: 1
  },
  stripTime: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    marginBottom: 2
  },
  stripClient: {
    fontSize: 14,
    fontWeight: '800',
    color: Theme.colors.textPrimary
  },
  stripService: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    marginTop: 2
  },
  stripRight: {
    alignItems: 'flex-end'
  },
  statusBadge: {
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
    backgroundColor: 'rgba(74, 222, 128, 0.15)',
    borderWidth: 0.5,
    borderColor: Theme.colors.success,
    marginBottom: 6
  },
  checkedOutBadge: {
    backgroundColor: 'rgba(160, 160, 169, 0.15)',
    borderColor: Theme.colors.textSecondary
  },
  cancelledBadge: {
    backgroundColor: 'rgba(248, 113, 113, 0.15)',
    borderColor: Theme.colors.error
  },
  statusText: {
    fontSize: 8,
    fontWeight: '700',
    color: Theme.colors.textPrimary
  },
  stripDeposit: {
    fontSize: 10,
    color: Theme.colors.textSecondary
  },

  // POS Register Styles
  posBillingBox: {
    backgroundColor: Theme.colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 18,
    marginTop: 16
  },
  billingTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Theme.colors.textPrimary,
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
    paddingBottom: 8
  },
  billingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8
  },
  billingLeft: {
    fontSize: 12,
    color: Theme.colors.textSecondary
  },
  billingRight: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.textPrimary
  },
  billingRightGold: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.success
  },
  billingSectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Theme.colors.textPrimary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: 14,
    marginBottom: 8
  },
  tipGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10
  },
  tipButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#1E1E22',
    borderWidth: 1,
    borderColor: Theme.colors.border,
    alignItems: 'center'
  },
  tipButtonActive: {
    backgroundColor: Theme.colors.accent,
    borderColor: Theme.colors.accent
  },
  tipButtonText: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.textSecondary
  },
  tipButtonTextActive: {
    color: '#0F0F11'
  },
  posTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 8
  },
  posTotalLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: Theme.colors.textPrimary
  },
  posTotalValue: {
    fontSize: 22,
    fontWeight: '900',
    color: Theme.colors.accent
  },

  // CRM Styles
  crmClientName: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.textPrimary
  },
  crmClientContact: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    marginTop: 2
  },
  crmFormulaHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 10
  },
  emptyFormulas: {
    fontSize: 12,
    color: '#555',
    fontStyle: 'italic'
  },
  formulaStrip: {
    backgroundColor: '#1E1E22',
    borderWidth: 1,
    borderColor: '#2D2D34',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8
  },
  formulaStripHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4
  },
  formulaStripDate: {
    fontSize: 10,
    fontWeight: '700',
    color: Theme.colors.textPrimary
  },
  formulaStripStylist: {
    fontSize: 9,
    color: Theme.colors.accent
  },
  formulaStripBody: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    fontStyle: 'italic',
    lineHeight: 16
  },

  // Notifications setting styles
  notifRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1E1E22'
  },
  notifMeta: {
    flex: 1,
    paddingRight: 16
  },
  notifName: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.textPrimary
  },
  notifDesc: {
    fontSize: 10,
    color: Theme.colors.textSecondary,
    lineHeight: 14,
    marginTop: 2
  },
  toggleBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#3E3E42',
    borderWidth: 1,
    borderColor: '#4E4E54'
  },
  toggleBtnActive: {
    backgroundColor: Theme.colors.success,
    borderColor: Theme.colors.success
  },
  toggleBtnText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0F0F11'
  },

  // Modal styles
  modalBackdrop: {
    flex: 1,
    backgroundColor: Theme.colors.overlay,
    justifyContent: 'flex-end',
    alignItems: 'center'
  },
  modalSheet: {
    backgroundColor: Theme.colors.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    width: '100%',
    maxHeight: '80%',
    padding: 20,
    maxWidth: 600
  },
  modalHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
    paddingBottom: 10
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Theme.colors.textPrimary
  },
  modalCloseText: {
    fontSize: 16,
    color: Theme.colors.textSecondary,
    fontWeight: '600'
  },
  modalScroll: {
    marginBottom: 10
  },
  notesTextBlock: {
    backgroundColor: '#1E1E22',
    padding: 10,
    borderRadius: 8,
    fontSize: 11,
    color: Theme.colors.textSecondary,
    fontStyle: 'italic',
    lineHeight: 16,
    borderWidth: 0.5,
    borderColor: '#2C2C35',
    marginTop: 4
  },

  // Re-booking Modal Styles
  rebookModalSheet: {
    backgroundColor: Theme.colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    width: '90%',
    padding: 20,
    maxWidth: 400,
    alignSelf: 'center',
    ...Theme.shadows.premium
  },
  rebookEmoji: {
    fontSize: 32,
    marginBottom: 10
  },
  rebookTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Theme.colors.textPrimary,
    marginBottom: 6,
    textAlign: 'center'
  },
  rebookSub: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 16,
    marginBottom: 16
  },
  rebookDetails: {
    backgroundColor: '#1E1E22',
    borderWidth: 1,
    borderColor: '#2D2D34',
    borderRadius: 10,
    padding: 12,
    width: '100%',
    marginBottom: 16
  },
  rebookDetailsText: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    marginBottom: 4
  },
  rebookDetailsSub: {
    fontSize: 9,
    color: Theme.colors.accent,
    fontStyle: 'italic',
    marginTop: 4
  },

  // General helpers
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
  bufferText: {
    fontSize: 10,
    color: Theme.colors.textSecondary
  },
  textInput: {
    backgroundColor: Theme.colors.card,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 10,
    padding: 12,
    color: Theme.colors.textPrimary,
    fontSize: 13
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
  divider: {
    height: 1,
    backgroundColor: Theme.colors.border,
    marginVertical: 12
  },
  dualButtons: {
    flexDirection: 'row',
    gap: 8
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
  cardSubText: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    lineHeight: 16,
    marginBottom: 16
  },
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
  stylistName: {
    fontSize: 16,
    fontWeight: '700',
    color: Theme.colors.textPrimary
  },
  specialtiesText: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    marginBottom: 2
  },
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
  }
});
