-- Aura Salon & Spa PostgreSQL Database Schema & Seed Data

-- 1. Create Tables
CREATE TABLE IF NOT EXISTS stylists (
    id VARCHAR(10) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    avatar VARCHAR(10) NOT NULL,
    specialties TEXT[] NOT NULL,
    rating DECIMAL(2,1) NOT NULL,
    tier VARCHAR(20) NOT NULL, -- 'junior', 'senior', 'master'
    markup DECIMAL(3,2) NOT NULL, -- e.g., 1.25 for master
    working_hours_start TIME NOT NULL,
    working_hours_end TIME NOT NULL,
    buffer_minutes INT NOT NULL DEFAULT 15
);

CREATE TABLE IF NOT EXISTS services (
    id VARCHAR(10) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(20) NOT NULL, -- 'hair', 'color', 'nails', 'spa', 'makeup'
    price INT NOT NULL,
    duration INT NOT NULL, -- in minutes
    description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,
    client_name VARCHAR(100) NOT NULL,
    client_phone VARCHAR(50) NOT NULL,
    client_email VARCHAR(100) NOT NULL,
    service_id VARCHAR(10) REFERENCES services(id),
    stylist_id VARCHAR(10) REFERENCES stylists(id),
    booking_date DATE NOT NULL,
    booking_time TIME NOT NULL,
    end_time TIME NOT NULL,
    deposit_paid INT NOT NULL,
    total_amount INT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'confirmed', -- 'confirmed', 'checked_out', 'cancelled'
    notes TEXT,
    formula TEXT
);

CREATE TABLE IF NOT EXISTS client_formulas (
    id SERIAL PRIMARY KEY,
    client_name VARCHAR(100) NOT NULL,
    client_phone VARCHAR(50) NOT NULL,
    client_email VARCHAR(100) NOT NULL,
    formula_date DATE NOT NULL DEFAULT CURRENT_DATE,
    service_name VARCHAR(100) NOT NULL,
    formula_text TEXT NOT NULL,
    stylist_name VARCHAR(100) NOT NULL
);

-- 2. Performance Indexes (On every column used for filtering in endpoints!)
CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(booking_date);
CREATE INDEX IF NOT EXISTS idx_bookings_stylist ON bookings(stylist_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_services_category ON services(category);
CREATE INDEX IF NOT EXISTS idx_formulas_client_name ON client_formulas(client_name);

-- 3. Seed High-Quality Default Rows
INSERT INTO stylists (id, name, avatar, specialties, rating, tier, markup, working_hours_start, working_hours_end, buffer_minutes)
VALUES
('st1', 'Elena Rostova', '👩‍🎨', ARRAY['Precision Haircut', 'Blowouts', 'Keratin'], 4.9, 'master', 1.25, '09:00:00', '18:00:00', 15),
('st2', 'Marcus Vance', '👨‍🎨', ARRAY['Balayage', 'Blondes', 'Vivid Color'], 4.8, 'senior', 1.10, '10:00:00', '19:00:00', 20),
('st3', 'Sasha Grey', '👩‍⚕️', ARRAY['Gel Nails', 'Facials', 'Red Carpet Glam'], 4.7, 'junior', 1.00, '09:00:00', '17:00:00', 10)
ON CONFLICT (id) DO NOTHING;

INSERT INTO services (id, name, category, price, duration, description)
VALUES
('s1', 'Signature Haircut', 'hair', 80, 45, 'Luxury hair tailoring, invigorating shampoo, hot towel scalp massage, and blowout styling.'),
('s2', 'Balayage Transformation', 'color', 220, 180, 'Full hand-painted natural dimension, custom tonal glaze, and intense structure repair treatment.'),
('s3', 'Keratin Smoothing Therapy', 'hair', 250, 120, 'Advanced frizz-taming smooth keratin treatment, locking in absolute shine and sealing cuticles.'),
('s4', 'Luxury Gel Manicure', 'nails', 50, 45, 'Detailed cuticle refinement, botanical scrub, relaxing reflexology, and long-lasting gel.'),
('s5', 'Champagne Hot Stone Pedicure', 'nails', 75, 60, 'Organic bubble soak, sugarcane polish, hot basalt stone volcanic wrap, and nourishment.'),
('s6', 'Vapor & Glow Facial', 'spa', 110, 60, 'Deep pore steam extraction, plant-enzyme exfoliation, active vitamins, and blue LED light.'),
('s7', 'Sculpting Lift Facial', 'spa', 140, 75, 'Microcurrent muscle lifting, collagen matrix mask, and cold-globes lymphatic contouring.'),
('s8', 'Red Carpet Glam', 'makeup', 120, 60, 'Full flawless airbrush face sculpt, customized lashes, and professional settings.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO bookings (client_name, client_phone, client_email, service_id, stylist_id, booking_date, booking_time, end_time, deposit_paid, total_amount, status, notes, formula)
VALUES
('Sophia Loren', '+1 (555) 019-2831', 'sophia@loren.com', 's1', 'st1', '2026-05-25', '10:00:00', '10:45:00', 25, 100, 'confirmed', 'Wants a subtle face-framing layer. Keep length and add texturing.', NULL),
('Audrey Hepburn', '+1 (555) 018-9922', 'audrey@hepburn.com', 's4', 'st3', '2026-05-25', '11:00:00', '11:45:00', 15, 50, 'checked_out', 'Prefers soft nude shades. Wants a glossy finish.', 'Base: Gelish Soft Pink #42, two coats. Top coat: Super Glossy Gel.'),
('Elizabeth Taylor', '+1 (555) 017-8811', 'liz@taylor.com', 's2', 'st2', '2026-05-25', '15:00:00', '18:00:00', 50, 242, 'confirmed', 'Wants cool-toned caramel highlights. Previously dye-treated hair.', 'Powder Lightener: 30g Clay Lightener + 60g 20 Vol. Glaze/Toner: 9GI + 9V Shades EQ, processed 20m.'),
('Marilyn Monroe', '+1 (555) 016-5544', 'marilyn@monroe.com', 's8', 'st1', '2026-05-26', '14:30:00', '15:30:00', 30, 150, 'confirmed', 'Signature bold red lip, vintage Hollywood curls. Photo shoot at 6 PM.', NULL);

INSERT INTO client_formulas (client_name, client_phone, client_email, formula_date, service_name, formula_text, stylist_name)
VALUES
('Audrey Hepburn', '+1 (555) 018-9922', 'audrey@hepburn.com', '2026-05-25', 'Luxury Gel Manicure', 'Base: Gelish Soft Pink #42, two coats. Top coat: Super Glossy Gel.', 'Sasha Grey'),
('Elizabeth Taylor', '+1 (555) 017-8811', 'liz@taylor.com', '2026-05-25', 'Balayage Transformation', 'Powder Lightener: 30g Clay Lightener + 60g 20 Vol. Glaze/Toner: 9GI + 9V Shades EQ, processed 20m.', 'Marcus Vance');
