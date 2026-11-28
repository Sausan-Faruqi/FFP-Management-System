BEGIN;
-- Serialize changes to a donation and its distributions by writing the parent row.
-- The no-op update creates a row version, so competing higher-isolation transactions
-- fail safely rather than validating against a stale snapshot.
CREATE OR REPLACE FUNCTION validate_distribution() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE d donation%ROWTYPE; used numeric; bstatus text;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.donation_id IS DISTINCT FROM OLD.donation_id THEN
      RAISE EXCEPTION 'Changing the source donation is not allowed';
    END IF;
  END IF;
  UPDATE donation SET amount = amount WHERE donation_id = NEW.donation_id RETURNING * INTO d;
  IF NOT FOUND THEN RAISE EXCEPTION 'Donation not found'; END IF;
  IF TG_OP = 'INSERT' THEN
    SELECT status INTO bstatus FROM beneficiary WHERE beneficiary_id=NEW.beneficiary_id FOR SHARE;
    IF bstatus IS DISTINCT FROM 'Active' THEN RAISE EXCEPTION 'Beneficiary must be active'; END IF;
  ELSIF NEW.beneficiary_id IS DISTINCT FROM OLD.beneficiary_id THEN
    SELECT status INTO bstatus FROM beneficiary WHERE beneficiary_id=NEW.beneficiary_id FOR SHARE;
    IF bstatus IS DISTINCT FROM 'Active' THEN RAISE EXCEPTION 'Beneficiary must be active'; END IF;
  END IF;
  IF d.donation_type = 'Monetary' THEN
    IF NEW.amount_distributed IS NULL OR NEW.item_description IS NOT NULL THEN RAISE EXCEPTION 'Monetary distribution requires an amount only'; END IF;
    SELECT COALESCE(SUM(amount_distributed),0) INTO used FROM distribution WHERE donation_id=NEW.donation_id AND distribution_id IS DISTINCT FROM NEW.distribution_id;
    IF used + NEW.amount_distributed > d.amount THEN RAISE EXCEPTION 'Distribution exceeds remaining balance (%)', d.amount-used; END IF;
  ELSE
    IF NEW.amount_distributed IS NOT NULL OR NEW.item_description IS NULL THEN RAISE EXCEPTION 'In-kind distribution requires items only'; END IF;
  END IF;
  RETURN NEW;
END; $$;
CREATE OR REPLACE FUNCTION validate_donation_update() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE used numeric;
BEGIN
  IF NEW.donation_type IS DISTINCT FROM OLD.donation_type AND EXISTS (SELECT 1 FROM distribution WHERE donation_id=OLD.donation_id) THEN
    RAISE EXCEPTION 'Cannot change donation type after distribution';
  END IF;
  IF NEW.donation_type='Monetary' THEN
    SELECT COALESCE(SUM(amount_distributed),0) INTO used FROM distribution WHERE donation_id=OLD.donation_id;
    IF NEW.amount < used THEN RAISE EXCEPTION 'Donation amount cannot be below distributed total (%)',used; END IF;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER donation_update_guard BEFORE UPDATE OF amount, donation_type ON donation FOR EACH ROW EXECUTE FUNCTION validate_donation_update();
CREATE TRIGGER distribution_guard BEFORE INSERT OR UPDATE ON distribution FOR EACH ROW EXECUTE FUNCTION validate_distribution();
CREATE OR REPLACE FUNCTION prevent_removal() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Physical removal from % is prohibited', TG_TABLE_NAME; END; $$;
CREATE TRIGGER protect_donation BEFORE DELETE ON donation FOR EACH ROW EXECUTE FUNCTION prevent_removal();
CREATE TRIGGER protect_distribution BEFORE DELETE ON distribution FOR EACH ROW EXECUTE FUNCTION prevent_removal();
CREATE TRIGGER protect_volunteer BEFORE DELETE ON volunteer FOR EACH ROW EXECUTE FUNCTION prevent_removal();
CREATE TRIGGER protect_beneficiary BEFORE DELETE ON beneficiary FOR EACH ROW EXECUTE FUNCTION prevent_removal();
CREATE TRIGGER no_truncate_donation BEFORE TRUNCATE ON donation EXECUTE FUNCTION prevent_removal();
CREATE TRIGGER no_truncate_distribution BEFORE TRUNCATE ON distribution EXECUTE FUNCTION prevent_removal();
CREATE TRIGGER no_truncate_volunteer BEFORE TRUNCATE ON volunteer EXECUTE FUNCTION prevent_removal();
CREATE TRIGGER no_truncate_beneficiary BEFORE TRUNCATE ON beneficiary EXECUTE FUNCTION prevent_removal();
CREATE OR REPLACE FUNCTION validate_assignment() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE vstatus text; cstatus text;
BEGIN
  -- Historical hours may still be corrected after completion or deactivation.
  IF TG_OP='UPDATE' THEN
    IF NEW.volunteer_id=OLD.volunteer_id AND NEW.campaign_id=OLD.campaign_id THEN RETURN NEW; END IF;
  END IF;
  SELECT status INTO vstatus FROM volunteer WHERE volunteer_id=NEW.volunteer_id FOR SHARE;
  SELECT status INTO cstatus FROM campaign WHERE campaign_id=NEW.campaign_id FOR SHARE;
  IF vstatus IS DISTINCT FROM 'Active' THEN RAISE EXCEPTION 'Volunteer must be active'; END IF;
  IF cstatus IS NULL OR cstatus NOT IN ('Planned','Ongoing') THEN RAISE EXCEPTION 'Campaign must be planned or ongoing'; END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER assignment_guard BEFORE INSERT OR UPDATE ON volunteer_assignment FOR EACH ROW EXECUTE FUNCTION validate_assignment();
