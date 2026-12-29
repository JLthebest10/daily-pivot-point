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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      api_tokens: {
        Row: {
          created_at: string
          id: string
          last_used_at: string | null
          name: string
          revoked_at: string | null
          token_hash: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_used_at?: string | null
          name?: string
          revoked_at?: string | null
          token_hash: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_used_at?: string | null
          name?: string
          revoked_at?: string | null
          token_hash?: string
          user_id?: string
        }
        Relationships: []
      }
      background_presets: {
        Row: {
          created_at: string
          id: string
          name: string
          settings: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          settings: NonNullable<Json>
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          settings?: NonNullable<Json>
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "background_presets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bag_items: {
        Row: {
          active: boolean
          category: string | null
          created_at: string
          icon: string | null
          id: string
          is_fixed: boolean
          name: string
          order_index: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string | null
          created_at?: string
          icon?: string | null
          id?: string
          is_fixed?: boolean
          name: string
          order_index?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          category?: string | null
          created_at?: string
          icon?: string | null
          id?: string
          is_fixed?: boolean
          name?: string
          order_index?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      bag_list_items: {
        Row: {
          category: string | null
          checked: boolean
          created_at: string
          icon: string | null
          id: string
          list_id: string
          name: string
          order_index: number
          source_item_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          checked?: boolean
          created_at?: string
          icon?: string | null
          id?: string
          list_id: string
          name: string
          order_index?: number
          source_item_id?: string | null
          user_id: string
        }
        Update: {
          category?: string | null
          checked?: boolean
          created_at?: string
          icon?: string | null
          id?: string
          list_id?: string
          name?: string
          order_index?: number
          source_item_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bag_list_items_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "bag_lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bag_list_items_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "bag_items"
            referencedColumns: ["id"]
          },
        ]
      }
      bag_lists: {
        Row: {
          created_at: string
          date: string
          id: string
          note: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          id?: string
          note?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          note?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      bank_accounts: {
        Row: {
          account_id: string
          balance: number
          connection_id: string
          created_at: string
          id: string
          name: string
          number: string | null
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          balance?: number
          connection_id: string
          created_at?: string
          id?: string
          name?: string
          number?: string | null
          type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_id?: string
          balance?: number
          connection_id?: string
          created_at?: string
          id?: string
          name?: string
          number?: string | null
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bank_accounts_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "bank_connections"
            referencedColumns: ["id"]
          },
        ]
      }
      bank_connections: {
        Row: {
          created_at: string
          id: string
          institution_name: string
          item_id: string
          last_synced_at: string | null
          provider: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          institution_name?: string
          item_id: string
          last_synced_at?: string | null
          provider?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          institution_name?: string
          item_id?: string
          last_synced_at?: string | null
          provider?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      body_photos: {
        Row: {
          created_at: string
          date: string
          id: string
          note: string | null
          path: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date?: string
          id?: string
          note?: string | null
          path: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          note?: string | null
          path?: string
          user_id?: string
        }
        Relationships: []
      }
      calorie_days: {
        Row: {
          add_exercise: boolean
          bmr: number
          created_at: string
          date: string
          id: string
          kcal_goal: number | null
          tdee: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          add_exercise?: boolean
          bmr?: number
          created_at?: string
          date: string
          id?: string
          kcal_goal?: number | null
          tdee?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          add_exercise?: boolean
          bmr?: number
          created_at?: string
          date?: string
          id?: string
          kcal_goal?: number | null
          tdee?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      calorie_entries: {
        Row: {
          carbs: number | null
          category: string
          created_at: string
          date: string
          description: string | null
          duration_min: number | null
          fat: number | null
          id: string
          is_free: boolean
          kcal: number
          kind: string
          name: string
          note: string | null
          protein: number | null
          quantity: string | null
          time: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          carbs?: number | null
          category?: string
          created_at?: string
          date?: string
          description?: string | null
          duration_min?: number | null
          fat?: number | null
          id?: string
          is_free?: boolean
          kcal?: number
          kind?: string
          name?: string
          note?: string | null
          protein?: number | null
          quantity?: string | null
          time?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          carbs?: number | null
          category?: string
          created_at?: string
          date?: string
          description?: string | null
          duration_min?: number | null
          fat?: number | null
          id?: string
          is_free?: boolean
          kcal?: number
          kind?: string
          name?: string
          note?: string | null
          protein?: number | null
          quantity?: string | null
          time?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      calorie_profiles: {
        Row: {
          activity_level: string
          add_exercise: boolean
          age: number | null
          bmr: number | null
          bmr_manual: boolean
          body_fat: number | null
          created_at: string
          daily_kcal_goal: number | null
          desired_deficit: number | null
          goal_body_fat: number | null
          goal_weight: number | null
          height_cm: number | null
          id: string
          name: string | null
          sex: string
          start_body_fat: number | null
          start_weight: number | null
          updated_at: string
          user_id: string
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          activity_level?: string
          add_exercise?: boolean
          age?: number | null
          bmr?: number | null
          bmr_manual?: boolean
          body_fat?: number | null
          created_at?: string
          daily_kcal_goal?: number | null
          desired_deficit?: number | null
          goal_body_fat?: number | null
          goal_weight?: number | null
          height_cm?: number | null
          id?: string
          name?: string | null
          sex?: string
          start_body_fat?: number | null
          start_weight?: number | null
          updated_at?: string
          user_id: string
          weight_kg?: number | null
        }
        Update: {
          activity_level?: string
          add_exercise?: boolean
          age?: number | null
          bmr?: number | null
          bmr_manual?: boolean
          body_fat?: number | null
          created_at?: string
          daily_kcal_goal?: number | null
          desired_deficit?: number | null
          goal_body_fat?: number | null
          goal_weight?: number | null
          height_cm?: number | null
          id?: string
          name?: string | null
          sex?: string
          start_body_fat?: number | null
          start_weight?: number | null
          updated_at?: string
          user_id?: string
          weight_kg?: number | null
        }
        Relationships: []
      }
      card_expenses: {
        Row: {
          amount: number
          category: string | null
          created_at: string
          date: string
          description: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string | null
          created_at?: string
          date?: string
          description: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          category?: string | null
          created_at?: string
          date?: string
          description?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      card_settings: {
        Row: {
          closing_day: number
          created_at: string
          credit_limit: number
          due_day: number
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          closing_day?: number
          created_at?: string
          credit_limit?: number
          due_day?: number
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          closing_day?: number
          created_at?: string
          credit_limit?: number
          due_day?: number
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_item_exclusions: {
        Row: {
          created_at: string
          date: string
          id: string
          item_id: string
          item_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          id?: string
          item_id: string
          item_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          item_id?: string
          item_type?: string
          user_id?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          add_alarm: boolean
          category: string
          color: string
          created_at: string
          date: string
          description: string | null
          duration_min: number
          id: string
          importance: string
          location: string | null
          reminder_min: number | null
          repeat: string
          start_time: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          add_alarm?: boolean
          category?: string
          color?: string
          created_at?: string
          date: string
          description?: string | null
          duration_min?: number
          id?: string
          importance?: string
          location?: string | null
          reminder_min?: number | null
          repeat?: string
          start_time?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          add_alarm?: boolean
          category?: string
          color?: string
          created_at?: string
          date?: string
          description?: string | null
          duration_min?: number
          id?: string
          importance?: string
          location?: string | null
          reminder_min?: number | null
          repeat?: string
          start_time?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      exercise_library: {
        Row: {
          created_at: string
          default_reps: string
          default_rest_sec: number
          default_sets: number
          description: string | null
          equipment: string | null
          id: string
          media_path: string | null
          media_type: string | null
          muscle_group: string | null
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_reps?: string
          default_rest_sec?: number
          default_sets?: number
          description?: string | null
          equipment?: string | null
          id?: string
          media_path?: string | null
          media_type?: string | null
          muscle_group?: string | null
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          default_reps?: string
          default_rest_sec?: number
          default_sets?: number
          description?: string | null
          equipment?: string | null
          id?: string
          media_path?: string | null
          media_type?: string | null
          muscle_group?: string | null
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      exercise_sets: {
        Row: {
          created_at: string
          date: string
          done: boolean
          done_sec: number | null
          exercise_id: string
          id: string
          library_id: string | null
          note: string | null
          reps: number
          rir: number | null
          session_id: string
          set_number: number
          user_id: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date?: string
          done?: boolean
          done_sec?: number | null
          exercise_id: string
          id?: string
          library_id?: string | null
          note?: string | null
          reps?: number
          rir?: number | null
          session_id: string
          set_number?: number
          user_id: string
          weight?: number
        }
        Update: {
          created_at?: string
          date?: string
          done?: boolean
          done_sec?: number | null
          exercise_id?: string
          id?: string
          library_id?: string | null
          note?: string | null
          reps?: number
          rir?: number | null
          session_id?: string
          set_number?: number
          user_id?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "exercise_sets_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercise_sets_library_id_fkey"
            columns: ["library_id"]
            isOneToOne: false
            referencedRelation: "exercise_library"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercise_sets_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "workout_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      exercises: {
        Row: {
          archived: boolean
          created_at: string
          id: string
          library_id: string | null
          name: string
          note: string | null
          order_index: number
          rest_sec: number
          target_reps: number
          target_reps_text: string | null
          target_sets: number
          user_id: string
          workout_id: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          created_at?: string
          id?: string
          library_id?: string | null
          name: string
          note?: string | null
          order_index?: number
          rest_sec?: number
          target_reps?: number
          target_reps_text?: string | null
          target_sets?: number
          user_id: string
          workout_id: string
        }
        Update: {
          archived?: boolean
          created_at?: string
          id?: string
          library_id?: string | null
          name?: string
          note?: string | null
          order_index?: number
          rest_sec?: number
          target_reps?: number
          target_reps_text?: string | null
          target_sets?: number
          user_id?: string
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercises_library_id_fkey"
            columns: ["library_id"]
            isOneToOne: false
            referencedRelation: "exercise_library"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exercises_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      flashcard_topics: {
        Row: {
          archived: boolean
          category: string | null
          completed_at: string | null
          created_at: string
          deadline: string | null
          id: string
          name: string
          notes: string | null
          priority: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          category?: string | null
          completed_at?: string | null
          created_at?: string
          deadline?: string | null
          id?: string
          name: string
          notes?: string | null
          priority?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          archived?: boolean
          category?: string | null
          completed_at?: string | null
          created_at?: string
          deadline?: string | null
          id?: string
          name?: string
          notes?: string | null
          priority?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      flashcards: {
        Row: {
          back: string
          created_at: string
          front: string
          id: string
          order_index: number
          topic_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          back: string
          created_at?: string
          front: string
          id?: string
          order_index?: number
          topic_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          back?: string
          created_at?: string
          front?: string
          id?: string
          order_index?: number
          topic_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "flashcards_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "flashcard_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      future_expenses: {
        Row: {
          amount: number
          created_at: string
          done: boolean
          id: string
          name: string
          note: string | null
          photo_path: string | null
          saved: number
          target_date: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          done?: boolean
          id?: string
          name: string
          note?: string | null
          photo_path?: string | null
          saved?: number
          target_date?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          done?: boolean
          id?: string
          name?: string
          note?: string | null
          photo_path?: string | null
          saved?: number
          target_date?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      goals: {
        Row: {
          category: string
          created_at: string
          current_value: number
          deadline: string | null
          id: string
          name: string
          start_value: number
          target_value: number
          unit: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          current_value?: number
          deadline?: string | null
          id?: string
          name: string
          start_value?: number
          target_value?: number
          unit?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          current_value?: number
          deadline?: string | null
          id?: string
          name?: string
          start_value?: number
          target_value?: number
          unit?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      guitar_custom_chords: {
        Row: {
          base_fret: number | null
          category: string | null
          created_at: string
          fingers: string | null
          frets: string
          id: string
          name: string
          note: string | null
          positions: Json | null
          strings: Json | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          base_fret?: number | null
          category?: string | null
          created_at?: string
          fingers?: string | null
          frets: string
          id?: string
          name: string
          note?: string | null
          positions?: Json | null
          strings?: Json | null
          updated_at?: string
          user_id: string
        }
        Update: {
          base_fret?: number | null
          category?: string | null
          created_at?: string
          fingers?: string | null
          frets?: string
          id?: string
          name?: string
          note?: string | null
          positions?: Json | null
          strings?: Json | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      guitar_offline_videos: {
        Row: {
          completed_at: string | null
          created_at: string
          device_id: string
          device_label: string | null
          error: string | null
          id: string
          local_key: string
          original_url: string | null
          size_bytes: number | null
          song_id: string
          source: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          device_id: string
          device_label?: string | null
          error?: string | null
          id?: string
          local_key: string
          original_url?: string | null
          size_bytes?: number | null
          song_id: string
          source?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          device_id?: string
          device_label?: string | null
          error?: string | null
          id?: string
          local_key?: string
          original_url?: string | null
          size_bytes?: number | null
          song_id?: string
          source?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "guitar_offline_videos_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "guitar_songs"
            referencedColumns: ["id"]
          },
        ]
      }
      guitar_songs: {
        Row: {
          artist: string | null
          chord_mode: string
          chords: NonNullable<Json>
          created_at: string
          difficulty: string | null
          favorite: boolean
          id: string
          lyrics: string | null
          notes: string | null
          sections: NonNullable<Json>
          song_key: string | null
          title: string
          updated_at: string
          user_id: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          artist?: string | null
          chord_mode?: string
          chords?: NonNullable<Json>
          created_at?: string
          difficulty?: string | null
          favorite?: boolean
          id?: string
          lyrics?: string | null
          notes?: string | null
          sections?: NonNullable<Json>
          song_key?: string | null
          title: string
          updated_at?: string
          user_id: string
          video_url?: string | null
        }
        Update: {
          artist?: string | null
          chord_mode?: string
          chords?: NonNullable<Json>
          created_at?: string
          difficulty?: string | null
          favorite?: boolean
          id?: string
          lyrics?: string | null
          notes?: string | null
          sections?: NonNullable<Json>
          song_key?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          video_url?: string | null
        }
        Relationships: []
      }
      habit_completions: {
        Row: {
          created_at: string
          date: string
          habit_id: string
          id: string
          user_id: string
          value: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          habit_id: string
          id?: string
          user_id: string
          value?: number
        }
        Update: {
          created_at?: string
          date?: string
          habit_id?: string
          id?: string
          user_id?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "habit_completions_habit_id_fkey"
            columns: ["habit_id"]
            isOneToOne: false
            referencedRelation: "habits"
            referencedColumns: ["id"]
          },
        ]
      }
      habits: {
        Row: {
          anchor_date: string | null
          archived: boolean
          category: string
          color: string
          created_at: string
          days: number[]
          icon: string
          id: string
          interval_days: number
          name: string
          note: string | null
          schedule_type: string
          target: number
          time: string | null
          unit: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          anchor_date?: string | null
          archived?: boolean
          category?: string
          color?: string
          created_at?: string
          days?: number[]
          icon?: string
          id?: string
          interval_days?: number
          name: string
          note?: string | null
          schedule_type?: string
          target?: number
          time?: string | null
          unit?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          anchor_date?: string | null
          archived?: boolean
          category?: string
          color?: string
          created_at?: string
          days?: number[]
          icon?: string
          id?: string
          interval_days?: number
          name?: string
          note?: string | null
          schedule_type?: string
          target?: number
          time?: string | null
          unit?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      meal_logs: {
        Row: {
          created_at: string
          date: string
          id: string
          meal_id: string
          option_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date?: string
          id?: string
          meal_id: string
          option_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          meal_id?: string
          option_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_logs_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "meals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_logs_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "meal_options"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_options: {
        Row: {
          created_at: string
          id: string
          kcal: number | null
          meal_id: string
          name: string
          note: string | null
          order_index: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kcal?: number | null
          meal_id: string
          name: string
          note?: string | null
          order_index?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kcal?: number | null
          meal_id?: string
          name?: string
          note?: string | null
          order_index?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_options_meal_id_fkey"
            columns: ["meal_id"]
            isOneToOne: false
            referencedRelation: "meals"
            referencedColumns: ["id"]
          },
        ]
      }
      meals: {
        Row: {
          archived: boolean
          created_at: string
          days: number[]
          id: string
          kcal: number | null
          name: string
          note: string | null
          time: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          created_at?: string
          days?: number[]
          id?: string
          kcal?: number | null
          name: string
          note?: string | null
          time?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          archived?: boolean
          created_at?: string
          days?: number[]
          id?: string
          kcal?: number | null
          name?: string
          note?: string | null
          time?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pet_records: {
        Row: {
          created_at: string
          date: string
          id: string
          notes: string | null
          pet_id: string
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date?: string
          id?: string
          notes?: string | null
          pet_id: string
          title: string
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          notes?: string | null
          pet_id?: string
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_records_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_weights: {
        Row: {
          created_at: string
          date: string
          id: string
          pet_id: string
          user_id: string
          weight_kg: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date?: string
          id?: string
          pet_id: string
          user_id: string
          weight_kg: number
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          pet_id?: string
          user_id?: string
          weight_kg?: number
        }
        Relationships: [
          {
            foreignKeyName: "pet_weights_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      pets: {
        Row: {
          birth_date: string | null
          created_at: string
          id: string
          name: string
          notes: string | null
          photo_url: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          photo_url?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          birth_date?: string | null
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          photo_url?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_settings: Json | null
          avatar_url: string | null
          background_color: string | null
          background_settings: NonNullable<Json>
          created_at: string
          glass_opacity: number
          hidden_modules: string[]
          home_layout: Json | null
          id: string
          modules: string[]
          monthly_savings_goal: number
          name: string
          onboarded: boolean
          primary_color: string | null
          theme: string
          updated_at: string
          weekly_workout_goal: number
        }
        ComputedFields: never
        Insert: {
          avatar_settings?: Json | null
          avatar_url?: string | null
          background_color?: string | null
          background_settings?: NonNullable<Json>
          created_at?: string
          glass_opacity?: number
          hidden_modules?: string[]
          home_layout?: Json | null
          id: string
          modules?: string[]
          monthly_savings_goal?: number
          name?: string
          onboarded?: boolean
          primary_color?: string | null
          theme?: string
          updated_at?: string
          weekly_workout_goal?: number
        }
        Update: {
          avatar_settings?: Json | null
          avatar_url?: string | null
          background_color?: string | null
          background_settings?: NonNullable<Json>
          created_at?: string
          glass_opacity?: number
          hidden_modules?: string[]
          home_layout?: Json | null
          id?: string
          modules?: string[]
          monthly_savings_goal?: number
          name?: string
          onboarded?: boolean
          primary_color?: string | null
          theme?: string
          updated_at?: string
          weekly_workout_goal?: number
        }
        Relationships: []
      }
      purchases: {
        Row: {
          amount: number
          category: string
          created_at: string
          date: string
          id: string
          note: string | null
          product: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string
          created_at?: string
          date?: string
          id?: string
          note?: string | null
          product: string
          user_id: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          date?: string
          id?: string
          note?: string | null
          product?: string
          user_id?: string
        }
        Relationships: []
      }
      saved_meals: {
        Row: {
          carbs: number | null
          category: string
          created_at: string
          description: string | null
          fat: number | null
          id: string
          kcal: number
          name: string
          protein: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          carbs?: number | null
          category?: string
          created_at?: string
          description?: string | null
          fat?: number | null
          id?: string
          kcal?: number
          name: string
          protein?: number | null
          user_id: string
        }
        Update: {
          carbs?: number | null
          category?: string
          created_at?: string
          description?: string | null
          fat?: number | null
          id?: string
          kcal?: number
          name?: string
          protein?: number | null
          user_id?: string
        }
        Relationships: []
      }
      savings: {
        Row: {
          amount: number
          created_at: string
          current: number
          date: string
          id: string
          name: string
          note: string | null
          photo_path: string | null
          target: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          current?: number
          date?: string
          id?: string
          name?: string
          note?: string | null
          photo_path?: string | null
          target?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          current?: number
          date?: string
          id?: string
          name?: string
          note?: string | null
          photo_path?: string | null
          target?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      shopping_items: {
        Row: {
          bought: boolean
          created_at: string
          id: string
          name: string
          note: string | null
          order_index: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bought?: boolean
          created_at?: string
          id?: string
          name: string
          note?: string | null
          order_index?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          bought?: boolean
          created_at?: string
          id?: string
          name?: string
          note?: string | null
          order_index?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      store_debts: {
        Row: {
          amount: number
          created_at: string
          date: string
          id: string
          item: string
          note: string | null
          paid: boolean
          paid_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          date?: string
          id?: string
          item: string
          note?: string | null
          paid?: boolean
          paid_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          date?: string
          id?: string
          item?: string
          note?: string | null
          paid?: boolean
          paid_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      student_assessments: {
        Row: {
          body_fat: number | null
          created_at: string
          date: string
          id: string
          next_date: string | null
          notes: string | null
          student_id: string
          user_id: string
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          body_fat?: number | null
          created_at?: string
          date?: string
          id?: string
          next_date?: string | null
          notes?: string | null
          student_id: string
          user_id: string
          weight_kg?: number | null
        }
        Update: {
          body_fat?: number | null
          created_at?: string
          date?: string
          id?: string
          next_date?: string | null
          notes?: string | null
          student_id?: string
          user_id?: string
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "student_assessments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_payments: {
        Row: {
          amount: number
          created_at: string
          date: string
          id: string
          method: string | null
          note: string | null
          ref_month: string | null
          student_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          date?: string
          id?: string
          method?: string | null
          note?: string | null
          ref_month?: string | null
          student_id: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          date?: string
          id?: string
          method?: string | null
          note?: string | null
          ref_month?: string | null
          student_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_payments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          active: boolean
          created_at: string
          due_day: number
          id: string
          monthly_fee: number
          name: string
          notes: string | null
          phone: string | null
          plan: string | null
          start_date: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          due_day?: number
          id?: string
          monthly_fee?: number
          name: string
          notes?: string | null
          phone?: string | null
          plan?: string | null
          start_date?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          due_day?: number
          id?: string
          monthly_fee?: number
          name?: string
          notes?: string | null
          phone?: string | null
          plan?: string | null
          start_date?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          add_alarm: boolean
          category: string
          created_at: string
          done: boolean
          due_date: string | null
          due_time: string | null
          id: string
          note: string | null
          priority: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          add_alarm?: boolean
          category?: string
          created_at?: string
          done?: boolean
          due_date?: string | null
          due_time?: string | null
          id?: string
          note?: string | null
          priority?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          add_alarm?: boolean
          category?: string
          created_at?: string
          done?: boolean
          due_date?: string | null
          due_time?: string | null
          id?: string
          note?: string | null
          priority?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      training_plans: {
        Row: {
          active: boolean
          created_at: string
          id: string
          kind: string
          level: number
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          kind?: string
          level?: number
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          kind?: string
          level?: number
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number
          bank_account_id: string | null
          category: string
          category_locked: boolean
          created_at: string
          date: string
          description: string | null
          external_id: string | null
          id: string
          payment_method: string | null
          source: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          bank_account_id?: string | null
          category?: string
          category_locked?: boolean
          created_at?: string
          date?: string
          description?: string | null
          external_id?: string | null
          id?: string
          payment_method?: string | null
          source?: string
          type?: string
          user_id: string
        }
        Update: {
          amount?: number
          bank_account_id?: string | null
          category?: string
          category_locked?: boolean
          created_at?: string
          date?: string
          description?: string | null
          external_id?: string | null
          id?: string
          payment_method?: string | null
          source?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_bank_account_id_fkey"
            columns: ["bank_account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      weight_logs: {
        Row: {
          body_fat: number | null
          created_at: string
          date: string
          id: string
          note: string | null
          user_id: string
          weight_kg: number
        }
        ComputedFields: never
        Insert: {
          body_fat?: number | null
          created_at?: string
          date?: string
          id?: string
          note?: string | null
          user_id: string
          weight_kg: number
        }
        Update: {
          body_fat?: number | null
          created_at?: string
          date?: string
          id?: string
          note?: string | null
          user_id?: string
          weight_kg?: number
        }
        Relationships: []
      }
      workout_sessions: {
        Row: {
          created_at: string
          date: string
          duration_min: number | null
          finished_at: string | null
          id: string
          note: string | null
          started_at: string | null
          user_id: string
          workout_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date?: string
          duration_min?: number | null
          finished_at?: string | null
          id?: string
          note?: string | null
          started_at?: string | null
          user_id: string
          workout_id?: string | null
        }
        Update: {
          created_at?: string
          date?: string
          duration_min?: number | null
          finished_at?: string | null
          id?: string
          note?: string | null
          started_at?: string | null
          user_id?: string
          workout_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "workout_sessions_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workouts: {
        Row: {
          archived: boolean
          created_at: string
          focus: string | null
          id: string
          name: string
          note: string | null
          order_index: number
          plan_id: string | null
          updated_at: string
          user_id: string
          weekdays: number[]
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          created_at?: string
          focus?: string | null
          id?: string
          name: string
          note?: string | null
          order_index?: number
          plan_id?: string | null
          updated_at?: string
          user_id: string
          weekdays?: number[]
        }
        Update: {
          archived?: boolean
          created_at?: string
          focus?: string | null
          id?: string
          name?: string
          note?: string | null
          order_index?: number
          plan_id?: string | null
          updated_at?: string
          user_id?: string
          weekdays?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "workouts_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "training_plans"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
