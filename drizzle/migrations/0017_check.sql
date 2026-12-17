-- Read-only check for 0017. Safe to paste in the Lovable SQL editor.
-- One result row. true means the object is present and matches this migration.
SELECT
  to_regclass('public.question_xp_awards') IS NOT NULL AS question_xp_awards,
  COALESCE((
    SELECT c.relrowsecurity FROM pg_class c
    WHERE c.oid = to_regclass('public.question_xp_awards')
  ), false) AS question_xp_awards_rls,
  EXISTS (
    SELECT 1 FROM pg_policy p
    WHERE p.polrelid = to_regclass('public.question_xp_awards')
      AND p.polname = 'question_xp_awards_owner_read'
  ) AS question_xp_awards_policy,
  to_regclass('public.question_competitive_events') IS NOT NULL AS question_competitive_events,
  to_regprocedure('public.reward_question_attempt()') IS NOT NULL AS reward_question_attempt,
  EXISTS (
    SELECT 1 FROM pg_trigger t
    WHERE t.tgname = 'reward_question_attempt'
      AND t.tgrelid = to_regclass('public.enem_attempts')
      AND NOT t.tgisinternal
  ) AS reward_question_attempt_trigger,
  to_regprocedure('public.claim_question_mission(text)') IS NOT NULL AS claim_question_mission,
  EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'arena_rankings'
      AND pg_get_functiondef(p.oid) ILIKE '%question_competitive_events%'
  ) AS arena_rankings_counts_questions,
  EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'derive_mission_completion_xp'
      AND pg_get_functiondef(p.oid) ILIKE '%questao_dia%'
      AND pg_get_functiondef(p.oid) ILIKE '%cinco_questoes%'
      AND pg_get_functiondef(p.oid) ILIKE '%ciclo_questoes%'
  ) AS derive_accepts_question_missions;
