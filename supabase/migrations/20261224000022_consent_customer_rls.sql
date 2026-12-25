-- =============================================================================
-- Migration 022: Consent Customer RLS Policies (FINAL — PROFILE_ID MODEL)
-- Viruksham Estates — Phase 5 Customer Portal M6
-- Depends on: 009_consent_management.sql, 015_notification_jobs_extensions.sql
-- =============================================================================

-- =====================================================================
-- CRITICAL: CONSENT WITHDRAWAL POLICY
-- =====================================================================
-- Customers must NOT have direct UPDATE access to consent history.
-- Consent withdrawal must go through a controlled, audited server-side operation.
-- The application must call public.withdraw_consent() — NOT direct UPDATE.
-- =====================================================================

-- -----------------------------------------------------------------------------
-- Customers can read their own consent records (SELECT only)
-- OWNERSHIP: consent_records.customer_id → customers.id → customers.profile_id = auth.uid()
-- -----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Customers can select own consent records" ON public.consent_records;
CREATE POLICY "Customers can select own consent records"
  ON public.consent_records
  FOR SELECT
  TO authenticated
  USING (
    customer_id IS NOT NULL
    AND customer_id IN (
      SELECT id FROM public.customers WHERE profile_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- Customers can insert new consent records (new consent only)
-- -----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Customers can insert own consent records" ON public.consent_records;
CREATE POLICY "Customers can insert own consent records"
  ON public.consent_records
  FOR INSERT
  TO authenticated
  WITH CHECK (
    customer_id IS NOT NULL
    AND customer_id IN (
      SELECT id FROM public.customers WHERE profile_id = auth.uid()
    )
    AND purpose IN ('TRANSACTIONAL', 'MARKETING')
    AND channel IN ('EMAIL', 'WHATSAPP')
    AND status IN ('GRANTED', 'DECLINED')
  );

-- -----------------------------------------------------------------------------
-- NOTES ON INTENTIONAL POLICY LIMITATIONS
-- The INSERT policy above does NOT validate that the consent record is
-- for the customer's current status (e.g., cannot re-grant a withdrawn
-- consent via INSERT). Withdrawal must go through the server function.
-- This INSERT allows customers to record new consent captures only.
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- Customers can read their own notification records (read-only)
-- OWNERSHIP: notifications.recipient_id → profiles.id = auth.uid()
-- From migration 008: GRANT SELECT ON public.notifications TO authenticated
-- -----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Customers can select own notifications" ON public.notifications;
CREATE POLICY "Customers can select own notifications"
  ON public.notifications
  FOR SELECT
  TO authenticated
  USING (recipient_id = auth.uid());

-- -----------------------------------------------------------------------------
-- Customers can read and update their own notification preferences
-- OWNERSHIP: notification_preferences.user_id → profiles.id = auth.uid()
-- From migration 008: GRANT SELECT, INSERT, UPDATE ON public.notification_preferences TO authenticated
-- -----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Customers can select own notification preferences" ON public.notification_preferences;
CREATE POLICY "Customers can select own notification preferences"
  ON public.notification_preferences
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Customers can insert own notification preferences" ON public.notification_preferences;
CREATE POLICY "Customers can insert own notification preferences"
  ON public.notification_preferences
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Customers can update own notification preferences" ON public.notification_preferences;
CREATE POLICY "Customers can update own notification preferences"
  ON public.notification_preferences
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- -----------------------------------------------------------------------------
-- Customers can read their own notification jobs (read-only)
-- OWNERSHIP: notification_jobs.recipient_id → profiles.id = auth.uid()
-- FK verification: recipient_id REFERENCES public.profiles(id) ON DELETE CASCADE
-- -----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Customers can select own notification jobs" ON public.notification_jobs;
CREATE POLICY "Customers can select own notification jobs"
  ON public.notification_jobs
  FOR SELECT
  TO authenticated
  USING (recipient_id = auth.uid());