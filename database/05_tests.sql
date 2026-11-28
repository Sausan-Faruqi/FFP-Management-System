-- Run on the original Phase 1 seed database. All test changes are rolled back.
BEGIN;
CALL record_donation(1,NULL,3,CURRENT_DATE,'Monetary',2000,NULL,'Cash',NULL);
CALL assign_volunteer(1,3,'Packing',CURRENT_DATE,0,NULL);
CALL distribute_donation(1,1,CURRENT_DATE,5000,NULL,'Test',NULL);
CALL deactivate_volunteer(9);
CALL deactivate_beneficiary(9);
SELECT status FROM volunteer WHERE volunteer_id=9;
SELECT status FROM beneficiary WHERE beneficiary_id=9;
SELECT * FROM campaign_summary(1); -- 2 volunteers, 28 hours, 50000 received, 30000 distributed, 20000 remaining
ROLLBACK;
-- Each negative test catches only the expected error; unexpected success fails the script.
DO $$
DECLARE q text; expected text;
BEGIN
 FOR q,expected IN SELECT * FROM (VALUES
 ('INSERT INTO distribution(donation_id,beneficiary_id,amount_distributed) VALUES(1,1,25001)','Distribution exceeds remaining balance'),
 ('UPDATE distribution SET amount_distributed=36000 WHERE distribution_id=1','Distribution exceeds remaining balance'),
 ('UPDATE donation SET amount=24999 WHERE donation_id=1','Donation amount cannot be below distributed total'),
 ('UPDATE donation SET donation_type=''In-kind'',amount=NULL,item_description=''Test'' WHERE donation_id=1','Cannot change donation type'),
 ('INSERT INTO distribution(donation_id,beneficiary_id,item_description) VALUES(1,1,''Blanket'')','Monetary distribution requires'),
 ('INSERT INTO distribution(donation_id,beneficiary_id,amount_distributed) VALUES(2,1,100)','In-kind distribution requires'),
 ('INSERT INTO distribution(donation_id,beneficiary_id,amount_distributed) VALUES(1,10,100)','Beneficiary must be active'),
 ('DELETE FROM donation WHERE donation_id=7','Physical removal'),
 ('DELETE FROM distribution WHERE distribution_id=1','Physical removal'),
 ('DELETE FROM volunteer WHERE volunteer_id=1','Physical removal'),
 ('DELETE FROM beneficiary WHERE beneficiary_id=1','Physical removal'),
 ('INSERT INTO volunteer_assignment(volunteer_id,campaign_id) VALUES(10,3)','Volunteer must be active'),
 ('INSERT INTO volunteer_assignment(volunteer_id,campaign_id) VALUES(3,1)','Campaign must be planned or ongoing')
 ) AS tests(q,e) LOOP
  BEGIN
   EXECUTE q;
   RAISE EXCEPTION 'Unexpected success: %',q;
  EXCEPTION WHEN raise_exception THEN
   IF position(expected IN SQLERRM)=0 THEN RAISE; END IF;
   RAISE NOTICE 'PASS: %',SQLERRM;
  END;
 END LOOP;
END; $$;
SELECT * FROM campaign_summary(1); -- original 25000 distributed, 25000 remaining
SELECT * FROM campaign_summary(NULL); -- all ten campaigns
