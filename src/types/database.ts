export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      account_notifications: {
        Row: {
          created_at: string;
          id: string;
          lease_until: string | null;
          message: string;
          order_id: string | null;
          sent_at: string | null;
          shipment: boolean;
          subscription_id: string | null;
          topic: string;
          updated_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          lease_until?: string | null;
          message: string;
          order_id?: string | null;
          sent_at?: string | null;
          shipment?: boolean;
          subscription_id?: string | null;
          topic: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          lease_until?: string | null;
          message?: string;
          order_id?: string | null;
          sent_at?: string | null;
          shipment?: boolean;
          subscription_id?: string | null;
          topic?: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "account_notifications_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "account_notifications_subscription_id_fkey";
            columns: ["subscription_id"];
            isOneToOne: false;
            referencedRelation: "stock_subscriptions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "account_notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      addresses: {
        Row: {
          city: string;
          country: string;
          created_at: string;
          id: string;
          is_default: boolean;
          line1: string;
          line2: string | null;
          phone: string | null;
          postal_code: string;
          recipient: string;
          region: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          city: string;
          country: string;
          created_at?: string;
          id?: string;
          is_default?: boolean;
          line1: string;
          line2?: string | null;
          phone?: string | null;
          postal_code: string;
          recipient: string;
          region?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          city?: string;
          country?: string;
          created_at?: string;
          id?: string;
          is_default?: boolean;
          line1?: string;
          line2?: string | null;
          phone?: string | null;
          postal_code?: string;
          recipient?: string;
          region?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "addresses_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      answers: {
        Row: {
          approved: boolean;
          body: string;
          created_at: string;
          id: string;
          question_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          approved?: boolean;
          body: string;
          created_at?: string;
          id?: string;
          question_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          approved?: boolean;
          body?: string;
          created_at?: string;
          id?: string;
          question_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "answers_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "answers_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_logs: {
        Row: {
          action: string;
          actor_id: string | null;
          created_at: string;
          details: NonNullable<Json>;
          entity: string;
          entity_id: string | null;
          id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          created_at?: string;
          details?: NonNullable<Json>;
          entity: string;
          entity_id?: string | null;
          id?: string;
          updated_at?: string;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          details?: NonNullable<Json>;
          entity?: string;
          entity_id?: string | null;
          id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      cart_items: {
        Row: {
          cart_id: string;
          created_at: string;
          id: string;
          quantity: number;
          updated_at: string;
          variant_id: string;
        };
        ComputedFields: never;
        Insert: {
          cart_id: string;
          created_at?: string;
          id?: string;
          quantity: number;
          updated_at?: string;
          variant_id: string;
        };
        Update: {
          cart_id?: string;
          created_at?: string;
          id?: string;
          quantity?: number;
          updated_at?: string;
          variant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cart_items_cart_id_fkey";
            columns: ["cart_id"];
            isOneToOne: false;
            referencedRelation: "carts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cart_items_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "product_variants";
            referencedColumns: ["id"];
          },
        ];
      };
      cart_merges: {
        Row: {
          cart_id: string;
          created_at: string;
          token: string;
        };
        ComputedFields: never;
        Insert: {
          cart_id: string;
          created_at?: string;
          token: string;
        };
        Update: {
          cart_id?: string;
          created_at?: string;
          token?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cart_merges_cart_id_fkey";
            columns: ["cart_id"];
            isOneToOne: false;
            referencedRelation: "carts";
            referencedColumns: ["id"];
          },
        ];
      };
      carts: {
        Row: {
          coupon_code: string | null;
          created_at: string;
          id: string;
          later: NonNullable<Json>;
          method: string;
          revision: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          coupon_code?: string | null;
          created_at?: string;
          id?: string;
          later?: NonNullable<Json>;
          method?: string;
          revision?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          coupon_code?: string | null;
          created_at?: string;
          id?: string;
          later?: NonNullable<Json>;
          method?: string;
          revision?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "carts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          parent_id: string | null;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          parent_id?: string | null;
          slug: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          parent_id?: string | null;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      checkout_attempts: {
        Row: {
          access_token: string;
          attempt_key: string;
          created_at: string;
          expires_at: string;
          from_cart: boolean;
          guest_cart: string | null;
          intent_id: string | null;
          mail_lease_until: string | null;
          mail_queued_at: string | null;
          mail_sent_at: string | null;
          order_id: string;
          session_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          access_token?: string;
          attempt_key?: string;
          created_at?: string;
          expires_at: string;
          from_cart: boolean;
          guest_cart?: string | null;
          intent_id?: string | null;
          mail_lease_until?: string | null;
          mail_queued_at?: string | null;
          mail_sent_at?: string | null;
          order_id: string;
          session_id?: string | null;
        };
        Update: {
          access_token?: string;
          attempt_key?: string;
          created_at?: string;
          expires_at?: string;
          from_cart?: boolean;
          guest_cart?: string | null;
          intent_id?: string | null;
          mail_lease_until?: string | null;
          mail_queued_at?: string | null;
          mail_sent_at?: string | null;
          order_id?: string;
          session_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "checkout_attempts_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: true;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      collection_products: {
        Row: {
          collection_id: string;
          created_at: string;
          id: string;
          product_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          collection_id: string;
          created_at?: string;
          id?: string;
          product_id: string;
          updated_at?: string;
        };
        Update: {
          collection_id?: string;
          created_at?: string;
          id?: string;
          product_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "collection_products_collection_id_fkey";
            columns: ["collection_id"];
            isOneToOne: false;
            referencedRelation: "collections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "collection_products_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      collections: {
        Row: {
          created_at: string;
          description: string;
          id: string;
          name: string;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description: string;
          id?: string;
          name: string;
          slug: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string;
          id?: string;
          name?: string;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      contact_messages: {
        Row: {
          body: string;
          created_at: string;
          email: string;
          id: string;
          name: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          email: string;
          id?: string;
          name: string;
          updated_at?: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          email?: string;
          id?: string;
          name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      coupons: {
        Row: {
          active: boolean;
          amount_off: number | null;
          code: string;
          created_at: string;
          currency: string;
          ends_at: string | null;
          id: string;
          max_discount: number;
          minimum: number;
          per_customer_limit: number;
          percent_off: number | null;
          starts_at: string;
          updated_at: string;
          usage_limit: number | null;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          amount_off?: number | null;
          code: string;
          created_at?: string;
          currency: string;
          ends_at?: string | null;
          id?: string;
          max_discount?: number;
          minimum?: number;
          per_customer_limit?: number;
          percent_off?: number | null;
          starts_at?: string;
          updated_at?: string;
          usage_limit?: number | null;
        };
        Update: {
          active?: boolean;
          amount_off?: number | null;
          code?: string;
          created_at?: string;
          currency?: string;
          ends_at?: string | null;
          id?: string;
          max_discount?: number;
          minimum?: number;
          per_customer_limit?: number;
          percent_off?: number | null;
          starts_at?: string;
          updated_at?: string;
          usage_limit?: number | null;
        };
        Relationships: [];
      };
      market_mail: {
        Row: {
          cart: string | null;
          created_at: string;
          id: string;
          kind: string;
          lease_until: string | null;
          purchase: string | null;
          revision: number | null;
          sent_at: string | null;
          stage: string | null;
          subscriber: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          cart?: string | null;
          created_at?: string;
          id?: string;
          kind: string;
          lease_until?: string | null;
          purchase?: string | null;
          revision?: number | null;
          sent_at?: string | null;
          stage?: string | null;
          subscriber?: string | null;
          updated_at?: string;
        };
        Update: {
          cart?: string | null;
          created_at?: string;
          id?: string;
          kind?: string;
          lease_until?: string | null;
          purchase?: string | null;
          revision?: number | null;
          sent_at?: string | null;
          stage?: string | null;
          subscriber?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "market_mail_cart_fkey";
            columns: ["cart"];
            isOneToOne: false;
            referencedRelation: "carts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "market_mail_purchase_fkey";
            columns: ["purchase"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "market_mail_subscriber_fkey";
            columns: ["subscriber"];
            isOneToOne: true;
            referencedRelation: "newsletter_subscribers";
            referencedColumns: ["id"];
          },
        ];
      };
      newsletter_subscribers: {
        Row: {
          created_at: string;
          email: string;
          id: string;
          unsubscribed_at: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email: string;
          id?: string;
          unsubscribed_at?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          id?: string;
          unsubscribed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          color: string;
          created_at: string;
          currency: string;
          id: string;
          order_id: string;
          price: number;
          product_name: string;
          quantity: number;
          size: string;
          sku: string;
          updated_at: string;
          variant_id: string;
        };
        ComputedFields: never;
        Insert: {
          color: string;
          created_at?: string;
          currency: string;
          id?: string;
          order_id: string;
          price: number;
          product_name: string;
          quantity: number;
          size: string;
          sku: string;
          updated_at?: string;
          variant_id: string;
        };
        Update: {
          color?: string;
          created_at?: string;
          currency?: string;
          id?: string;
          order_id?: string;
          price?: number;
          product_name?: string;
          quantity?: number;
          size?: string;
          sku?: string;
          updated_at?: string;
          variant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_currency_fkey";
            columns: ["order_id", "currency"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id", "currency"];
          },
          {
            foreignKeyName: "order_items_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "product_variants";
            referencedColumns: ["id"];
          },
        ];
      };
      order_notes: {
        Row: {
          author_id: string | null;
          body: string;
          created_at: string;
          id: string;
          order_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string | null;
          body: string;
          created_at?: string;
          id?: string;
          order_id: string;
          updated_at?: string;
        };
        Update: {
          author_id?: string | null;
          body?: string;
          created_at?: string;
          id?: string;
          order_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "order_notes_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_notes_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      order_status_history: {
        Row: {
          created_at: string;
          id: string;
          order_id: string;
          status: Database["public"]["Enums"]["order_state"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          order_id: string;
          status: Database["public"]["Enums"]["order_state"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          order_id?: string;
          status?: Database["public"]["Enums"]["order_state"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "order_status_history_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          coupon_id: string | null;
          created_at: string;
          currency: string;
          discount: number;
          email: string;
          id: string;
          included_tax: number | null;
          shipping: number;
          shipping_address: NonNullable<Json>;
          shipping_method_id: string;
          status: Database["public"]["Enums"]["order_state"];
          stock_state: string;
          subtotal: number;
          tax: number;
          total: number | null;
          tracking_number: string | null;
          tracking_url: string | null;
          updated_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          coupon_id?: string | null;
          created_at?: string;
          currency: string;
          discount: number;
          email: string;
          id?: string;
          included_tax?: number | null;
          shipping: number;
          shipping_address: NonNullable<Json>;
          shipping_method_id: string;
          status?: Database["public"]["Enums"]["order_state"];
          stock_state?: string;
          subtotal: number;
          tax: number;
          total?: never;
          tracking_number?: string | null;
          tracking_url?: string | null;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          coupon_id?: string | null;
          created_at?: string;
          currency?: string;
          discount?: number;
          email?: string;
          id?: string;
          included_tax?: number | null;
          shipping?: number;
          shipping_address?: NonNullable<Json>;
          shipping_method_id?: string;
          status?: Database["public"]["Enums"]["order_state"];
          stock_state?: string;
          subtotal?: number;
          tax?: number;
          total?: never;
          tracking_number?: string | null;
          tracking_url?: string | null;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "orders_coupon_id_fkey";
            columns: ["coupon_id"];
            isOneToOne: false;
            referencedRelation: "coupons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_shipping_method_id_fkey";
            columns: ["shipping_method_id"];
            isOneToOne: false;
            referencedRelation: "shipping_methods";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      payment_checks: {
        Row: {
          amount: number;
          checked_at: string;
          created_at: string;
          currency: string;
          dispute: string | null;
          fee: number | null;
          fee_currency: string | null;
          method: string | null;
          payment_id: string;
          refunded: number;
          stripe_status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          checked_at: string;
          created_at?: string;
          currency: string;
          dispute?: string | null;
          fee?: number | null;
          fee_currency?: string | null;
          method?: string | null;
          payment_id: string;
          refunded: number;
          stripe_status: string;
          updated_at?: string;
        };
        Update: {
          amount?: number;
          checked_at?: string;
          created_at?: string;
          currency?: string;
          dispute?: string | null;
          fee?: number | null;
          fee_currency?: string | null;
          method?: string | null;
          payment_id?: string;
          refunded?: number;
          stripe_status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payment_checks_payment_id_fkey";
            columns: ["payment_id"];
            isOneToOne: true;
            referencedRelation: "admin_payments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payment_checks_payment_id_fkey";
            columns: ["payment_id"];
            isOneToOne: true;
            referencedRelation: "payments";
            referencedColumns: ["id"];
          },
        ];
      };
      payments: {
        Row: {
          amount: number;
          created_at: string;
          currency: string;
          id: string;
          order_id: string;
          status: string;
          stripe_payment_intent: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          created_at?: string;
          currency: string;
          id?: string;
          order_id: string;
          status: string;
          stripe_payment_intent: string;
          updated_at?: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          currency?: string;
          id?: string;
          order_id?: string;
          status?: string;
          stripe_payment_intent?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payments_order_id_currency_fkey";
            columns: ["order_id", "currency"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id", "currency"];
          },
        ];
      };
      product_images: {
        Row: {
          alt: string;
          created_at: string;
          id: string;
          position: number;
          product_id: string;
          updated_at: string;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          alt: string;
          created_at?: string;
          id?: string;
          position?: number;
          product_id: string;
          updated_at?: string;
          url: string;
        };
        Update: {
          alt?: string;
          created_at?: string;
          id?: string;
          position?: number;
          product_id?: string;
          updated_at?: string;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      product_variants: {
        Row: {
          color: string;
          compare_at_price: number | null;
          created_at: string;
          currency: string;
          id: string;
          low_stock_threshold: number;
          price: number;
          product_id: string;
          size: string;
          sku: string;
          stock: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          color: string;
          compare_at_price?: number | null;
          created_at?: string;
          currency: string;
          id?: string;
          low_stock_threshold?: number;
          price: number;
          product_id: string;
          size: string;
          sku: string;
          stock?: number;
          updated_at?: string;
        };
        Update: {
          color?: string;
          compare_at_price?: number | null;
          created_at?: string;
          currency?: string;
          id?: string;
          low_stock_threshold?: number;
          price?: number;
          product_id?: string;
          size?: string;
          sku?: string;
          stock?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          archived: boolean;
          brand: string;
          category_id: string;
          created_at: string;
          description: string;
          id: string;
          model_url: string | null;
          name: string;
          published: boolean;
          search_document: unknown;
          seo_description: string | null;
          seo_title: string | null;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          archived?: boolean;
          brand?: string;
          category_id: string;
          created_at?: string;
          description: string;
          id?: string;
          model_url?: string | null;
          name: string;
          published?: boolean;
          search_document?: never;
          seo_description?: string | null;
          seo_title?: string | null;
          slug: string;
          updated_at?: string;
        };
        Update: {
          archived?: boolean;
          brand?: string;
          category_id?: string;
          created_at?: string;
          description?: string;
          id?: string;
          model_url?: string | null;
          name?: string;
          published?: boolean;
          search_document?: never;
          seo_description?: string | null;
          seo_title?: string | null;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          blocked: boolean;
          cart_alerts: boolean;
          created_at: string;
          delivery_alerts: boolean;
          full_name: string | null;
          id: string;
          return_alerts: boolean;
          role: string;
          stock_alerts: boolean;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          blocked?: boolean;
          cart_alerts?: boolean;
          created_at?: string;
          delivery_alerts?: boolean;
          full_name?: string | null;
          id: string;
          return_alerts?: boolean;
          role?: string;
          stock_alerts?: boolean;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          blocked?: boolean;
          cart_alerts?: boolean;
          created_at?: string;
          delivery_alerts?: boolean;
          full_name?: string | null;
          id?: string;
          return_alerts?: boolean;
          role?: string;
          stock_alerts?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      questions: {
        Row: {
          approved: boolean;
          body: string;
          created_at: string;
          id: string;
          product_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          approved?: boolean;
          body: string;
          created_at?: string;
          id?: string;
          product_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          approved?: boolean;
          body?: string;
          created_at?: string;
          id?: string;
          product_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "questions_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "questions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      refund_mail: {
        Row: {
          created_at: string;
          lease_until: string | null;
          refund_id: string;
          sent_at: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          lease_until?: string | null;
          refund_id: string;
          sent_at?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          lease_until?: string | null;
          refund_id?: string;
          sent_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "refund_mail_refund_id_fkey";
            columns: ["refund_id"];
            isOneToOne: true;
            referencedRelation: "refunds";
            referencedColumns: ["id"];
          },
        ];
      };
      refund_requests: {
        Row: {
          actor: string;
          amount: number;
          created_at: string;
          id: string;
          payment_id: string;
          reason: string;
          restore: boolean;
          return_id: string | null;
          state: string;
          stripe_id: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          actor: string;
          amount: number;
          created_at?: string;
          id: string;
          payment_id: string;
          reason: string;
          restore: boolean;
          return_id?: string | null;
          state?: string;
          stripe_id?: string | null;
          updated_at?: string;
        };
        Update: {
          actor?: string;
          amount?: number;
          created_at?: string;
          id?: string;
          payment_id?: string;
          reason?: string;
          restore?: boolean;
          return_id?: string | null;
          state?: string;
          stripe_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "refund_requests_actor_fkey";
            columns: ["actor"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "refund_requests_payment_id_fkey";
            columns: ["payment_id"];
            isOneToOne: false;
            referencedRelation: "admin_payments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "refund_requests_payment_id_fkey";
            columns: ["payment_id"];
            isOneToOne: false;
            referencedRelation: "payments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "refund_requests_return_id_fkey";
            columns: ["return_id"];
            isOneToOne: false;
            referencedRelation: "returns";
            referencedColumns: ["id"];
          },
        ];
      };
      refunds: {
        Row: {
          amount: number;
          created_at: string;
          currency: string;
          id: string;
          payment_id: string;
          reason: string | null;
          status: string;
          stripe_refund: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          created_at?: string;
          currency: string;
          id?: string;
          payment_id: string;
          reason?: string | null;
          status: string;
          stripe_refund: string;
          updated_at?: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          currency?: string;
          id?: string;
          payment_id?: string;
          reason?: string | null;
          status?: string;
          stripe_refund?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "refunds_payment_id_currency_fkey";
            columns: ["payment_id", "currency"];
            isOneToOne: false;
            referencedRelation: "admin_payments";
            referencedColumns: ["id", "currency"];
          },
          {
            foreignKeyName: "refunds_payment_id_currency_fkey";
            columns: ["payment_id", "currency"];
            isOneToOne: false;
            referencedRelation: "payments";
            referencedColumns: ["id", "currency"];
          },
        ];
      };
      request_limits: {
        Row: {
          bucket: string;
          expires_at: string;
          hits: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          bucket: string;
          expires_at: string;
          hits: number;
          updated_at?: string;
        };
        Update: {
          bucket?: string;
          expires_at?: string;
          hits?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      returns: {
        Row: {
          created_at: string;
          id: string;
          order_item_id: string;
          photo_paths: string[];
          quantity: number;
          reason: string;
          request_kind: string;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          order_item_id: string;
          photo_paths?: string[];
          quantity: number;
          reason: string;
          request_kind?: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          order_item_id?: string;
          photo_paths?: string[];
          quantity?: number;
          reason?: string;
          request_kind?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "returns_order_item_id_fkey";
            columns: ["order_item_id"];
            isOneToOne: false;
            referencedRelation: "order_items";
            referencedColumns: ["id"];
          },
        ];
      };
      review_helpful_votes: {
        Row: {
          created_at: string;
          id: string;
          review_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          review_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          review_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "review_helpful_votes_review_id_fkey";
            columns: ["review_id"];
            isOneToOne: false;
            referencedRelation: "reviews";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "review_helpful_votes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      reviews: {
        Row: {
          approved: boolean;
          body: string;
          created_at: string;
          display_name: string;
          id: string;
          photo_path: string | null;
          product_id: string;
          rating: number;
          updated_at: string;
          user_id: string | null;
          verified_purchase: boolean;
        };
        ComputedFields: never;
        Insert: {
          approved?: boolean;
          body: string;
          created_at?: string;
          display_name: string;
          id?: string;
          photo_path?: string | null;
          product_id: string;
          rating: number;
          updated_at?: string;
          user_id?: string | null;
          verified_purchase?: boolean;
        };
        Update: {
          approved?: boolean;
          body?: string;
          created_at?: string;
          display_name?: string;
          id?: string;
          photo_path?: string | null;
          product_id?: string;
          rating?: number;
          updated_at?: string;
          user_id?: string | null;
          verified_purchase?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      shipping_methods: {
        Row: {
          active: boolean;
          code: string;
          created_at: string;
          currency: string;
          free_from: number | null;
          id: string;
          max_days: number;
          min_days: number;
          name: string;
          price: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          code: string;
          created_at?: string;
          currency: string;
          free_from?: number | null;
          id?: string;
          max_days: number;
          min_days: number;
          name: string;
          price: number;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          code?: string;
          created_at?: string;
          currency?: string;
          free_from?: number | null;
          id?: string;
          max_days?: number;
          min_days?: number;
          name?: string;
          price?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      stock_movements: {
        Row: {
          created_at: string;
          delta: number;
          id: string;
          order_id: string | null;
          reason: string;
          updated_at: string;
          variant_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          delta: number;
          id?: string;
          order_id?: string | null;
          reason: string;
          updated_at?: string;
          variant_id: string;
        };
        Update: {
          created_at?: string;
          delta?: number;
          id?: string;
          order_id?: string | null;
          reason?: string;
          updated_at?: string;
          variant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "stock_movements_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stock_movements_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "product_variants";
            referencedColumns: ["id"];
          },
        ];
      };
      stock_subscriptions: {
        Row: {
          available_at: string | null;
          created_at: string;
          id: string;
          updated_at: string;
          user_id: string;
          variant_id: string;
        };
        ComputedFields: never;
        Insert: {
          available_at?: string | null;
          created_at?: string;
          id?: string;
          updated_at?: string;
          user_id: string;
          variant_id: string;
        };
        Update: {
          available_at?: string | null;
          created_at?: string;
          id?: string;
          updated_at?: string;
          user_id?: string;
          variant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "stock_subscriptions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stock_subscriptions_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "product_variants";
            referencedColumns: ["id"];
          },
        ];
      };
      store_settings: {
        Row: {
          contact: string | null;
          created_at: string;
          currency: string;
          name: string;
          reply_email: string | null;
          singleton: boolean;
          support_email: string | null;
          tax_bps: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          contact?: string | null;
          created_at?: string;
          currency?: string;
          name?: string;
          reply_email?: string | null;
          singleton?: boolean;
          support_email?: string | null;
          tax_bps?: number;
          updated_at?: string;
        };
        Update: {
          contact?: string | null;
          created_at?: string;
          currency?: string;
          name?: string;
          reply_email?: string | null;
          singleton?: boolean;
          support_email?: string | null;
          tax_bps?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      stripe_events: {
        Row: {
          created_at: string;
          event_type: string;
          id: string;
          processed_at: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          event_type: string;
          id: string;
          processed_at?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          event_type?: string;
          id?: string;
          processed_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      wishlists: {
        Row: {
          created_at: string;
          id: string;
          product_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          product_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          product_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "wishlists_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wishlists_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      admin_payments: {
        Row: {
          amount: number;
          checked_at: string | null;
          created_at: string;
          currency: string;
          dispute: string | null;
          fee: number | null;
          fee_currency: string | null;
          id: string;
          method: string | null;
          order_id: string;
          pending: boolean | null;
          reason: string | null;
          refunded: number;
          request_amount: number | null;
          request_id: string | null;
          request_state: string | null;
          restore: boolean | null;
          status: string;
          stripe_amount: number | null;
          stripe_currency: string | null;
          stripe_payment_intent: string;
          stripe_refunded: number | null;
          stripe_status: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "payments_order_id_currency_fkey";
            columns: ["order_id", "currency"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id", "currency"];
          },
        ];
      };
    };
    Functions: {
      abort_checkout: { Args: { oid: string }; Returns: undefined };
      admin_change_orders: {
        Args: { fields: Json; ids: string[]; operation: string };
        Returns: undefined;
      };
      admin_metrics: { Args: { days: number }; Returns: Json };
      admin_order_rows: {
        Args: { filters: Json };
        Returns: {
          created_at: string;
          currency: string;
          customer: string;
          email: string;
          id: string;
          payment: string;
          status: string;
          total: number;
          tracking_number: string;
          units: number;
        }[];
      };
      admin_read: {
        Args: { action_name: string; subject?: string };
        Returns: undefined;
      };
      apply_refund_event: { Args: { payload: Json }; Returns: undefined };
      catalog_matches: {
        Args: { term: string };
        Returns: {
          product_id: string;
          slug: string;
          title: string;
        }[];
      };
      claim_account_mail: {
        Args: Record<PropertyKey, never>;
        Returns: {
          body: string;
          notice_id: string;
          recipient: string;
        }[];
      };
      claim_confirmation: { Args: { oid: string }; Returns: boolean };
      claim_market_mail: {
        Args: Record<PropertyKey, never>;
        Returns: {
          kind: string;
          mid: string;
          recipient: string;
          reference_id: string;
          stage: string;
        }[];
      };
      claim_refund_mail: {
        Args: { oid?: string };
        Returns: {
          amount: number;
          currency: string;
          order_id: string;
          recipient: string;
          rid: string;
        }[];
      };
      claim_updates: {
        Args: { shipments?: string[] };
        Returns: {
          body: string;
          notice_id: string;
          recipient: string;
        }[];
      };
      contact_inbox: {
        Args: Record<PropertyKey, never>;
        Returns: {
          body: string;
          created_at: string;
          email: string;
          id: string;
          name: string;
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "contact_messages";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      coupon_usage: {
        Args: { buyer: string; contact: string; promo_id: string };
        Returns: {
          customer_count: number;
          total_count: number;
        }[];
      };
      decrement_stock: { Args: { p_order: string }; Returns: boolean };
      default_address: { Args: { aid: string }; Returns: undefined };
      manage_store: { Args: { fields: Json; op: string }; Returns: undefined };
      payment_audit: {
        Args: { activity: string; pid?: string };
        Returns: undefined;
      };
      payment_summary: {
        Args: { end_at: string; start_at: string };
        Returns: {
          gross: number;
          returned: number;
        }[];
      };
      place_order: {
        Args: {
          p_address: Json;
          p_coupon?: string;
          p_email: string;
          p_items: Json;
          p_shipping_method: string;
          p_user_id: string;
        };
        Returns: string;
      };
      process_stripe_event: { Args: { payload: Json }; Returns: undefined };
      purchase_pairs: {
        Args: { source_id: string };
        Returns: {
          buyers: number;
          product_id: string;
          together: number;
        }[];
      };
      read_shopping: {
        Args: { merge_token: string; owner_id: string };
        Returns: Json;
      };
      receipt_refunded: { Args: { oid: string }; Returns: number };
      record_payment_check: {
        Args: {
          event_id?: string;
          event_kind?: string;
          pid: string;
          snapshot: Json;
        };
        Returns: undefined;
      };
      request_returns: {
        Args: {
          items: Json;
          kind: string;
          oid: string;
          owner_id: string;
          photos: string[];
          reason_text: string;
        };
        Returns: undefined;
      };
      reserve_checkout: { Args: { payload: Json }; Returns: string };
      reserve_refund: {
        Args: {
          expected: number;
          pid: string;
          requested: number;
          restock: boolean;
          rid: string;
          why: string;
        };
        Returns: undefined;
      };
      reserve_return_refund: {
        Args: {
          expected: number;
          pid: string;
          requested: number;
          restock: boolean;
          return_key: string;
          rid: string;
          why: string;
        };
        Returns: undefined;
      };
      restore_stock: { Args: { p_order: string }; Returns: boolean };
      review_vote_counts: {
        Args: { product: string };
        Returns: {
          review_id: string;
          votes: number;
        }[];
      };
      save_catalog: { Args: { batch: Json }; Returns: string };
      search_products: {
        Args: { term: string };
        Returns: {
          archived: boolean;
          brand: string;
          category_id: string;
          created_at: string;
          description: string;
          id: string;
          model_url: string | null;
          name: string;
          published: boolean;
          search_document: unknown;
          seo_description: string | null;
          seo_title: string | null;
          slug: string;
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "products";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      staff_customers: {
        Args: Record<PropertyKey, never>;
        Returns: {
          blocked: boolean;
          created_at: string;
          email: string;
          full_name: string;
          id: string;
          lifetime: number;
          orders_count: number;
        }[];
      };
      store_info: {
        Args: Record<PropertyKey, never>;
        Returns: {
          contact: string;
          currency: string;
          name: string;
          support_email: string;
          tax_bps: number;
        }[];
      };
      subscribe_stock: { Args: { variant: string }; Returns: undefined };
      take_request: {
        Args: {
          bucket_key: string;
          ceiling_count: number;
          window_seconds: number;
        };
        Returns: boolean;
      };
      write_shopping: {
        Args: {
          expected: number;
          merge_token: string;
          owner_id: string;
          snapshot: Json;
        };
        Returns: boolean;
      };
    };
    Enums: {
      order_state:
        | "pending"
        | "paid"
        | "processing"
        | "shipped"
        | "delivered"
        | "cancelled"
        | "refunded"
        | "return_requested";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      order_state: [
        "pending",
        "paid",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
        "refunded",
        "return_requested",
      ],
    },
  },
} as const;
