-- FFP Management System
-- CS 341 Database Systems
-- 08_views.sql
-- Reusable reporting views

-- V01: Monetary donation balances
CREATE OR REPLACE VIEW vw_donation_balance AS
SELECT
    d.donation_id,
    dn.donor_name,
    COALESCE(c.campaign_name, 'General Fund')
        AS campaign_name,
    d.amount AS monetary_received,
    COALESCE(SUM(ds.amount_distributed), 0)
        AS monetary_distributed,
    d.amount - COALESCE(SUM(ds.amount_distributed), 0)
        AS monetary_remaining
FROM donation d
JOIN donor dn ON dn.donor_id = d.donor_id
LEFT JOIN campaign c ON c.campaign_id = d.campaign_id
LEFT JOIN distribution ds ON ds.donation_id = d.donation_id
WHERE d.donation_type = 'Monetary'
GROUP BY
    d.donation_id,
    dn.donor_name,
    c.campaign_name,
    d.amount;
	
SELECT *
FROM vw_donation_balance
ORDER BY donation_id;

	


-- V02: Volunteer participation summary

CREATE OR REPLACE VIEW vw_volunteer_participation AS
SELECT
    v.volunteer_id,
    v.full_name,
    v.status,
    COUNT(a.assignment_id) AS campaigns_joined,
    COALESCE(SUM(a.hours_contributed), 0)
        AS total_hours
FROM volunteer v
LEFT JOIN volunteer_assignment a
    ON a.volunteer_id = v.volunteer_id
GROUP BY
    v.volunteer_id,
    v.full_name,
    v.status;

SELECT *
FROM vw_volunteer_participation
ORDER BY total_hours DESC, full_name;


SELECT table_name
FROM information_schema.views
WHERE table_schema = 'public'
ORDER BY table_name;