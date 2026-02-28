-- Users Table
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  role VARCHAR(50) NOT NULL CHECK (role IN ('master_admin', 'admin', 'farmer')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_login TIMESTAMP
);

-- Farmers Table
CREATE TABLE farmers (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  national_id VARCHAR(100) UNIQUE NOT NULL,
  phone_number VARCHAR(20) NOT NULL,
  location VARCHAR(255),
  latitude DECIMAL(9, 6),
  longitude DECIMAL(9, 6),
  is_active BOOLEAN DEFAULT true,
  registration_date DATE NOT NULL,
  status VARCHAR(50) CHECK (status IN ('active', 'inactive', 'blacklisted')) DEFAULT 'inactive',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Blacklist Table
CREATE TABLE blacklist (
  id SERIAL PRIMARY KEY,
  farmer_id INTEGER REFERENCES farmers(id) ON DELETE CASCADE,
  blacklisted_by INTEGER REFERENCES users(id),
  reason TEXT,
  blacklisted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  unblacklisted_at TIMESTAMP,
  is_active BOOLEAN DEFAULT true
);

-- Tools Table
CREATE TABLE tools (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  hourly_rate DECIMAL(10, 2) NOT NULL,
  daily_rate DECIMAL(10, 2),
  power_consumption_rate DECIMAL(10, 2) NOT NULL,
  location VARCHAR(255),
  latitude DECIMAL(9, 6),
  longitude DECIMAL(9, 6),
  is_active BOOLEAN DEFAULT true,
  last_maintenance_date DATE,
  maintenance_status VARCHAR(50) CHECK (maintenance_status IN ('good', 'needs_maintenance', 'under_maintenance')) DEFAULT 'good',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Bookings Table
CREATE TABLE bookings (
  id SERIAL PRIMARY KEY,
  farmer_id INTEGER REFERENCES farmers(id) ON DELETE CASCADE,
  tool_id INTEGER REFERENCES tools(id),
  start_time TIMESTAMP NOT NULL,
  end_time TIMESTAMP,
  booking_status VARCHAR(50) CHECK (booking_status IN ('pending', 'active', 'completed', 'cancelled')) DEFAULT 'pending',
  area_covered DECIMAL(10, 2),
  total_power_consumed DECIMAL(10, 2),
  down_payment DECIMAL(10, 2),
  total_amount DECIMAL(10, 2),
  payment_status VARCHAR(50) CHECK (payment_status IN ('pending', 'down_payment_done', 'completed')) DEFAULT 'pending',
  payment_method VARCHAR(50),
  mpesa_transaction_id VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP
);

-- Power Consumption Log (Time Series)
CREATE TABLE power_consumption_logs (
  id SERIAL PRIMARY KEY,
  booking_id INTEGER REFERENCES bookings(id) ON DELETE CASCADE,
  tool_id INTEGER REFERENCES tools(id),
  power_consumed DECIMAL(10, 2) NOT NULL,
  recorded_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- GPS Data Table
CREATE TABLE gps_data (
  id SERIAL PRIMARY KEY,
  booking_id INTEGER REFERENCES bookings(id) ON DELETE CASCADE,
  farmer_id INTEGER REFERENCES farmers(id),
  latitude DECIMAL(9, 6) NOT NULL,
  longitude DECIMAL(9, 6) NOT NULL,
  accuracy DECIMAL(5, 2),
  recorded_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Invoices Table
CREATE TABLE invoices (
  id SERIAL PRIMARY KEY,
  booking_id INTEGER REFERENCES bookings(id),
  farmer_id INTEGER REFERENCES farmers(id),
  invoice_number VARCHAR(50) UNIQUE NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  tax DECIMAL(10, 2),
  total_amount DECIMAL(10, 2),
  status VARCHAR(50) CHECK (status IN ('draft', 'issued', 'paid', 'overdue')) DEFAULT 'draft',
  issued_date DATE,
  due_date DATE,
  paid_date DATE,
  pdf_path VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Chat Messages Table
CREATE TABLE messages (
  id SERIAL PRIMARY KEY,
  sender_id INTEGER REFERENCES users(id),
  receiver_id INTEGER REFERENCES users(id),
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Audit Log Table
CREATE TABLE audit_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  action VARCHAR(255) NOT NULL,
  entity_type VARCHAR(100),
  entity_id INTEGER,
  old_values JSONB,
  new_values JSONB,
  ip_address VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for frequent queries
CREATE INDEX idx_farmers_status ON farmers(status);
CREATE INDEX idx_bookings_farmer_id ON bookings(farmer_id);
CREATE INDEX idx_bookings_tool_id ON bookings(tool_id);
CREATE INDEX idx_bookings_status ON bookings(booking_status);
CREATE INDEX idx_power_consumption_booking_id ON power_consumption_logs(booking_id);
CREATE INDEX idx_gps_data_booking_id ON gps_data(booking_id);
CREATE INDEX idx_messages_receiver_id ON messages(receiver_id);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);
