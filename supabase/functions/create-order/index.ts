// supabase/functions/create-order/index.ts
// Edge Function for secure order creation with validation

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface OrderRequest {
  partner_id: string;
  items: Array<{
    menu_item_id: string;
    name: string;
    price: number;
    quantity: number;
    notes?: string;
    extras?: Array<{ name: string; price: number }>;
  }>;
  delivery_type: 'delivery' | 'pickup';
  delivery_address?: string;
  delivery_lat?: number;
  delivery_lng?: number;
  notes?: string;
  payment_method: string;
  source_post_id?: string;
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabaseClient.auth.getUser();

    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Não autenticado' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Parse and validate request
    const body: OrderRequest = await req.json();

    if (!body.partner_id || !body.items || body.items.length === 0) {
      return new Response(JSON.stringify({ error: 'Dados inválidos' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Validate items exist and prices match
    const { data: partner } = await supabaseClient
      .from('partners')
      .select('id, is_active, is_approved, delivery_fee, min_order_value')
      .eq('id', body.partner_id)
      .single();

    if (!partner || !partner.is_active || !partner.is_approved) {
      return new Response(JSON.stringify({ error: 'Comércio indisponível' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Calculate totals (server-side to prevent manipulation)
    let subtotal = 0;
    for (const item of body.items) {
      if (item.quantity < 1 || item.quantity > 99) {
        return new Response(JSON.stringify({ error: 'Quantidade inválida' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Verify price from database
      const { data: menuItem } = await supabaseClient
        .from('menu_items')
        .select('price, is_available')
        .eq('id', item.menu_item_id)
        .eq('partner_id', body.partner_id)
        .single();

      if (!menuItem || !menuItem.is_available) {
        return new Response(
          JSON.stringify({ error: `Item "${item.name}" indisponível` }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      const itemTotal = menuItem.price * item.quantity;
      const extrasTotal = (item.extras || []).reduce(
        (sum: number, extra: { price: number }) => sum + extra.price,
        0
      ) * item.quantity;

      subtotal += itemTotal + extrasTotal;
    }

    const deliveryFee = body.delivery_type === 'delivery' ? (partner.delivery_fee || 0) : 0;
    const total = subtotal + deliveryFee;

    if (partner.min_order_value && subtotal < partner.min_order_value) {
      return new Response(
        JSON.stringify({
          error: `Pedido mínimo: R$ ${partner.min_order_value.toFixed(2)}`,
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Create order
    const { data: order, error: orderError } = await supabaseClient
      .from('orders')
      .insert({
        customer_id: user.id,
        partner_id: body.partner_id,
        items: body.items,
        subtotal,
        delivery_fee: deliveryFee,
        discount: 0,
        total,
        delivery_type: body.delivery_type,
        delivery_address: body.delivery_address,
        delivery_lat: body.delivery_lat,
        delivery_lng: body.delivery_lng,
        notes: body.notes?.substring(0, 500),
        payment_method: body.payment_method,
        source_post_id: body.source_post_id,
      })
      .select()
      .single();

    if (orderError) throw orderError;

    // Create notification for partner
    const { data: partnerProfile } = await supabaseClient
      .from('partners')
      .select('user_id')
      .eq('id', body.partner_id)
      .single();

    if (partnerProfile) {
      await supabaseClient.from('notifications').insert({
        user_id: partnerProfile.user_id,
        type: 'order',
        title: 'Novo pedido!',
        body: `Pedido #${order.order_number} - R$ ${total.toFixed(2)}`,
        data: { order_id: order.id },
      });
    }

    return new Response(JSON.stringify({ order }), {
      status: 201,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error creating order:', error);
    return new Response(
      JSON.stringify({ error: 'Erro interno do servidor' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
