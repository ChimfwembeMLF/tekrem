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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      approvals: {
        Row: {
          archived_at: string | null
          asset_url: string | null
          client_id: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          design_brief_id: string | null
          feedback: string | null
          id: string
          project_id: string | null
          requested_by: string | null
          status: Database["public"]["Enums"]["approval_status"]
          title: string
          updated_at: string
          version: number
        }
        Insert: {
          archived_at?: string | null
          asset_url?: string | null
          client_id?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          design_brief_id?: string | null
          feedback?: string | null
          id?: string
          project_id?: string | null
          requested_by?: string | null
          status?: Database["public"]["Enums"]["approval_status"]
          title: string
          updated_at?: string
          version?: number
        }
        Update: {
          archived_at?: string | null
          asset_url?: string | null
          client_id?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          design_brief_id?: string | null
          feedback?: string | null
          id?: string
          project_id?: string | null
          requested_by?: string | null
          status?: Database["public"]["Enums"]["approval_status"]
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "approvals_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approvals_design_brief_id_fkey"
            columns: ["design_brief_id"]
            isOneToOne: false
            referencedRelation: "design_briefs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approvals_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      client_assets: {
        Row: {
          archived_at: string | null
          asset_type: string | null
          client_id: string | null
          created_at: string
          created_by: string | null
          id: string
          location: string | null
          name: string
          notes: string | null
          purchase_date: string | null
          serial_number: string | null
          updated_at: string
          warranty_until: string | null
        }
        Insert: {
          archived_at?: string | null
          asset_type?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          location?: string | null
          name: string
          notes?: string | null
          purchase_date?: string | null
          serial_number?: string | null
          updated_at?: string
          warranty_until?: string | null
        }
        Update: {
          archived_at?: string | null
          asset_type?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          location?: string | null
          name?: string
          notes?: string | null
          purchase_date?: string | null
          serial_number?: string | null
          updated_at?: string
          warranty_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_assets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          account_manager_id: string | null
          address: string | null
          archived_at: string | null
          city: string | null
          company: string | null
          country: string | null
          created_at: string
          created_by: string | null
          email: string | null
          id: string
          industry: string | null
          name: string
          notes: string | null
          phone: string | null
          portal_user_id: string | null
          status: Database["public"]["Enums"]["client_status"]
          updated_at: string
        }
        Insert: {
          account_manager_id?: string | null
          address?: string | null
          archived_at?: string | null
          city?: string | null
          company?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          industry?: string | null
          name: string
          notes?: string | null
          phone?: string | null
          portal_user_id?: string | null
          status?: Database["public"]["Enums"]["client_status"]
          updated_at?: string
        }
        Update: {
          account_manager_id?: string | null
          address?: string | null
          archived_at?: string | null
          city?: string | null
          company?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          industry?: string | null
          name?: string
          notes?: string | null
          phone?: string | null
          portal_user_id?: string | null
          status?: Database["public"]["Enums"]["client_status"]
          updated_at?: string
        }
        Relationships: []
      }
      design_briefs: {
        Row: {
          archived_at: string | null
          brand_guidelines: string | null
          client_id: string | null
          colour_profile: string | null
          created_at: string
          created_by: string | null
          deliverables: string | null
          designer_id: string | null
          dimensions: string | null
          due_date: string | null
          id: string
          objective: string | null
          project_id: string | null
          status: Database["public"]["Enums"]["task_status"]
          title: string
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          brand_guidelines?: string | null
          client_id?: string | null
          colour_profile?: string | null
          created_at?: string
          created_by?: string | null
          deliverables?: string | null
          designer_id?: string | null
          dimensions?: string | null
          due_date?: string | null
          id?: string
          objective?: string | null
          project_id?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          title: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          brand_guidelines?: string | null
          client_id?: string | null
          colour_profile?: string | null
          created_at?: string
          created_by?: string | null
          deliverables?: string | null
          designer_id?: string | null
          dimensions?: string | null
          due_date?: string | null
          id?: string
          objective?: string | null
          project_id?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "design_briefs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "design_briefs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      employees: {
        Row: {
          annual_leave_days: number
          created_at: string
          department: string | null
          email: string | null
          employee_number: string
          employment_status: Database["public"]["Enums"]["employment_status"]
          full_name: string
          hire_date: string | null
          id: string
          job_title: string | null
          manager_id: string | null
          phone: string | null
          salary: number | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          annual_leave_days?: number
          created_at?: string
          department?: string | null
          email?: string | null
          employee_number: string
          employment_status?: Database["public"]["Enums"]["employment_status"]
          full_name: string
          hire_date?: string | null
          id?: string
          job_title?: string | null
          manager_id?: string | null
          phone?: string | null
          salary?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          annual_leave_days?: number
          created_at?: string
          department?: string | null
          email?: string | null
          employee_number?: string
          employment_status?: Database["public"]["Enums"]["employment_status"]
          full_name?: string
          hire_date?: string | null
          id?: string
          job_title?: string | null
          manager_id?: string | null
          phone?: string | null
          salary?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employees_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      epics: {
        Row: {
          color: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          project_id: string
          status: Database["public"]["Enums"]["task_status"]
          title: string
          updated_at: string
        }
        Insert: {
          color?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          project_id: string
          status?: Database["public"]["Enums"]["task_status"]
          title: string
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          project_id?: string
          status?: Database["public"]["Enums"]["task_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "epics_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          archived_at: string | null
          category: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          project_id: string | null
          receipt_url: string | null
          spent_at: string
          supplier_id: string | null
          updated_at: string
        }
        Insert: {
          amount: number
          archived_at?: string | null
          category: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          project_id?: string | null
          receipt_url?: string | null
          spent_at?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          archived_at?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          project_id?: string | null
          receipt_url?: string | null
          spent_at?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_ledger: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          description: string
          employee_id: string | null
          entry_date: string
          id: string
          kind: string
          payroll_run_id: string | null
          posted_at: string | null
          reference: string | null
          status: string
        }
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          description: string
          employee_id?: string | null
          entry_date?: string
          id?: string
          kind: string
          payroll_run_id?: string | null
          posted_at?: string | null
          reference?: string | null
          status?: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          description?: string
          employee_id?: string | null
          entry_date?: string
          id?: string
          kind?: string
          payroll_run_id?: string | null
          posted_at?: string | null
          reference?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "finance_ledger_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "finance_ledger_payroll_run_id_fkey"
            columns: ["payroll_run_id"]
            isOneToOne: false
            referencedRelation: "payroll_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      hr_weeks: {
        Row: {
          id: string
          note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          submitted_at: string | null
          user_id: string
          week_start: string
        }
        Insert: {
          id?: string
          note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string | null
          user_id: string
          week_start: string
        }
        Update: {
          id?: string
          note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string | null
          user_id?: string
          week_start?: string
        }
        Relationships: []
      }
      inventory_items: {
        Row: {
          archived_at: string | null
          category: string | null
          created_at: string
          id: string
          location: string | null
          name: string
          quantity: number
          reorder_level: number
          sku: string
          supplier_id: string | null
          unit: string
          unit_cost: number
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          category?: string | null
          created_at?: string
          id?: string
          location?: string | null
          name: string
          quantity?: number
          reorder_level?: number
          sku: string
          supplier_id?: string | null
          unit?: string
          unit_cost?: number
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          category?: string | null
          created_at?: string
          id?: string
          location?: string | null
          name?: string
          quantity?: number
          reorder_level?: number
          sku?: string
          supplier_id?: string | null
          unit?: string
          unit_cost?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_items_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_items: {
        Row: {
          created_at: string
          description: string
          id: string
          invoice_id: string
          line_total: number
          position: number
          quantity: number
          unit: string | null
          unit_price: number
        }
        Insert: {
          created_at?: string
          description: string
          id?: string
          invoice_id: string
          line_total?: number
          position?: number
          quantity?: number
          unit?: string | null
          unit_price?: number
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          invoice_id?: string
          line_total?: number
          position?: number
          quantity?: number
          unit?: string | null
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount_paid: number
          archived_at: string | null
          client_id: string | null
          created_at: string
          created_by: string | null
          currency: string
          discount: number
          due_date: string | null
          id: string
          invoice_number: string
          issue_date: string
          notes: string | null
          project_id: string | null
          quote_id: string | null
          status: Database["public"]["Enums"]["invoice_status"]
          subtotal: number
          tax_amount: number
          tax_rate: number
          total: number
          updated_at: string
        }
        Insert: {
          amount_paid?: number
          archived_at?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          discount?: number
          due_date?: string | null
          id?: string
          invoice_number: string
          issue_date?: string
          notes?: string | null
          project_id?: string | null
          quote_id?: string | null
          status?: Database["public"]["Enums"]["invoice_status"]
          subtotal?: number
          tax_amount?: number
          tax_rate?: number
          total?: number
          updated_at?: string
        }
        Update: {
          amount_paid?: number
          archived_at?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          discount?: number
          due_date?: string | null
          id?: string
          invoice_number?: string
          issue_date?: string
          notes?: string | null
          project_id?: string | null
          quote_id?: string | null
          status?: Database["public"]["Enums"]["invoice_status"]
          subtotal?: number
          tax_amount?: number
          tax_rate?: number
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          archived_at: string | null
          client_id: string | null
          company: string | null
          contact_name: string | null
          created_at: string
          created_by: string | null
          email: string | null
          estimated_value: number | null
          expected_close_date: string | null
          id: string
          notes: string | null
          owner_id: string | null
          phone: string | null
          probability: number
          source: string | null
          stage: Database["public"]["Enums"]["lead_stage"]
          title: string
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          client_id?: string | null
          company?: string | null
          contact_name?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          estimated_value?: number | null
          expected_close_date?: string | null
          id?: string
          notes?: string | null
          owner_id?: string | null
          phone?: string | null
          probability?: number
          source?: string | null
          stage?: Database["public"]["Enums"]["lead_stage"]
          title: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          client_id?: string | null
          company?: string | null
          contact_name?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          estimated_value?: number | null
          expected_close_date?: string | null
          id?: string
          notes?: string | null
          owner_id?: string | null
          phone?: string | null
          probability?: number
          source?: string | null
          stage?: Database["public"]["Enums"]["lead_stage"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leads_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_requests: {
        Row: {
          created_at: string
          days: number
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          employee_id: string | null
          end_date: string
          id: string
          leave_type: string
          reason: string | null
          start_date: string
          status: Database["public"]["Enums"]["leave_status"]
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          days?: number
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          employee_id?: string | null
          end_date: string
          id?: string
          leave_type?: string
          reason?: string | null
          start_date: string
          status?: Database["public"]["Enums"]["leave_status"]
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          days?: number
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          employee_id?: string | null
          end_date?: string
          id?: string
          leave_type?: string
          reason?: string | null
          start_date?: string
          status?: Database["public"]["Enums"]["leave_status"]
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leave_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      machines: {
        Row: {
          archived_at: string | null
          capacity_per_hour: number | null
          created_at: string
          id: string
          last_service_date: string | null
          location: string | null
          machine_type: string | null
          model: string | null
          name: string
          next_service_date: string | null
          notes: string | null
          status: Database["public"]["Enums"]["machine_status"]
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          capacity_per_hour?: number | null
          created_at?: string
          id?: string
          last_service_date?: string | null
          location?: string | null
          machine_type?: string | null
          model?: string | null
          name: string
          next_service_date?: string | null
          notes?: string | null
          status?: Database["public"]["Enums"]["machine_status"]
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          capacity_per_hour?: number | null
          created_at?: string
          id?: string
          last_service_date?: string | null
          location?: string | null
          machine_type?: string | null
          model?: string | null
          name?: string
          next_service_date?: string | null
          notes?: string | null
          status?: Database["public"]["Enums"]["machine_status"]
          updated_at?: string
        }
        Relationships: []
      }
      maintenance_schedules: {
        Row: {
          active: boolean
          archived_at: string | null
          asset_id: string | null
          assignee_id: string | null
          client_id: string | null
          created_at: string
          created_by: string | null
          frequency: string
          id: string
          last_done: string | null
          next_due: string | null
          notes: string | null
          title: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          archived_at?: string | null
          asset_id?: string | null
          assignee_id?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          frequency?: string
          id?: string
          last_done?: string | null
          next_due?: string | null
          notes?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          archived_at?: string | null
          asset_id?: string | null
          assignee_id?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          frequency?: string
          id?: string
          last_done?: string | null
          next_due?: string | null
          notes?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_schedules_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "client_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_schedules_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          category: string
          created_at: string
          id: string
          link: string | null
          read: boolean
          title: string
          user_id: string
        }
        Insert: {
          body?: string | null
          category?: string
          created_at?: string
          id?: string
          link?: string | null
          read?: boolean
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          category?: string
          created_at?: string
          id?: string
          link?: string | null
          read?: boolean
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          archived_at: string | null
          client_id: string | null
          created_at: string
          created_by: string | null
          id: string
          invoice_id: string | null
          method: Database["public"]["Enums"]["payment_method"]
          notes: string | null
          paid_at: string
          reference: string | null
        }
        Insert: {
          amount: number
          archived_at?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          invoice_id?: string | null
          method?: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          paid_at?: string
          reference?: string | null
        }
        Update: {
          amount?: number
          archived_at?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          invoice_id?: string | null
          method?: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          paid_at?: string
          reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_items: {
        Row: {
          adjustment_note: string | null
          allowance: number
          approved_hours: number
          basic_pay: number
          deductions: number
          employee_id: string
          employee_name: string
          gross_pay: number
          id: string
          napsa_employee: number
          napsa_employer: number
          net_pay: number
          nhima_employee: number
          nhima_employer: number
          overtime_hours: number
          overtime_pay: number
          paye: number
          rest_day_hours: number
          run_id: string
          user_id: string | null
        }
        Insert: {
          adjustment_note?: string | null
          allowance?: number
          approved_hours?: number
          basic_pay?: number
          deductions?: number
          employee_id: string
          employee_name: string
          gross_pay?: number
          id?: string
          napsa_employee?: number
          napsa_employer?: number
          net_pay?: number
          nhima_employee?: number
          nhima_employer?: number
          overtime_hours?: number
          overtime_pay?: number
          paye?: number
          rest_day_hours?: number
          run_id: string
          user_id?: string | null
        }
        Update: {
          adjustment_note?: string | null
          allowance?: number
          approved_hours?: number
          basic_pay?: number
          deductions?: number
          employee_id?: string
          employee_name?: string
          gross_pay?: number
          id?: string
          napsa_employee?: number
          napsa_employer?: number
          net_pay?: number
          nhima_employee?: number
          nhima_employer?: number
          overtime_hours?: number
          overtime_pay?: number
          paye?: number
          rest_day_hours?: number
          run_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payroll_items_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_items_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "payroll_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_runs: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          created_by: string | null
          id: string
          paid_at: string | null
          payment_reference: string | null
          period: string
          status: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          paid_at?: string | null
          payment_reference?: string | null
          period: string
          status?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          paid_at?: string | null
          payment_reference?: string | null
          period?: string
          status?: string
        }
        Relationships: []
      }
      payroll_settings: {
        Row: {
          bank_account_name: string | null
          id: boolean
          napsa_ceiling: number
          napsa_rate: number
          nhima_rate: number
          opening_balance_date: string | null
          opening_bank_balance: number | null
          overtime_after_hours: number
          overtime_rate: number
          paye_bands: Json
          rest_day_rate: number
          standard_week_hours: number
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          bank_account_name?: string | null
          id?: boolean
          napsa_ceiling?: number
          napsa_rate?: number
          nhima_rate?: number
          opening_balance_date?: string | null
          opening_bank_balance?: number | null
          overtime_after_hours?: number
          overtime_rate?: number
          paye_bands?: Json
          rest_day_rate?: number
          standard_week_hours?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          bank_account_name?: string | null
          id?: boolean
          napsa_ceiling?: number
          napsa_rate?: number
          nhima_rate?: number
          opening_balance_date?: string | null
          opening_bank_balance?: number | null
          overtime_after_hours?: number
          overtime_rate?: number
          paye_bands?: Json
          rest_day_rate?: number
          standard_week_hours?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      print_runs: {
        Row: {
          archived_at: string | null
          created_at: string
          ended_at: string | null
          id: string
          machine_id: string | null
          notes: string | null
          operator_id: string | null
          production_job_id: string
          sheets_planned: number
          sheets_printed: number
          started_at: string | null
          updated_at: string
          waste_sheets: number
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          ended_at?: string | null
          id?: string
          machine_id?: string | null
          notes?: string | null
          operator_id?: string | null
          production_job_id: string
          sheets_planned?: number
          sheets_printed?: number
          started_at?: string | null
          updated_at?: string
          waste_sheets?: number
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          ended_at?: string | null
          id?: string
          machine_id?: string | null
          notes?: string | null
          operator_id?: string | null
          production_job_id?: string
          sheets_planned?: number
          sheets_printed?: number
          started_at?: string | null
          updated_at?: string
          waste_sheets?: number
        }
        Relationships: [
          {
            foreignKeyName: "print_runs_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "machines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "print_runs_production_job_id_fkey"
            columns: ["production_job_id"]
            isOneToOne: false
            referencedRelation: "production_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      production_jobs: {
        Row: {
          archived_at: string | null
          client_id: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          finishing: string | null
          id: string
          job_number: string
          machine_id: string | null
          notes: string | null
          operator_id: string | null
          priority: Database["public"]["Enums"]["priority_level"]
          project_id: string | null
          quantity: number
          scheduled_end: string | null
          scheduled_start: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["job_status"]
          substrate: string | null
          title: string
          updated_at: string
          workstation_id: string | null
        }
        Insert: {
          archived_at?: string | null
          client_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          finishing?: string | null
          id?: string
          job_number: string
          machine_id?: string | null
          notes?: string | null
          operator_id?: string | null
          priority?: Database["public"]["Enums"]["priority_level"]
          project_id?: string | null
          quantity?: number
          scheduled_end?: string | null
          scheduled_start?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          substrate?: string | null
          title: string
          updated_at?: string
          workstation_id?: string | null
        }
        Update: {
          archived_at?: string | null
          client_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          finishing?: string | null
          id?: string
          job_number?: string
          machine_id?: string | null
          notes?: string | null
          operator_id?: string | null
          priority?: Database["public"]["Enums"]["priority_level"]
          project_id?: string | null
          quantity?: number
          scheduled_end?: string | null
          scheduled_start?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          substrate?: string | null
          title?: string
          updated_at?: string
          workstation_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "production_jobs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_jobs_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "machines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_jobs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_jobs_workstation_id_fkey"
            columns: ["workstation_id"]
            isOneToOne: false
            referencedRelation: "workstations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          job_title: string | null
          phone: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          job_title?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          job_title?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      project_milestones: {
        Row: {
          billing_amount: number | null
          completed: boolean
          completed_at: string | null
          created_at: string
          created_by: string | null
          due_date: string | null
          id: string
          phase_id: string | null
          project_id: string
          title: string
          updated_at: string
        }
        Insert: {
          billing_amount?: number | null
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          id?: string
          phase_id?: string | null
          project_id: string
          title: string
          updated_at?: string
        }
        Update: {
          billing_amount?: number | null
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          id?: string
          phase_id?: string | null
          project_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_milestones_phase_id_fkey"
            columns: ["phase_id"]
            isOneToOne: false
            referencedRelation: "project_phases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_milestones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_phases: {
        Row: {
          created_at: string
          created_by: string | null
          end_date: string | null
          id: string
          name: string
          position: number
          project_id: string
          start_date: string | null
          status: Database["public"]["Enums"]["task_status"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          id?: string
          name: string
          position?: number
          project_id: string
          start_date?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          id?: string
          name?: string
          position?: number
          project_id?: string
          start_date?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_phases_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          archived_at: string | null
          budget: number | null
          client_id: string | null
          code: string
          contract_value: number | null
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          health: Database["public"]["Enums"]["project_health"]
          id: string
          manager_id: string | null
          name: string
          planned_hours: number | null
          priority: Database["public"]["Enums"]["priority_level"]
          production_url: string | null
          progress: number
          project_type: Database["public"]["Enums"]["project_type"]
          quote_id: string | null
          repo_url: string | null
          staging_url: string | null
          start_date: string | null
          status: Database["public"]["Enums"]["project_status"]
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          budget?: number | null
          client_id?: string | null
          code: string
          contract_value?: number | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          health?: Database["public"]["Enums"]["project_health"]
          id?: string
          manager_id?: string | null
          name: string
          planned_hours?: number | null
          priority?: Database["public"]["Enums"]["priority_level"]
          production_url?: string | null
          progress?: number
          project_type?: Database["public"]["Enums"]["project_type"]
          quote_id?: string | null
          repo_url?: string | null
          staging_url?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          budget?: number | null
          client_id?: string | null
          code?: string
          contract_value?: number | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          health?: Database["public"]["Enums"]["project_health"]
          id?: string
          manager_id?: string | null
          name?: string
          planned_hours?: number | null
          priority?: Database["public"]["Enums"]["priority_level"]
          production_url?: string | null
          progress?: number
          project_type?: Database["public"]["Enums"]["project_type"]
          quote_id?: string | null
          repo_url?: string | null
          staging_url?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_order_items: {
        Row: {
          created_at: string
          description: string
          id: string
          inventory_item_id: string | null
          line_total: number
          purchase_order_id: string
          quantity: number
          unit_cost: number
        }
        Insert: {
          created_at?: string
          description: string
          id?: string
          inventory_item_id?: string | null
          line_total?: number
          purchase_order_id: string
          quantity?: number
          unit_cost?: number
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          inventory_item_id?: string | null
          line_total?: number
          purchase_order_id?: string
          quantity?: number
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "purchase_order_items_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_order_items_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "supplier_purchase_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_items: {
        Row: {
          created_at: string
          description: string
          id: string
          line_total: number
          position: number
          quantity: number
          quote_id: string
          unit: string | null
          unit_price: number
        }
        Insert: {
          created_at?: string
          description: string
          id?: string
          line_total?: number
          position?: number
          quantity?: number
          quote_id: string
          unit?: string | null
          unit_price?: number
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          line_total?: number
          position?: number
          quantity?: number
          quote_id?: string
          unit?: string | null
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "quote_items_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      quotes: {
        Row: {
          archived_at: string | null
          client_id: string | null
          created_at: string
          created_by: string | null
          currency: string
          discount: number
          id: string
          issue_date: string
          lead_id: string | null
          notes: string | null
          quote_number: string
          status: Database["public"]["Enums"]["quote_status"]
          subtotal: number
          tax_amount: number
          tax_rate: number
          title: string
          total: number
          updated_at: string
          valid_until: string | null
        }
        Insert: {
          archived_at?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          discount?: number
          id?: string
          issue_date?: string
          lead_id?: string | null
          notes?: string | null
          quote_number: string
          status?: Database["public"]["Enums"]["quote_status"]
          subtotal?: number
          tax_amount?: number
          tax_rate?: number
          title: string
          total?: number
          updated_at?: string
          valid_until?: string | null
        }
        Update: {
          archived_at?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          discount?: number
          id?: string
          issue_date?: string
          lead_id?: string | null
          notes?: string | null
          quote_number?: string
          status?: Database["public"]["Enums"]["quote_status"]
          subtotal?: number
          tax_amount?: number
          tax_rate?: number
          title?: string
          total?: number
          updated_at?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quotes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      releases: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          name: string | null
          notes: string | null
          project_id: string
          release_date: string | null
          status: Database["public"]["Enums"]["release_status"]
          updated_at: string
          version: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string | null
          notes?: string | null
          project_id: string
          release_date?: string | null
          status?: Database["public"]["Enums"]["release_status"]
          updated_at?: string
          version: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string | null
          notes?: string | null
          project_id?: string
          release_date?: string | null
          status?: Database["public"]["Enums"]["release_status"]
          updated_at?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "releases_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      salary_bands: {
        Row: {
          archived_at: string | null
          created_at: string
          grade: string
          id: string
          max_salary: number
          min_salary: number
          name: string
          notes: string | null
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          grade: string
          id?: string
          max_salary: number
          min_salary: number
          name: string
          notes?: string | null
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          grade?: string
          id?: string
          max_salary?: number
          min_salary?: number
          name?: string
          notes?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      sprints: {
        Row: {
          created_at: string
          created_by: string | null
          end_date: string | null
          goal: string | null
          id: string
          name: string
          project_id: string
          start_date: string | null
          status: Database["public"]["Enums"]["sprint_status"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          goal?: string | null
          id?: string
          name: string
          project_id: string
          start_date?: string | null
          status?: Database["public"]["Enums"]["sprint_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          end_date?: string | null
          goal?: string | null
          id?: string
          name?: string
          project_id?: string
          start_date?: string | null
          status?: Database["public"]["Enums"]["sprint_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sprints_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_movements: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          inventory_item_id: string
          movement_type: Database["public"]["Enums"]["movement_type"]
          notes: string | null
          production_job_id: string | null
          quantity: number
          reference: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          inventory_item_id: string
          movement_type: Database["public"]["Enums"]["movement_type"]
          notes?: string | null
          production_job_id?: string | null
          quantity: number
          reference?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          inventory_item_id?: string
          movement_type?: Database["public"]["Enums"]["movement_type"]
          notes?: string | null
          production_job_id?: string | null
          quantity?: number
          reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_production_job_id_fkey"
            columns: ["production_job_id"]
            isOneToOne: false
            referencedRelation: "production_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_purchase_orders: {
        Row: {
          archived_at: string | null
          created_at: string
          created_by: string | null
          currency: string
          expected_date: string | null
          id: string
          notes: string | null
          order_date: string
          po_number: string
          status: Database["public"]["Enums"]["po_status"]
          supplier_id: string | null
          total: number
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          expected_date?: string | null
          id?: string
          notes?: string | null
          order_date?: string
          po_number: string
          status?: Database["public"]["Enums"]["po_status"]
          supplier_id?: string | null
          total?: number
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          expected_date?: string | null
          id?: string
          notes?: string | null
          order_date?: string
          po_number?: string
          status?: Database["public"]["Enums"]["po_status"]
          supplier_id?: string | null
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_purchase_orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          active: boolean
          address: string | null
          archived_at: string | null
          category: string | null
          contact_name: string | null
          created_at: string
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          updated_at: string
        }
        Insert: {
          active?: boolean
          address?: string | null
          archived_at?: string | null
          category?: string | null
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          address?: string | null
          archived_at?: string | null
          category?: string | null
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      support_tickets: {
        Row: {
          archived_at: string | null
          assignee_id: string | null
          category: string | null
          client_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          priority: Database["public"]["Enums"]["priority_level"]
          project_id: string | null
          resolved_at: string | null
          sla_due_at: string | null
          status: Database["public"]["Enums"]["ticket_status"]
          subject: string
          ticket_number: string
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          assignee_id?: string | null
          category?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          priority?: Database["public"]["Enums"]["priority_level"]
          project_id?: string | null
          resolved_at?: string | null
          sla_due_at?: string | null
          status?: Database["public"]["Enums"]["ticket_status"]
          subject: string
          ticket_number: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          assignee_id?: string | null
          category?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          priority?: Database["public"]["Enums"]["priority_level"]
          project_id?: string | null
          resolved_at?: string | null
          sla_due_at?: string | null
          status?: Database["public"]["Enums"]["ticket_status"]
          subject?: string
          ticket_number?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_tickets_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      task_comments: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          id: string
          task_id: string
        }
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          id?: string
          task_id: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_comments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          archived_at: string | null
          assignee_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          epic_id: string | null
          estimated_hours: number | null
          id: string
          issue_type: Database["public"]["Enums"]["issue_type"]
          labels: string[]
          logged_hours: number | null
          phase_id: string | null
          position: number
          priority: Database["public"]["Enums"]["priority_level"]
          project_id: string | null
          release_id: string | null
          sprint_id: string | null
          status: Database["public"]["Enums"]["task_status"]
          story_points: number | null
          title: string
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          assignee_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          epic_id?: string | null
          estimated_hours?: number | null
          id?: string
          issue_type?: Database["public"]["Enums"]["issue_type"]
          labels?: string[]
          logged_hours?: number | null
          phase_id?: string | null
          position?: number
          priority?: Database["public"]["Enums"]["priority_level"]
          project_id?: string | null
          release_id?: string | null
          sprint_id?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          story_points?: number | null
          title: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          assignee_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          epic_id?: string | null
          estimated_hours?: number | null
          id?: string
          issue_type?: Database["public"]["Enums"]["issue_type"]
          labels?: string[]
          logged_hours?: number | null
          phase_id?: string | null
          position?: number
          priority?: Database["public"]["Enums"]["priority_level"]
          project_id?: string | null
          release_id?: string | null
          sprint_id?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          story_points?: number | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_epic_id_fkey"
            columns: ["epic_id"]
            isOneToOne: false
            referencedRelation: "epics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_phase_fk"
            columns: ["phase_id"]
            isOneToOne: false
            referencedRelation: "project_phases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_release_id_fkey"
            columns: ["release_id"]
            isOneToOne: false
            referencedRelation: "releases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_sprint_id_fkey"
            columns: ["sprint_id"]
            isOneToOne: false
            referencedRelation: "sprints"
            referencedColumns: ["id"]
          },
        ]
      }
      timesheets: {
        Row: {
          approved: boolean
          approved_at: string | null
          approved_by: string | null
          billable: boolean
          created_at: string
          description: string | null
          employee_id: string | null
          hours: number
          id: string
          project_id: string | null
          task_id: string | null
          updated_at: string
          user_id: string | null
          work_date: string
        }
        Insert: {
          approved?: boolean
          approved_at?: string | null
          approved_by?: string | null
          billable?: boolean
          created_at?: string
          description?: string | null
          employee_id?: string | null
          hours?: number
          id?: string
          project_id?: string | null
          task_id?: string | null
          updated_at?: string
          user_id?: string | null
          work_date?: string
        }
        Update: {
          approved?: boolean
          approved_at?: string | null
          approved_by?: string | null
          billable?: boolean
          created_at?: string
          description?: string | null
          employee_id?: string | null
          hours?: number
          id?: string
          project_id?: string | null
          task_id?: string | null
          updated_at?: string
          user_id?: string | null
          work_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "timesheets_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheets_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheets_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      workstations: {
        Row: {
          active: boolean
          archived_at: string | null
          created_at: string
          id: string
          machine_id: string | null
          name: string
          operator_id: string | null
          stage: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          archived_at?: string | null
          created_at?: string
          id?: string
          machine_id?: string | null
          name: string
          operator_id?: string | null
          stage?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          archived_at?: string | null
          created_at?: string
          id?: string
          machine_id?: string | null
          name?: string
          operator_id?: string | null
          stage?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workstations_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "machines"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      finance_remit: {
        Args: { entry: string; ref: string }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hr_action: { Args: { action: string; p: Json }; Returns: Json }
      hr_link_employee: {
        Args: { account: string; employee: string }
        Returns: undefined
      }
      hr_owns_paid_run: { Args: { run: string }; Returns: boolean }
      hr_paye: { Args: { bands: Json; taxable: number }; Returns: number }
      hr_workdays: { Args: { a: string; b: string }; Returns: number }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      link_client_portal: {
        Args: { _client_id: string; _email: string }
        Returns: undefined
      }
      notify_roles: {
        Args: {
          _body: string
          _category: string
          _link: string
          _roles: Database["public"]["Enums"]["app_role"][]
          _title: string
        }
        Returns: undefined
      }
      notify_user: {
        Args: {
          _body: string
          _category: string
          _link: string
          _title: string
          _user_id: string
        }
        Returns: undefined
      }
      unlink_client_portal: { Args: { _client_id: string }; Returns: undefined }
    }
    Enums: {
      app_role:
        | "super_admin"
        | "managing_director"
        | "creative_director"
        | "production_manager"
        | "graphic_designer"
        | "brand_specialist"
        | "sales_executive"
        | "marketing_officer"
        | "receptionist"
        | "finance_officer"
        | "inventory_officer"
        | "machine_operator"
        | "print_operator"
        | "driver"
        | "customer"
      approval_status: "pending" | "approved" | "changes_requested" | "rejected"
      client_status: "prospect" | "active" | "inactive" | "archived"
      employment_status: "active" | "probation" | "suspended" | "terminated"
      invoice_status: "draft" | "sent" | "partial" | "paid" | "overdue" | "void"
      issue_type: "story" | "task" | "bug" | "spike" | "chore"
      job_status:
        | "queued"
        | "prepress"
        | "printing"
        | "finishing"
        | "quality_check"
        | "completed"
        | "cancelled"
      lead_stage:
        | "new"
        | "contacted"
        | "qualified"
        | "proposal"
        | "won"
        | "lost"
      leave_status: "pending" | "approved" | "rejected" | "cancelled"
      machine_status: "idle" | "running" | "maintenance" | "offline"
      movement_type: "in" | "out" | "adjustment" | "waste"
      payment_method:
        | "cash"
        | "bank_transfer"
        | "mobile_money"
        | "card"
        | "cheque"
        | "other"
      po_status: "draft" | "sent" | "partial" | "received" | "cancelled"
      priority_level: "low" | "medium" | "high" | "urgent"
      project_health: "on_track" | "at_risk" | "off_track"
      project_status:
        | "planning"
        | "in_progress"
        | "on_hold"
        | "review"
        | "completed"
        | "cancelled"
      project_type:
        | "software"
        | "erp_implementation"
        | "cloud_infrastructure"
        | "cybersecurity"
        | "managed_support"
        | "consulting"
        | "branding_creative"
        | "print_production"
        | "hybrid"
      quote_status: "draft" | "sent" | "accepted" | "rejected" | "expired"
      release_status: "planned" | "in_progress" | "released" | "cancelled"
      sprint_status: "planned" | "active" | "completed"
      task_status:
        | "backlog"
        | "todo"
        | "in_progress"
        | "blocked"
        | "review"
        | "done"
      ticket_status:
        | "open"
        | "triaged"
        | "in_progress"
        | "waiting_client"
        | "resolved"
        | "closed"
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
      app_role: [
        "super_admin",
        "managing_director",
        "creative_director",
        "production_manager",
        "graphic_designer",
        "brand_specialist",
        "sales_executive",
        "marketing_officer",
        "receptionist",
        "finance_officer",
        "inventory_officer",
        "machine_operator",
        "print_operator",
        "driver",
        "customer",
      ],
      approval_status: ["pending", "approved", "changes_requested", "rejected"],
      client_status: ["prospect", "active", "inactive", "archived"],
      employment_status: ["active", "probation", "suspended", "terminated"],
      invoice_status: ["draft", "sent", "partial", "paid", "overdue", "void"],
      issue_type: ["story", "task", "bug", "spike", "chore"],
      job_status: [
        "queued",
        "prepress",
        "printing",
        "finishing",
        "quality_check",
        "completed",
        "cancelled",
      ],
      lead_stage: ["new", "contacted", "qualified", "proposal", "won", "lost"],
      leave_status: ["pending", "approved", "rejected", "cancelled"],
      machine_status: ["idle", "running", "maintenance", "offline"],
      movement_type: ["in", "out", "adjustment", "waste"],
      payment_method: [
        "cash",
        "bank_transfer",
        "mobile_money",
        "card",
        "cheque",
        "other",
      ],
      po_status: ["draft", "sent", "partial", "received", "cancelled"],
      priority_level: ["low", "medium", "high", "urgent"],
      project_health: ["on_track", "at_risk", "off_track"],
      project_status: [
        "planning",
        "in_progress",
        "on_hold",
        "review",
        "completed",
        "cancelled",
      ],
      project_type: [
        "software",
        "erp_implementation",
        "cloud_infrastructure",
        "cybersecurity",
        "managed_support",
        "consulting",
        "branding_creative",
        "print_production",
        "hybrid",
      ],
      quote_status: ["draft", "sent", "accepted", "rejected", "expired"],
      release_status: ["planned", "in_progress", "released", "cancelled"],
      sprint_status: ["planned", "active", "completed"],
      task_status: [
        "backlog",
        "todo",
        "in_progress",
        "blocked",
        "review",
        "done",
      ],
      ticket_status: [
        "open",
        "triaged",
        "in_progress",
        "waiting_client",
        "resolved",
        "closed",
      ],
    },
  },
} as const