-- INOUT returns the generated ID to the caller; pass NULL for this argument.
CREATE OR REPLACE PROCEDURE record_donation(IN p_donor int, IN p_campaign int, IN p_staff int, IN p_date date, IN p_type text, IN p_amount numeric, IN p_items text, IN p_payment text, INOUT p_id int) LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO donation(donor_id,campaign_id,staff_id,donation_date,donation_type,amount,item_description,payment_method)
 VALUES(p_donor,p_campaign,p_staff,p_date,p_type,p_amount,p_items,p_payment) RETURNING donation_id INTO p_id;
END; $$;
CREATE OR REPLACE PROCEDURE assign_volunteer(IN p_volunteer int, IN p_campaign int, IN p_role text, IN p_date date, IN p_hours numeric, INOUT p_id int) LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO volunteer_assignment(volunteer_id,campaign_id,role_in_campaign,assigned_date,hours_contributed)
 VALUES(p_volunteer,p_campaign,p_role,p_date,p_hours) RETURNING assignment_id INTO p_id;
END; $$;
CREATE OR REPLACE PROCEDURE distribute_donation(IN p_donation int, IN p_beneficiary int, IN p_date date, IN p_amount numeric, IN p_items text, IN p_remarks text, INOUT p_id int) LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO distribution(donation_id,beneficiary_id,distribution_date,amount_distributed,item_description,remarks)
 VALUES(p_donation,p_beneficiary,p_date,p_amount,p_items,p_remarks) RETURNING distribution_id INTO p_id;
END; $$;
CREATE OR REPLACE PROCEDURE deactivate_volunteer(p_id int) LANGUAGE plpgsql AS $$
BEGIN
 UPDATE volunteer SET status='Inactive' WHERE volunteer_id=p_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Volunteer not found'; END IF;
END; $$;
CREATE OR REPLACE PROCEDURE deactivate_beneficiary(p_id int) LANGUAGE plpgsql AS $$
BEGIN
 UPDATE beneficiary SET status='Inactive' WHERE beneficiary_id=p_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Beneficiary not found'; END IF;
END; $$;
-- Aggregate each one-to-many relationship separately to avoid multiplying totals.
CREATE OR REPLACE FUNCTION campaign_summary(p_campaign int DEFAULT NULL)
RETURNS TABLE(campaign_id int, campaign_name varchar, status varchar, lead_name varchar, volunteer_count bigint, total_hours numeric, monetary_received numeric, monetary_distributed numeric, monetary_remaining numeric, in_kind_count bigint)
LANGUAGE sql STABLE AS $$
 SELECT c.campaign_id,c.campaign_name,c.status,s.full_name,
 COALESCE(a.n,0),COALESCE(a.hours,0),COALESCE(d.received,0),COALESCE(x.distributed,0),COALESCE(d.received,0)-COALESCE(x.distributed,0),COALESCE(d.items,0)
 FROM campaign c JOIN staff s ON s.staff_id=c.staff_id
 LEFT JOIN (SELECT va.campaign_id,COUNT(*) n,SUM(hours_contributed) hours FROM volunteer_assignment va GROUP BY va.campaign_id) a ON a.campaign_id=c.campaign_id
 LEFT JOIN (SELECT dn.campaign_id,SUM(amount) received,COUNT(*) FILTER (WHERE donation_type='In-kind') items FROM donation dn GROUP BY dn.campaign_id) d ON d.campaign_id=c.campaign_id
 LEFT JOIN (SELECT dn.campaign_id,SUM(ds.amount_distributed) distributed FROM donation dn JOIN distribution ds ON ds.donation_id=dn.donation_id GROUP BY dn.campaign_id) x ON x.campaign_id=c.campaign_id
 WHERE p_campaign IS NULL OR c.campaign_id=p_campaign ORDER BY c.campaign_id;
$$;
COMMIT;
