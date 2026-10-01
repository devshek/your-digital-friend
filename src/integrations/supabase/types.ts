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
      bills: {
        Row: {
          amount_received: number
          created_at: string
          date: string
          id: string
          invoice_no: string
          items: Json
          patient_id: string
          payment_mode: string | null
          prescription_id: string | null
          ready_for_payment: boolean
          status: string
        }
        Insert: {
          amount_received?: number
          created_at?: string
          date?: string
          id?: string
          invoice_no: string
          items?: Json
          patient_id: string
          payment_mode?: string | null
          prescription_id?: string | null
          ready_for_payment?: boolean
          status?: string
        }
        Update: {
          amount_received?: number
          created_at?: string
          date?: string
          id?: string
          invoice_no?: string
          items?: Json
          patient_id?: string
          payment_mode?: string | null
          prescription_id?: string | null
          ready_for_payment?: boolean
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "bills_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bills_prescription_id_fkey"
            columns: ["prescription_id"]
            isOneToOne: false
            referencedRelation: "prescriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      case_histories: {
        Row: {
          data: Json
          patient_id: string
          updated_at: string
        }
        Insert: {
          data?: Json
          patient_id: string
          updated_at?: string
        }
        Update: {
          data?: Json
          patient_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_histories_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: true
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      clinic_settings: {
        Row: {
          address: string
          clinic_name: string
          consultation_fee: number
          doctor_name: string
          follow_up_fee: number
          id: number
          logo_data_url: string | null
          low_stock_threshold: number
          phone: string
          registration_fee: number
        }
        Insert: {
          address?: string
          clinic_name?: string
          consultation_fee?: number
          doctor_name?: string
          follow_up_fee?: number
          id?: number
          logo_data_url?: string | null
          low_stock_threshold?: number
          phone?: string
          registration_fee?: number
        }
        Update: {
          address?: string
          clinic_name?: string
          consultation_fee?: number
          doctor_name?: string
          follow_up_fee?: number
          id?: number
          logo_data_url?: string | null
          low_stock_threshold?: number
          phone?: string
          registration_fee?: number
        }
        Relationships: []
      }
      follow_ups: {
        Row: {
          created_at: string
          due_date: string
          id: string
          patient_id: string
          reason: string
          status: string
        }
        Insert: {
          created_at?: string
          due_date: string
          id?: string
          patient_id: string
          reason?: string
          status?: string
        }
        Update: {
          created_at?: string
          due_date?: string
          id?: string
          patient_id?: string
          reason?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "follow_ups_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      medicines: {
        Row: {
          created_at: string
          id: string
          name: string
          potencies: string[]
          price: number
          stock: number
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          potencies?: string[]
          price?: number
          stock?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          potencies?: string[]
          price?: number
          stock?: number
        }
        Relationships: []
      }
      patients: {
        Row: {
          active: boolean
          address: string
          age: number
          allergies: string[]
          blood_group: string
          created_at: string
          email: string
          gender: string
          id: string
          name: string
          occupation: string
          phone: string
          reg_no: string
          registered_on: string
        }
        Insert: {
          active?: boolean
          address?: string
          age?: number
          allergies?: string[]
          blood_group?: string
          created_at?: string
          email?: string
          gender?: string
          id?: string
          name: string
          occupation?: string
          phone?: string
          reg_no: string
          registered_on?: string
        }
        Update: {
          active?: boolean
          address?: string
          age?: number
          allergies?: string[]
          blood_group?: string
          created_at?: string
          email?: string
          gender?: string
          id?: string
          name?: string
          occupation?: string
          phone?: string
          reg_no?: string
          registered_on?: string
        }
        Relationships: []
      }
      prescriptions: {
        Row: {
          created_at: string
          date: string
          follow_up_date: string | null
          id: string
          is_refill: boolean
          items: Json
          notes: string
          patient_id: string
          visit_id: string | null
        }
        Insert: {
          created_at?: string
          date?: string
          follow_up_date?: string | null
          id?: string
          is_refill?: boolean
          items?: Json
          notes?: string
          patient_id: string
          visit_id?: string | null
        }
        Update: {
          created_at?: string
          date?: string
          follow_up_date?: string | null
          id?: string
          is_refill?: boolean
          items?: Json
          notes?: string
          patient_id?: string
          visit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prescriptions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string
          id: string
          username: string | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string
          id: string
          username?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          username?: string | null
        }
        Relationships: []
      }
      templates: {
        Row: {
          created_at: string
          id: string
          items: Json
          name: string
        }
        Insert: {
          created_at?: string
          id?: string
          items?: Json
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          items?: Json
          name?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      visits: {
        Row: {
          complaint: string
          created_at: string
          date: string
          id: string
          notes: string
          patient_id: string
          type: string
        }
        Insert: {
          complaint?: string
          created_at?: string
          date?: string
          id?: string
          notes?: string
          patient_id: string
          type?: string
        }
        Update: {
          complaint?: string
          created_at?: string
          date?: string
          id?: string
          notes?: string
          patient_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "visits_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "doctor" | "receptionist"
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
    Enums: {
      app_role: ["doctor", "receptionist"],
    },
  },
} as const
