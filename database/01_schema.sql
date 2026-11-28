-- Run once in a new, empty ffp_db database.
BEGIN;
CREATE TABLE staff (
 staff_id SERIAL PRIMARY KEY, full_name VARCHAR(100) NOT NULL,
 role VARCHAR(50) NOT NULL CHECK (role IN ('Administrator','Coordinator','Data Entry')),
 email VARCHAR(100) UNIQUE, phone VARCHAR(20), hire_date DATE,
 username VARCHAR(50) UNIQUE NOT NULL, password_hash VARCHAR(255) NOT NULL
);
CREATE TABLE volunteer (
 volunteer_id SERIAL PRIMARY KEY, full_name VARCHAR(100) NOT NULL,
 email VARCHAR(100) UNIQUE, phone VARCHAR(20) NOT NULL UNIQUE,
 city VARCHAR(50), region VARCHAR(50), join_date DATE NOT NULL DEFAULT CURRENT_DATE,
 status VARCHAR(10) NOT NULL DEFAULT 'Active' CHECK (status IN ('Active','Inactive'))
);
CREATE TABLE campaign (
 campaign_id SERIAL PRIMARY KEY, staff_id INT NOT NULL REFERENCES staff(staff_id),
 campaign_name VARCHAR(150) NOT NULL, description TEXT, location VARCHAR(100),
 start_date DATE NOT NULL, end_date DATE, budget NUMERIC(12,2) CHECK (budget >= 0),
 status VARCHAR(15) NOT NULL DEFAULT 'Planned' CHECK (status IN ('Planned','Ongoing','Completed','Cancelled')),
 CHECK (end_date IS NULL OR end_date >= start_date)
);
CREATE TABLE volunteer_assignment (
 assignment_id SERIAL PRIMARY KEY, volunteer_id INT NOT NULL REFERENCES volunteer(volunteer_id),
 campaign_id INT NOT NULL REFERENCES campaign(campaign_id), role_in_campaign VARCHAR(50),
 assigned_date DATE NOT NULL DEFAULT CURRENT_DATE,
 hours_contributed NUMERIC(6,1) NOT NULL DEFAULT 0 CHECK (hours_contributed >= 0),
 UNIQUE (volunteer_id,campaign_id)
);
CREATE TABLE donor (
 donor_id SERIAL PRIMARY KEY, donor_name VARCHAR(100) NOT NULL,
 donor_type VARCHAR(15) NOT NULL CHECK (donor_type IN ('Individual','Organization','Anonymous')),
 email VARCHAR(100), phone VARCHAR(20), city VARCHAR(50)
);
CREATE TABLE donation (
 donation_id SERIAL PRIMARY KEY, donor_id INT NOT NULL REFERENCES donor(donor_id),
 campaign_id INT REFERENCES campaign(campaign_id), staff_id INT NOT NULL REFERENCES staff(staff_id),
 donation_date DATE NOT NULL DEFAULT CURRENT_DATE,
 donation_type VARCHAR(10) NOT NULL CHECK (donation_type IN ('Monetary','In-kind')),
 amount NUMERIC(12,2) CHECK (amount > 0), item_description TEXT, payment_method VARCHAR(30),
 CHECK ((donation_type='Monetary' AND amount IS NOT NULL AND item_description IS NULL)
 OR (donation_type='In-kind' AND amount IS NULL AND item_description IS NOT NULL AND item_description ~ '[^[:space:]]'))
);
CREATE TABLE beneficiary (
 beneficiary_id SERIAL PRIMARY KEY, full_name VARCHAR(100) NOT NULL, phone VARCHAR(20),
 city VARCHAR(50), category VARCHAR(30), need_description TEXT,
 registered_date DATE NOT NULL DEFAULT CURRENT_DATE,
 status VARCHAR(10) NOT NULL DEFAULT 'Active' CHECK (status IN ('Active','Inactive'))
);
CREATE TABLE distribution (
 distribution_id SERIAL PRIMARY KEY, donation_id INT NOT NULL REFERENCES donation(donation_id),
 beneficiary_id INT NOT NULL REFERENCES beneficiary(beneficiary_id),
 distribution_date DATE NOT NULL DEFAULT CURRENT_DATE,
 amount_distributed NUMERIC(12,2) CHECK (amount_distributed > 0), item_description TEXT, remarks TEXT,
 CHECK ((amount_distributed IS NOT NULL AND item_description IS NULL) OR
 (amount_distributed IS NULL AND item_description IS NOT NULL AND item_description ~ '[^[:space:]]'))
);
-- Primary keys and UNIQUE constraints already create indexes.
CREATE INDEX idx_campaign_staff ON campaign(staff_id);
CREATE INDEX idx_assignment_campaign ON volunteer_assignment(campaign_id);
CREATE INDEX idx_donation_donor ON donation(donor_id);
CREATE INDEX idx_donation_campaign ON donation(campaign_id);
CREATE INDEX idx_donation_staff ON donation(staff_id);
CREATE INDEX idx_distribution_donation ON distribution(donation_id);
CREATE INDEX idx_distribution_beneficiary ON distribution(beneficiary_id);
COMMIT;
