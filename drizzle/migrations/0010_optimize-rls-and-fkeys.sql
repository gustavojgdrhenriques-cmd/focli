-- Cache row-independent auth and entitlement lookups once per statement.
-- Keep the same role, command, and ownership predicates as the existing policies.
ALTER POLICY "own profile select" ON public.profiles
  USING ((SELECT auth.uid()) = id);
ALTER POLICY "own profile insert" ON public.profiles
  WITH CHECK ((SELECT auth.uid()) = id);
ALTER POLICY "own profile update" ON public.profiles
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

ALTER POLICY "own sessions select" ON public.focus_sessions
  USING ((SELECT auth.uid()) = user_id);
ALTER POLICY "own sessions insert" ON public.focus_sessions
  WITH CHECK ((SELECT auth.uid()) = user_id);

ALTER POLICY "own missions select" ON public.mission_completions
  USING ((SELECT auth.uid()) = user_id);
ALTER POLICY "own missions insert" ON public.mission_completions
  WITH CHECK ((SELECT auth.uid()) = user_id);

ALTER POLICY "own journeys select" ON public.journey_progress
  USING ((SELECT auth.uid()) = user_id);
ALTER POLICY "own journeys insert" ON public.journey_progress
  WITH CHECK ((SELECT auth.uid()) = user_id);
ALTER POLICY "own journeys update" ON public.journey_progress
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

ALTER POLICY "own subscriptions select" ON public.subscriptions
  USING ((SELECT auth.uid()) = user_id);
ALTER POLICY premium_own_journeys ON public.custom_journeys
  USING ((SELECT auth.uid()) = user_id AND (SELECT public.has_premium_access()))
  WITH CHECK ((SELECT auth.uid()) = user_id AND (SELECT public.has_premium_access()));
ALTER POLICY premium_own_plans ON public.weekly_plans
  USING ((SELECT auth.uid()) = user_id AND (SELECT public.has_premium_access()))
  WITH CHECK ((SELECT auth.uid()) = user_id AND (SELECT public.has_premium_access()));

ALTER POLICY validated_focus_own_read ON public.validated_focus_attempts
  USING ((SELECT auth.uid()) = user_id);
ALTER POLICY focus_competitive_own_read ON public.focus_competitive_events
  USING ((SELECT auth.uid()) = user_id);

-- Cover the seven FK columns identified by the Supabase performance advisor.
CREATE INDEX arena_blocks_blocked_idx ON public.arena_blocks (blocked);
CREATE INDEX arena_duels_winner_idx ON public.arena_duels (winner);
CREATE INDEX arena_friendships_requested_by_idx ON public.arena_friendships (requested_by);
CREATE INDEX arena_reward_grants_reward_code_idx ON public.arena_reward_grants (reward_code);
CREATE INDEX arena_season_participants_user_id_idx ON public.arena_season_participants (user_id);
CREATE INDEX arena_season_results_user_id_idx ON public.arena_season_results (user_id);
CREATE INDEX arena_seasons_rule_version_idx ON public.arena_seasons (rule_version);
