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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      business_settings: {
        Row: {
          accent_color: string
          active_site_theme_id: string
          created_at: string
          currency: string
          date_format: string
          default_weight_unit: string
          display_brand_name: string
          expense_categories: NonNullable<Json>
          icon_style: string
          id: string
          income_categories: NonNullable<Json>
          low_stock_alert_grams: number
          product_categories: NonNullable<Json>
          revision: number
          theme: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accent_color?: string
          active_site_theme_id?: string
          created_at?: string
          currency?: string
          date_format?: string
          default_weight_unit?: string
          display_brand_name?: string
          expense_categories?: NonNullable<Json>
          icon_style?: string
          id?: string
          income_categories?: NonNullable<Json>
          low_stock_alert_grams?: number
          product_categories?: NonNullable<Json>
          revision?: number
          theme?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          accent_color?: string
          active_site_theme_id?: string
          created_at?: string
          currency?: string
          date_format?: string
          default_weight_unit?: string
          display_brand_name?: string
          expense_categories?: NonNullable<Json>
          icon_style?: string
          id?: string
          income_categories?: NonNullable<Json>
          low_stock_alert_grams?: number
          product_categories?: NonNullable<Json>
          revision?: number
          theme?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      customers: {
        Row: {
          created_at: string
          id: string
          name: string
          notes: string | null
          phone: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          phone?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          phone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      expenses: {
        Row: {
          amount: number
          category: string
          created_at: string
          date: string
          description: string
          id: string
          is_paid: boolean
          notes: string | null
          paid_date: string | null
          payment_method: string
          registered_expense_id: string | null
          supplier_id: string | null
          supplier_name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string
          created_at?: string
          date?: string
          description: string
          id?: string
          is_paid?: boolean
          notes?: string | null
          paid_date?: string | null
          payment_method?: string
          registered_expense_id?: string | null
          supplier_id?: string | null
          supplier_name?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          date?: string
          description?: string
          id?: string
          is_paid?: boolean
          notes?: string | null
          paid_date?: string | null
          payment_method?: string
          registered_expense_id?: string | null
          supplier_id?: string | null
          supplier_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_registered_expense_id_user_id_fkey"
            columns: ["registered_expense_id", "user_id"]
            isOneToOne: false
            referencedRelation: "registered_expenses"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "expenses_supplier_id_user_id_fkey"
            columns: ["supplier_id", "user_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      incomes: {
        Row: {
          amount: number
          category: string
          created_at: string
          customer_id: string | null
          customer_name: string | null
          date: string
          description: string
          id: string
          is_paid: boolean
          notes: string | null
          paid_date: string | null
          payment_method: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string
          created_at?: string
          customer_id?: string | null
          customer_name?: string | null
          date?: string
          description: string
          id?: string
          is_paid?: boolean
          notes?: string | null
          paid_date?: string | null
          payment_method?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          customer_id?: string | null
          customer_name?: string | null
          date?: string
          description?: string
          id?: string
          is_paid?: boolean
          notes?: string | null
          paid_date?: string | null
          payment_method?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "incomes_customer_owner_fk"
            columns: ["user_id", "customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["user_id", "id"]
          },
        ]
      }
      material_purchases: {
        Row: {
          created_at: string
          date: string
          id: string
          material_id: string
          notes: string | null
          quantity_rolls: number
          supplier_id: string | null
          supplier_name: string
          unit_price: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date?: string
          id?: string
          material_id: string
          notes?: string | null
          quantity_rolls: number
          supplier_id?: string | null
          supplier_name?: string
          unit_price: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          material_id?: string
          notes?: string | null
          quantity_rolls?: number
          supplier_id?: string | null
          supplier_name?: string
          unit_price?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "material_purchases_material_id_user_id_fkey"
            columns: ["material_id", "user_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "material_purchases_supplier_id_user_id_fkey"
            columns: ["supplier_id", "user_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      materials: {
        Row: {
          available_stock_grams: number
          color_hex: string
          color_name: string
          consumption_history: NonNullable<Json>
          created_at: string
          filament_type: string
          id: string
          min_stock_grams: number
          name: string
          package_weight_grams: number
          purchase_price: number
          supplier_id: string | null
          supplier_name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          available_stock_grams?: number
          color_hex?: string
          color_name?: string
          consumption_history?: NonNullable<Json>
          created_at?: string
          filament_type: string
          id?: string
          min_stock_grams?: number
          name: string
          package_weight_grams?: number
          purchase_price?: number
          supplier_id?: string | null
          supplier_name?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          available_stock_grams?: number
          color_hex?: string
          color_name?: string
          consumption_history?: NonNullable<Json>
          created_at?: string
          filament_type?: string
          id?: string
          min_stock_grams?: number
          name?: string
          package_weight_grams?: number
          purchase_price?: number
          supplier_id?: string | null
          supplier_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "materials_supplier_id_user_id_fkey"
            columns: ["supplier_id", "user_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          order_id: string
          origin: string
          product_id: string | null
          product_name: string
          quantity: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          order_id: string
          origin: string
          product_id?: string | null
          product_name: string
          quantity: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string
          origin?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_user_id_fkey"
            columns: ["order_id", "user_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "order_items_product_id_user_id_fkey"
            columns: ["product_id", "user_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      orders: {
        Row: {
          completed_date: string | null
          created_at: string
          customer_id: string | null
          customer_name: string
          date: string
          delivery_date: string
          id: string
          notes: string | null
          order_number: string
          status: string
          total_value: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_date?: string | null
          created_at?: string
          customer_id?: string | null
          customer_name?: string
          date?: string
          delivery_date: string
          id?: string
          notes?: string | null
          order_number: string
          status?: string
          total_value?: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          completed_date?: string | null
          created_at?: string
          customer_id?: string | null
          customer_name?: string
          date?: string
          delivery_date?: string
          id?: string
          notes?: string | null
          order_number?: string
          status?: string
          total_value?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_user_id_fkey"
            columns: ["customer_id", "user_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      panel_login_attempts: {
        Row: {
          attempts: number
          bucket: string
          window_started: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          bucket: string
          window_started?: string
        }
        Update: {
          attempts?: number
          bucket?: string
          window_started?: string
        }
        Relationships: []
      }
      panel_sessions: {
        Row: {
          created_at: string
          expires_at: string
          session_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          session_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          session_id?: string
          user_id?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          available_colors: string[]
          category: string
          created_at: string
          description: string
          estimated_print_time: string
          id: string
          image_url: string | null
          material: string | null
          name: string
          production_cost: number
          sale_price: number
          status: string
          updated_at: string
          user_id: string
          visible_in_storefront: boolean
          weight_grams: number
        }
        ComputedFields: never
        Insert: {
          available_colors?: string[]
          category?: string
          created_at?: string
          description?: string
          estimated_print_time?: string
          id?: string
          image_url?: string | null
          material?: string | null
          name: string
          production_cost?: number
          sale_price?: number
          status?: string
          updated_at?: string
          user_id?: string
          visible_in_storefront?: boolean
          weight_grams?: number
        }
        Update: {
          available_colors?: string[]
          category?: string
          created_at?: string
          description?: string
          estimated_print_time?: string
          id?: string
          image_url?: string | null
          material?: string | null
          name?: string
          production_cost?: number
          sale_price?: number
          status?: string
          updated_at?: string
          user_id?: string
          visible_in_storefront?: boolean
          weight_grams?: number
        }
        Relationships: []
      }
      registered_expense_payments: {
        Row: {
          amount: number
          created_at: string
          date: string
          id: string
          notes: string | null
          payment_method: string
          registered_expense_id: string
          supplier_id: string | null
          supplier_name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          date?: string
          id?: string
          notes?: string | null
          payment_method?: string
          registered_expense_id: string
          supplier_id?: string | null
          supplier_name?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          amount?: number
          created_at?: string
          date?: string
          id?: string
          notes?: string | null
          payment_method?: string
          registered_expense_id?: string
          supplier_id?: string | null
          supplier_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "registered_expense_payments_registered_expense_id_user_id_fkey"
            columns: ["registered_expense_id", "user_id"]
            isOneToOne: false
            referencedRelation: "registered_expenses"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "registered_expense_payments_supplier_id_user_id_fkey"
            columns: ["supplier_id", "user_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      registered_expenses: {
        Row: {
          category: string
          created_at: string
          frequency: string
          id: string
          last_paid_amount: number
          last_paid_date: string | null
          name: string
          reference_amount: number
          status: string
          supplier_id: string | null
          supplier_name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          frequency?: string
          id?: string
          last_paid_amount?: number
          last_paid_date?: string | null
          name: string
          reference_amount?: number
          status?: string
          supplier_id?: string | null
          supplier_name?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          category?: string
          created_at?: string
          frequency?: string
          id?: string
          last_paid_amount?: number
          last_paid_date?: string | null
          name?: string
          reference_amount?: number
          status?: string
          supplier_id?: string | null
          supplier_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "registered_expenses_supplier_id_user_id_fkey"
            columns: ["supplier_id", "user_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      site_themes: {
        Row: {
          button_shape: string
          created_at: string
          decorative_motif: string
          description: string
          hero_cta_label: string
          hero_eyebrow: string
          hero_subtitle: string
          hero_title: string
          highlight_description: string
          highlight_title: string
          id: string
          is_custom: boolean
          is_default: boolean
          name: string
          palette: NonNullable<Json>
          preview_image_url: string | null
          promo_highlight: string
          schedule: Json | null
          section_style: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          button_shape?: string
          created_at?: string
          decorative_motif?: string
          description?: string
          hero_cta_label?: string
          hero_eyebrow?: string
          hero_subtitle?: string
          hero_title?: string
          highlight_description?: string
          highlight_title?: string
          id: string
          is_custom?: boolean
          is_default?: boolean
          name: string
          palette?: NonNullable<Json>
          preview_image_url?: string | null
          promo_highlight?: string
          schedule?: Json | null
          section_style?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          button_shape?: string
          created_at?: string
          decorative_motif?: string
          description?: string
          hero_cta_label?: string
          hero_eyebrow?: string
          hero_subtitle?: string
          hero_title?: string
          highlight_description?: string
          highlight_title?: string
          id?: string
          is_custom?: boolean
          is_default?: boolean
          name?: string
          palette?: NonNullable<Json>
          preview_image_url?: string | null
          promo_highlight?: string
          schedule?: Json | null
          section_style?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      storefront_brand_data: {
        Row: {
          active_site_theme_id: string | null
          display_brand_name: string | null
          id: boolean
        }
        ComputedFields: never
        Insert: {
          active_site_theme_id?: string | null
          display_brand_name?: string | null
          id?: boolean
        }
        Update: {
          active_site_theme_id?: string | null
          display_brand_name?: string | null
          id?: boolean
        }
        Relationships: []
      }
      storefront_product_data: {
        Row: {
          available_colors: string[]
          category: string | null
          description: string | null
          estimated_print_time: string | null
          id: string
          image_url: string | null
          material: string | null
          name: string
          sale_price: number | null
          status: string | null
          visible_in_storefront: boolean | null
          weight_grams: number | null
        }
        ComputedFields: never
        Insert: {
          available_colors?: string[]
          category?: string | null
          description?: string | null
          estimated_print_time?: string | null
          id: string
          image_url?: string | null
          material?: string | null
          name: string
          sale_price?: number | null
          status?: string | null
          visible_in_storefront?: boolean | null
          weight_grams?: number | null
        }
        Update: {
          available_colors?: string[]
          category?: string | null
          description?: string | null
          estimated_print_time?: string | null
          id?: string
          image_url?: string | null
          material?: string | null
          name?: string
          sale_price?: number | null
          status?: string | null
          visible_in_storefront?: boolean | null
          weight_grams?: number | null
        }
        Relationships: []
      }
      storefront_theme_data: {
        Row: {
          button_shape: string | null
          decorative_motif: string | null
          description: string | null
          hero_cta_label: string | null
          hero_eyebrow: string | null
          hero_subtitle: string | null
          hero_title: string | null
          highlight_description: string | null
          highlight_title: string | null
          id: string
          is_custom: boolean | null
          is_default: boolean | null
          name: string | null
          palette: Json | null
          preview_image_url: string | null
          promo_highlight: string | null
          schedule: Json | null
          section_style: string | null
        }
        ComputedFields: never
        Insert: {
          button_shape?: string | null
          decorative_motif?: string | null
          description?: string | null
          hero_cta_label?: string | null
          hero_eyebrow?: string | null
          hero_subtitle?: string | null
          hero_title?: string | null
          highlight_description?: string | null
          highlight_title?: string | null
          id: string
          is_custom?: boolean | null
          is_default?: boolean | null
          name?: string | null
          palette?: Json | null
          preview_image_url?: string | null
          promo_highlight?: string | null
          schedule?: Json | null
          section_style?: string | null
        }
        Update: {
          button_shape?: string | null
          decorative_motif?: string | null
          description?: string | null
          hero_cta_label?: string | null
          hero_eyebrow?: string | null
          hero_subtitle?: string | null
          hero_title?: string | null
          highlight_description?: string | null
          highlight_title?: string | null
          id?: string
          is_custom?: boolean | null
          is_default?: boolean | null
          name?: string | null
          palette?: Json | null
          preview_image_url?: string | null
          promo_highlight?: string | null
          schedule?: Json | null
          section_style?: string | null
        }
        Relationships: []
      }
      suppliers: {
        Row: {
          contact_name: string | null
          created_at: string
          document: string | null
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          contact_name?: string | null
          created_at?: string
          document?: string | null
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          contact_name?: string | null
          created_at?: string
          document?: string | null
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      storefront_products: {
        Row: {
          available_colors: string[] | null
          category: string | null
          description: string | null
          estimated_print_time: string | null
          id: string | null
          image_url: string | null
          material: string | null
          name: string | null
          sale_price: number | null
          status: string | null
          visible_in_storefront: boolean | null
          weight_grams: number | null
        }
        ComputedFields: never
        Insert: {
          available_colors?: string[] | null
          category?: string | null
          description?: string | null
          estimated_print_time?: string | null
          id?: string | null
          image_url?: string | null
          material?: string | null
          name?: string | null
          sale_price?: number | null
          status?: string | null
          visible_in_storefront?: boolean | null
          weight_grams?: number | null
        }
        Update: {
          available_colors?: string[] | null
          category?: string | null
          description?: string | null
          estimated_print_time?: string | null
          id?: string | null
          image_url?: string | null
          material?: string | null
          name?: string | null
          sale_price?: number | null
          status?: string | null
          visible_in_storefront?: boolean | null
          weight_grams?: number | null
        }
        Relationships: []
      }
      storefront_settings: {
        Row: {
          button_shape: string | null
          decorative_motif: string | null
          description: string | null
          display_brand_name: string | null
          hero_cta_label: string | null
          hero_eyebrow: string | null
          hero_subtitle: string | null
          hero_title: string | null
          highlight_description: string | null
          highlight_title: string | null
          id: string | null
          is_custom: boolean | null
          is_default: boolean | null
          name: string | null
          palette: Json | null
          preview_image_url: string | null
          promo_highlight: string | null
          section_style: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      apply_workspace_changes: {
        Args: { changes: Json; expected_revision: number }
        Returns: number
      }
      consume_panel_attempt: {
        Args: { attempt_bucket: string }
        Returns: boolean
      }
      panel_session_verified: {
        Args: Record<PropertyKey, never>
        Returns: boolean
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
