-- Synthetic demonstration data only. Run once after 01_schema.sql in an empty database.
BEGIN;
-- pgcrypto generates genuine bcrypt hashes; no plaintext is stored in staff.
CREATE EXTENSION IF NOT EXISTS pgcrypto;
INSERT INTO staff(full_name,role,email,hire_date,username,password_hash)
SELECT n,r,u||'@example.org',DATE '2025-01-01',u,crypt(secret,gen_salt('bf',10)) FROM (VALUES
('Ayesha Khan','Administrator','admin','AdminDemo123!'),
('Bilal Ahmed','Coordinator','coordinator','CoordDemo123!'),
('Hira Ali','Data Entry','dataentry','EntryDemo123!'),
('Omar Siddiqui','Coordinator','omar',NULL),('Sara Malik','Coordinator','sara',NULL),
('Zain Abbas','Coordinator','zain',NULL),('Mariam Raza','Data Entry','mariam',NULL),
('Hamza Noor','Data Entry','hamza',NULL),('Sana Iqbal','Data Entry','sana',NULL),
('Usman Shah','Coordinator','usman',NULL)) AS s(n,r,u,p)
CROSS JOIN LATERAL (SELECT COALESCE(p,encode(gen_random_bytes(24),'hex')) AS secret) x
-- For additional staff, generate unknown random passwords instead of shared credentials.
;
INSERT INTO volunteer(full_name,phone,city,region,join_date,status) VALUES
('Fatima Sheikh','DEMO-V001','Karachi','Sindh','2026-01-10','Active'),
('Ali Hassan','DEMO-V002','Karachi','Sindh','2026-02-12','Active'),
('Noor Ahmed','DEMO-V003','Hyderabad','Sindh','2026-02-15','Active'),
('Ahmed Raza','DEMO-V004','Lahore','Punjab','2026-03-01','Active'),
('Zoya Khan','DEMO-V005','Islamabad','ICT','2026-03-02','Active'),
('Saad Malik','DEMO-V006','Multan','Punjab','2026-04-01','Active'),
('Iqra Shah','DEMO-V007','Quetta','Balochistan','2026-04-12','Active'),
('Hassan Ali','DEMO-V008','Peshawar','Khyber Pakhtunkhwa','2026-05-01','Active'),
('Mahnoor Aziz','DEMO-V009','Karachi','Sindh','2026-05-05','Active'),
('Danish Aslam','DEMO-V010','Sukkur','Sindh','2026-06-01','Inactive');
INSERT INTO campaign(staff_id,campaign_name,location,start_date,end_date,budget,status) VALUES
(2,'Ramadan Ration Drive','Karachi','2026-02-20','2026-03-20',200000,'Completed'),
(4,'School Supplies Drive','Lahore','2026-08-01','2026-08-31',90000,'Completed'),
(5,'Winter Relief','Islamabad','2026-11-01','2026-12-31',150000,'Ongoing'),
(6,'Community Kitchen','Karachi','2026-10-01','2026-12-31',180000,'Ongoing'),
(10,'Medical Support Camp','Peshawar','2026-12-01','2026-12-15',120000,'Planned'),
(2,'Clean Water Initiative','Hyderabad','2026-11-01','2026-12-20',250000,'Ongoing'),
(4,'Skills Workshop','Multan','2026-12-05','2026-12-20',50000,'Planned'),
(5,'Blanket Collection','Quetta','2026-11-10','2026-12-25',80000,'Ongoing'),
(6,'Flood Relief','Sukkur','2026-07-01','2026-09-30',300000,'Completed'),
(10,'Community Outreach','Peshawar','2026-10-01','2026-10-15',30000,'Cancelled');
INSERT INTO volunteer_assignment(volunteer_id,campaign_id,role_in_campaign,assigned_date,hours_contributed) VALUES
(1,1,'Packing','2026-02-20',12),(2,1,'Logistics','2026-02-20',16),(4,2,'Registration','2026-08-01',8),
(5,3,'Collection','2026-11-01',6),(1,4,'Food preparation','2026-10-01',20),(9,4,'Distribution','2026-10-01',10),
(8,5,'Registration','2026-11-20',0),(3,6,'Field support','2026-11-01',5),(6,7,'Facilitator','2026-11-20',0),
(7,8,'Collection','2026-11-10',4),(10,9,'Logistics','2026-07-01',15),(2,6,'Logistics','2026-11-02',3);
INSERT INTO donor(donor_name,donor_type,city) VALUES
('Nadia Khan','Individual','Karachi'),('Faisal Ahmed','Individual','Lahore'),('Demo Textile Group','Organization','Karachi'),
('Anonymous','Anonymous',NULL),('Rubina Shah','Individual','Islamabad'),('Demo Community Trust','Organization','Hyderabad'),
('Asad Ali','Individual','Multan'),('Demo Traders','Organization','Quetta'),('Amna Noor','Individual','Peshawar'),('Kashif Raza','Individual','Sukkur');
INSERT INTO donation(donor_id,campaign_id,staff_id,donation_date,donation_type,amount,item_description,payment_method) VALUES
(1,1,3,'2026-02-20','Monetary',50000,NULL,'Bank Transfer'),(2,2,3,'2026-08-01','In-kind',NULL,'School bags and stationery',NULL),
(3,3,7,'2026-11-02','Monetary',80000,NULL,'Bank Transfer'),(4,NULL,7,'2026-11-03','Monetary',10000,NULL,'Cash'),
(5,4,8,'2026-10-02','Monetary',25000,NULL,'Cash'),(6,6,8,'2026-11-02','Monetary',60000,NULL,'Bank Transfer'),
(7,7,9,'2026-11-20','Monetary',15000,NULL,'Cash'),(8,8,9,'2026-11-11','In-kind',NULL,'Winter blankets',NULL),
(9,5,3,'2026-11-20','Monetary',30000,NULL,'Bank Transfer'),(10,9,3,'2026-07-02','In-kind',NULL,'Food and hygiene kits',NULL);
INSERT INTO beneficiary(full_name,city,category,need_description,registered_date,status) VALUES
('Shazia Bibi','Karachi','Food','Monthly ration','2026-02-01','Active'),('Rashid Ali','Karachi','Food','Household groceries','2026-02-01','Active'),
('Sadia Ahmed','Lahore','Education','School supplies','2026-07-20','Active'),('Naseem Akhtar','Islamabad','Winter Relief','Warm clothing','2026-10-20','Active'),
('Kiran Bibi','Karachi','Food','Meal support','2026-09-20','Active'),('Javed Khan','Hyderabad','Water','Water access','2026-10-20','Active'),
('Parveen Ali','Multan','Education','Skills training','2026-11-01','Active'),('Salma Jan','Quetta','Winter Relief','Blankets','2026-11-01','Active'),
('Farooq Shah','Peshawar','Medical','Medical assistance','2026-11-01','Active'),('Zahida Bibi','Sukkur','Emergency','Relief supplies','2026-06-20','Inactive');
INSERT INTO distribution(donation_id,beneficiary_id,distribution_date,amount_distributed,item_description,remarks) VALUES
(1,1,'2026-02-25',10000,NULL,'Ration support'),(1,2,'2026-02-26',15000,NULL,'Ration support'),
(2,3,'2026-08-05',NULL,'School bag and stationery','Received'),(3,4,'2026-11-05',20000,NULL,'Winter assistance'),
(4,1,'2026-11-06',5000,NULL,'General assistance'),(5,5,'2026-10-05',8000,NULL,'Meal support'),
(6,6,'2026-11-08',15000,NULL,'Water assistance'),(8,8,'2026-11-15',NULL,'Two blankets','Received'),
(10,10,'2026-07-05',NULL,'Food and hygiene kit','Received'),(3,4,'2026-11-20',10000,NULL,'Additional assistance');
COMMIT;
