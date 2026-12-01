-- FFP Management System | CS 341 | Reporting queries
-- Run in ffp_db after 01_schema.sql, 02_seed.sql and 04_routines.sql.
-- Read-only. Run each numbered SELECT separately for evidence.
-- R01: Dashboard statistics. The API uses $1 instead of the username lookup
-- and returns only the fields allowed for the authenticated role.
SELECT
 (SELECT COUNT(*) FROM volunteer WHERE status = 'Active') AS active_volunteers,
 (SELECT COUNT(*) FROM campaign WHERE status = 'Ongoing') AS ongoing_campaigns,
 (SELECT COUNT(*) FROM campaign WHERE status = 'Planned') AS planned_campaigns,
 (SELECT COUNT(*) FROM beneficiary WHERE status = 'Active') AS active_beneficiaries,
 (SELECT COUNT(*) FROM donation) AS total_donations,
 (SELECT COALESCE(SUM(amount), 0) FROM donation WHERE donation_type = 'Monetary') AS monetary_received,
 (SELECT COALESCE(SUM(amount_distributed), 0) FROM distribution) AS monetary_distributed,
 (SELECT COUNT(*) FROM distribution) AS total_distributions,
 (SELECT COUNT(*) FROM volunteer_assignment) AS total_assignments,
 (SELECT COALESCE(SUM(hours_contributed), 0) FROM volunteer_assignment) AS total_hours,
 (SELECT COUNT(*) FROM donation WHERE staff_id = (SELECT staff_id FROM staff WHERE username = 'dataentry')) AS my_donations,
 (SELECT COUNT(*) FROM staff) AS staff_count;

-- R02: Overall donation totals and remaining monetary funds.
SELECT t.*, t.monetary_received - t.monetary_distributed AS monetary_remaining
FROM (SELECT COUNT(*) AS donation_count,
 COUNT(*) FILTER (WHERE donation_type = 'Monetary') AS monetary_count,
 COUNT(*) FILTER (WHERE donation_type = 'In-kind') AS in_kind_count,
 COALESCE(SUM(amount), 0) AS monetary_received,
 (SELECT COALESCE(SUM(amount_distributed), 0) FROM distribution) AS monetary_distributed
 FROM donation) t;

-- R03: Monetary balance per donation, including undistributed donations.
-- General fund donations have no campaign. In-kind gifts have no cash balance.
SELECT d.donation_id, dn.donor_name,
 COALESCE(c.campaign_name, 'General Fund') AS campaign_name,
 d.amount AS monetary_received,
 COALESCE(SUM(ds.amount_distributed), 0) AS monetary_distributed,
 d.amount - COALESCE(SUM(ds.amount_distributed), 0) AS monetary_remaining
FROM donation d
JOIN donor dn ON dn.donor_id = d.donor_id
LEFT JOIN campaign c ON c.campaign_id = d.campaign_id
LEFT JOIN distribution ds ON ds.donation_id = d.donation_id
WHERE d.donation_type = 'Monetary'
GROUP BY d.donation_id, dn.donor_name, c.campaign_name, d.amount
ORDER BY d.donation_id;

-- R04: Donations by donor, including donors without donations.
SELECT dn.donor_id, dn.donor_name, dn.donor_type,
 COUNT(d.donation_id) AS donation_count,
 COALESCE(SUM(d.amount), 0) AS monetary_total,
 COUNT(*) FILTER (WHERE d.donation_type = 'In-kind') AS in_kind_count
FROM donor dn LEFT JOIN donation d ON d.donor_id = dn.donor_id
GROUP BY dn.donor_id, dn.donor_name, dn.donor_type
ORDER BY monetary_total DESC, dn.donor_name;

-- R05: Monthly donation counts and monetary totals.
SELECT TO_CHAR(DATE_TRUNC('month', donation_date), 'YYYY-MM') AS month,
 COUNT(*) AS donation_count, COALESCE(SUM(amount), 0) AS monetary_total
FROM donation GROUP BY 1 ORDER BY 1;

-- R06: Volunteer participation, including inactive/unassigned volunteers.
SELECT v.volunteer_id, v.full_name, v.status,
 COUNT(a.assignment_id) AS campaigns_joined,
 COALESCE(SUM(a.hours_contributed), 0) AS total_hours
FROM volunteer v LEFT JOIN volunteer_assignment a ON a.volunteer_id = v.volunteer_id
GROUP BY v.volunteer_id, v.full_name, v.status
ORDER BY total_hours DESC, v.full_name;

-- R07: All campaign summaries (function already defined in 04_routines.sql).
SELECT * FROM campaign_summary(NULL::int);

-- R08: Individual campaign summary (seed campaign 3 = Winter Relief).
SELECT * FROM campaign_summary(3);
