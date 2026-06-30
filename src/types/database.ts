export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

export type RoomStatus = 'active' | 'expiring_soon' | 'expired' | 'deleted'
export type LifespanType = '1_day' | '1_week' | '1_month' | '1_year' | 'permanent' | 'custom'
export type MemberRole = 'owner' | 'member'
export type Recurrence = 'none' | 'daily' | 'weekly'
export type TaskStatus = 'pending' | 'completed' | 'missed'
export type ViewMode = 'keep' | 'view_once'
export type NoteType = 'freeform' | 'checklist'
export type TaskSource = 'suggested' | 'custom'

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          display_name: string
          avatar_url: string | null
          email: string
          created_at: string
          deleted_at: string | null
        }
        Insert: Omit<Database['public']['Tables']['users']['Row'], 'created_at'>
        Update: Partial<Database['public']['Tables']['users']['Insert']>
      }
      themes: {
        Row: {
          id: string
          key: string
          display_name: string
          token_set: Json
        }
        Insert: Omit<Database['public']['Tables']['themes']['Row'], 'id'>
        Update: Partial<Database['public']['Tables']['themes']['Insert']>
      }
      rooms: {
        Row: {
          id: string
          name: string
          theme_id: string
          owner_id: string
          lifespan_type: LifespanType
          expires_at: string | null
          status: RoomStatus
          member_limit: number | null
          anyone_can_invite: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['rooms']['Row'], 'id' | 'created_at' | 'status'> & {
          status?: RoomStatus
        }
        Update: Partial<Database['public']['Tables']['rooms']['Insert']>
      }
      room_members: {
        Row: {
          id: string
          room_id: string
          user_id: string
          role: MemberRole
          joined_at: string
          invited_by: string | null
        }
        Insert: Omit<Database['public']['Tables']['room_members']['Row'], 'id' | 'joined_at'>
        Update: Partial<Database['public']['Tables']['room_members']['Insert']>
      }
      invites: {
        Row: {
          id: string
          room_id: string
          code: string
          created_by: string
          expires_at: string
          max_uses: number | null
          uses_count: number
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['invites']['Row'], 'id' | 'uses_count' | 'created_at'>
        Update: Partial<Database['public']['Tables']['invites']['Insert']>
      }
      messages: {
        Row: {
          id: string
          room_id: string
          sender_id: string
          content: string | null
          media_id: string | null
          created_at: string
          edited_at: string | null
          deleted_at: string | null
        }
        Insert: Omit<Database['public']['Tables']['messages']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['messages']['Insert']>
      }
      notes: {
        Row: {
          id: string
          room_id: string
          created_by: string
          title: string
          body: string | null
          type: NoteType
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['notes']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['notes']['Insert']>
      }
      note_items: {
        Row: {
          id: string
          note_id: string
          content: string
          is_checked: boolean
          checked_by: string | null
          position: number
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['note_items']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['note_items']['Insert']>
      }
      note_comments: {
        Row: {
          id: string
          note_id: string
          user_id: string
          content: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['note_comments']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['note_comments']['Insert']>
      }
      tasks: {
        Row: {
          id: string
          room_id: string
          title: string
          description: string | null
          assignee_id: string | null
          created_by: string
          due_at: string | null
          recurrence: Recurrence
          source: TaskSource
          is_active: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['tasks']['Row'], 'id' | 'created_at' | 'is_active'>
        Update: Partial<Database['public']['Tables']['tasks']['Insert']>
      }
      task_instances: {
        Row: {
          id: string
          task_id: string
          room_id: string
          scheduled_for: string
          completed_at: string | null
          completed_by: string | null
          status: TaskStatus
        }
        Insert: Omit<Database['public']['Tables']['task_instances']['Row'], 'id' | 'status'>
        Update: Partial<Database['public']['Tables']['task_instances']['Insert']>
      }
      task_comments: {
        Row: {
          id: string
          task_instance_id: string
          user_id: string
          content: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['task_comments']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['task_comments']['Insert']>
      }
      nudges: {
        Row: {
          id: string
          task_instance_id: string
          sent_by: string
          sent_to: string
          sent_at: string
        }
        Insert: Omit<Database['public']['Tables']['nudges']['Row'], 'id' | 'sent_at'>
        Update: never
      }
      room_scores: {
        Row: {
          id: string
          room_id: string
          user_id: string
          date: string
          tasks_assigned: number
          tasks_completed: number
          points: number
        }
        Insert: Omit<Database['public']['Tables']['room_scores']['Row'], 'id'>
        Update: Partial<Database['public']['Tables']['room_scores']['Insert']>
      }
      media: {
        Row: {
          id: string
          room_id: string
          uploaded_by: string
          storage_path: string
          view_mode: ViewMode
          viewed_at: string | null
          is_deleted: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['media']['Row'], 'id' | 'created_at' | 'is_deleted'>
        Update: Partial<Database['public']['Tables']['media']['Insert']>
      }
      push_subscriptions: {
        Row: {
          id: string
          user_id: string
          endpoint: string
          keys: Json
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['push_subscriptions']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['push_subscriptions']['Insert']>
      }
      notification_preferences: {
        Row: {
          id: string
          user_id: string
          room_id: string | null
          chat_notifications: 'all' | 'smart' | 'none'
          task_nudges: boolean
          room_expiry: boolean
        }
        Insert: Omit<Database['public']['Tables']['notification_preferences']['Row'], 'id'>
        Update: Partial<Database['public']['Tables']['notification_preferences']['Insert']>
      }
    }
    Functions: {
      create_room: {
        Args: {
          p_name: string
          p_theme_id: string
          p_lifespan_type: string
          p_expires_at?: string | null
        }
        Returns: string
      }
      join_room_via_invite: {
        Args: { p_code: string }
        Returns: string
      }
      get_invite_preview: {
        Args: { p_code: string }
        Returns: Json
      }
    }
  }
}

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row']
