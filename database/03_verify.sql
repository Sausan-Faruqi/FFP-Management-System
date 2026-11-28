-- Expected counts: 10 each except volunteer_assignment = 12.
SELECT 'staff' AS table_name, COUNT(*) FROM staff UNION ALL
SELECT 'volunteer',COUNT(*) FROM volunteer UNION ALL SELECT 'campaign',COUNT(*) FROM campaign UNION ALL
SELECT 'volunteer_assignment',COUNT(*) FROM volunteer_assignment UNION ALL SELECT 'donor',COUNT(*) FROM donor UNION ALL
SELECT 'donation',COUNT(*) FROM donation UNION ALL SELECT 'beneficiary',COUNT(*) FROM beneficiary UNION ALL SELECT 'distribution',COUNT(*) FROM distribution;
-- All three should return true.
SELECT username, password_hash = crypt(CASE username WHEN 'admin' THEN 'AdminDemo123!' WHEN 'coordinator' THEN 'CoordDemo123!' ELSE 'EntryDemo123!' END,password_hash) AS password_valid
FROM staff WHERE username IN ('admin','coordinator','dataentry');
-- Monetary balances; no negative balance expected.
SELECT d.donation_id,d.amount,COALESCE(SUM(x.amount_distributed),0) AS distributed,
 d.amount-COALESCE(SUM(x.amount_distributed),0) AS remaining
FROM donation d LEFT JOIN distribution x ON x.donation_id=d.donation_id
WHERE d.donation_type='Monetary' GROUP BY d.donation_id,d.amount ORDER BY d.donation_id;
-- Expected zero rows: mismatched distribution types.
SELECT x.distribution_id FROM distribution x JOIN donation d USING(donation_id)
WHERE (d.donation_type='Monetary' AND x.amount_distributed IS NULL) OR (d.donation_type='In-kind' AND x.item_description IS NULL);
