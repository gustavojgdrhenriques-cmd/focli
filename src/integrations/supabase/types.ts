export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      checkout_attempts: {
        Row: {
          attempt_id: string
          customer_email: string | null
          environment: string
          lease_token: string | null
          lease_until: string | null
          price_id: string
          return_url: string
          started_at: string
          stripe_customer_id: string | null
          stripe_price_id: string | null
          stripe_session_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempt_id?: string
          customer_email?: string | null
          environment: string
          lease_token?: string | null
          lease_until?: string | null
          price_id: string
          return_url: string
          started_at?: string
          stripe_customer_id?: string | null
          stripe_price_id?: string | null
          stripe_session_id?: string | null
          user_id: string
        }
        Update: {
          attempt_id?: string
          customer_email?: string | null
          environment?: string
          lease_token?: string | null
          lease_until?: string | null
          price_id?: string
          return_url?: string
          started_at?: string
          stripe_customer_id?: string | null
          stripe_price_id?: string | null
          stripe_session_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      custom_journeys: {
        Row: {
          created_at: string
          description: string
          id: string
          revision: number
          status: string
          steps: NonNullable<Json>
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          revision?: number
          status?: string
          steps?: NonNullable<Json>
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          revision?: number
          status?: string
          steps?: NonNullable<Json>
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      question_xp_awards: {
        Row: {
          created_at: string;
          day: string;
          question_id: string;
          request_id: string;
          user_id: string;
          xp: number;
        };
        Insert: {
          created_at?: string;
          day: string;
          question_id: string;
          request_id: string;
          user_id: string;
          xp: number;
        };
        Update: {
          created_at?: string;
          day?: string;
          question_id?: string;
          request_id?: string;
          user_id?: string;
          xp?: number;
        };
        Relationships: [];
      };
      question_competitive_events: {
        Row: {
          created_at: string;
          day: string;
          points: number;
          question_id: string;
          request_id: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          day: string;
          points: number;
          question_id: string;
          request_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          day?: string;
          points?: number;
          question_id?: string;
          request_id?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      enem_attempts: {
        Row: {
          answer_index: number
          answered_at: string
          correct: boolean | null
          question_id: string
          request_id: string
          selected: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answer_index: number
          answered_at: string
          correct?: never
          question_id: string
          request_id: string
          selected: number
          user_id: string
        }
        Update: {
          answer_index?: number
          answered_at?: string
          correct?: never
          question_id?: string
          request_id?: string
          selected?: number
          user_id?: string
        }
        Relationships: []
      }
      focus_competitive_events: {
        Row: {
          attempt_id: string
          competitive_date: string
          competitive_xp: number | null
          created_at: string
          eligible_minutes: number
          event_type: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempt_id: string
          competitive_date: string
          competitive_xp?: never
          created_at?: string
          eligible_minutes: number
          event_type?: string
          id?: string
          user_id: string
        }
        Update: {
          attempt_id?: string
          competitive_date?: string
          competitive_xp?: never
          created_at?: string
          eligible_minutes?: number
          event_type?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "focus_competitive_events_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "validated_focus_attempts"
            referencedColumns: ["id"]
          },
        ]
      }
      focus_sessions: {
        Row: {
          created_at: string
          id: string
          minutes: number
          user_id: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          minutes: number
          user_id: string
          xp?: number
        }
        Update: {
          created_at?: string
          id?: string
          minutes?: number
          user_id?: string
          xp?: number
        }
        Relationships: []
      }
      journey_progress: {
        Row: {
          journey_key: string
          steps_done: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          journey_key: string
          steps_done?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          journey_key?: string
          steps_done?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mission_completions: {
        Row: {
          created_at: string
          day: string
          id: string
          mission_key: string
          user_id: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day?: string
          id?: string
          mission_key: string
          user_id: string
          xp: number
        }
        Update: {
          created_at?: string
          day?: string
          id?: string
          mission_key?: string
          user_id?: string
          xp?: number
        }
        Relationships: []
      }
      premium_access_config: {
        Row: {
          environment: string
          id: boolean
        }
        ComputedFields: never
        Insert: {
          environment?: string
          id?: boolean
        }
        Update: {
          environment?: string
          id?: boolean
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
          mascot_color: string
          mascot_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string
          id: string
          mascot_color?: string
          mascot_name?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          mascot_color?: string
          mascot_name?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean | null
          created_at: string | null
          current_period_end: string | null
          current_period_start: string | null
          environment: string
          id: string
          price_id: string
          product_id: string
          status: string
          stripe_customer_id: string
          stripe_subscription_id: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          price_id: string
          product_id: string
          status?: string
          stripe_customer_id: string
          stripe_subscription_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          price_id?: string
          product_id?: string
          status?: string
          stripe_customer_id?: string
          stripe_subscription_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      validated_focus_attempts: {
        Row: {
          accumulated_seconds: number
          completed_at: string | null
          created_at: string
          expires_at: string
          id: string
          revision: number
          running_since: string | null
          selected_duration_seconds: number
          started_at: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accumulated_seconds?: number
          completed_at?: string | null
          created_at?: string
          expires_at: string
          id?: string
          revision?: number
          running_since?: string | null
          selected_duration_seconds: number
          started_at: string
          status: string
          updated_at?: string
          user_id: string
        }
        Update: {
          accumulated_seconds?: number
          completed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          revision?: number
          running_since?: string | null
          selected_duration_seconds?: number
          started_at?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      validated_focus_config: {
        Row: {
          daily_limit_minutes: number
          id: boolean
        }
        ComputedFields: never
        Insert: {
          daily_limit_minutes: number
          id?: boolean
        }
        Update: {
          daily_limit_minutes?: number
          id?: boolean
        }
        Relationships: []
      }
      weekly_plans: {
        Row: {
          created_at: string
          id: string
          priorities: NonNullable<Json>
          revision: number
          tasks: NonNullable<Json>
          updated_at: string
          user_id: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          priorities?: NonNullable<Json>
          revision?: number
          tasks?: NonNullable<Json>
          updated_at?: string
          user_id: string
          week_start: string
        }
        Update: {
          created_at?: string
          id?: string
          priorities?: NonNullable<Json>
          revision?: number
          tasks?: NonNullable<Json>
          updated_at?: string
          user_id?: string
          week_start?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_cakto_order: {
        Args: {
          p_callback?: string
          p_environment: string
          p_event_at: string
          p_offer_id: string
          p_order_created_at: string
          p_order_id: string
          p_paid_from?: string
          p_paid_until?: string
          p_payment_state: string
          p_product_id: string
          p_subscription_id: string
          p_subscription_period: number
        }
        Returns: string
      }
      attach_ga_client: {
        Args: { p_client_id: string; p_token: string; p_user_id: string }
        Returns: boolean
      }
      cakto_membership_status: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      claim_verified_mission: {
        Args: { p_mission_key: string }
        Returns: boolean
      }
      claim_question_mission: {
        Args: { p_mission_key: string };
        Returns: boolean;
      };
      enem_study_snapshot: { Args: Record<PropertyKey, never>; Returns: Json }
      enem_study_solution: { Args: { p_question_id: string }; Returns: Json }
      enem_submit_attempt: {
        Args: {
          p_question_id: string
          p_request_id: string
          p_selected: number
        }
        Returns: Json
      }
      focus_competitive_day: {
        Args: { p_completed_at: string }
        Returns: string
      }
      ga4_checkout_context: {
        Args: { p_environment: string; p_order_id: string }
        Returns: Json
      }
      has_premium_access: { Args: Record<PropertyKey, never>; Returns: boolean }
      manage_checkout_attempt: {
        Args: {
          p_action: string
          p_attempt_id?: string
          p_customer_id?: string
          p_email?: string
          p_lease_token?: string
          p_price_id?: string
          p_return_url?: string
          p_session_id?: string
          p_stripe_price_id?: string
          p_user_id: string
        }
        Returns: Json
      }
      manage_validated_focus: {
        Args: {
          p_action: string
          p_attempt_id?: string
          p_duration_seconds?: number
          p_revision?: number
        }
        Returns: Json
      }
      premium_environment: { Args: Record<PropertyKey, never>; Returns: string }
      reserve_cakto_checkout: {
        Args: {
          p_offer_id: string
          p_plan: string
          p_product_id: string
          p_user_id: string
        }
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
