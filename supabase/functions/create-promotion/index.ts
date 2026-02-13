// supabase/functions/create-promotion/index.ts
// Edge Function for creating ad promotions (boost posts)

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PromotionRequest {
  post_id: string;
  objective: 'reach' | 'engagement' | 'orders' | 'followers';
  budget_total: number;
  daily_budget: number;
  duration_days: number;
  target_audience: {
    age_min?: number;
    age_max?: number;
    gender?: 'all' | 'male' | 'female';
    radius_km: number;
    interests?: string[];
    cities?: string[];
  };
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

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Não autenticado' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body: PromotionRequest = await req.json();

    // Validate
    if (!body.post_id || !body.budget_total || body.budget_total < 10) {
      return new Response(JSON.stringify({ error: 'Orçamento mínimo: 10 créditos' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Get partner and verify ownership
    const { data: partner } = await supabaseClient
      .from('partners')
      .select('id, ad_credits')
      .eq('user_id', user.id)
      .single();

    if (!partner) {
      return new Response(JSON.stringify({ error: 'Parceiro não encontrado' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verify post belongs to partner
    const { data: post } = await supabaseClient
      .from('posts')
      .select('id, partner_id, status')
      .eq('id', body.post_id)
      .eq('partner_id', partner.id)
      .single();

    if (!post) {
      return new Response(JSON.stringify({ error: 'Publicação não encontrada' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (post.status !== 'published') {
      return new Response(JSON.stringify({ error: 'Só é possível impulsionar publicações ativas' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Check credits
    if (partner.ad_credits < body.budget_total) {
      return new Response(
        JSON.stringify({
          error: `Créditos insuficientes. Disponível: ${partner.ad_credits}`,
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + (body.duration_days || 7));

    // Create promotion
    const { data: promotion, error: promoError } = await supabaseClient
      .from('post_promotions')
      .insert({
        post_id: body.post_id,
        partner_id: partner.id,
        objective: body.objective || 'reach',
        budget_total: body.budget_total,
        daily_budget: body.daily_budget || Math.ceil(body.budget_total / (body.duration_days || 7)),
        target_audience: body.target_audience || { radius_km: 10 },
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString(),
        status: 'active',
      })
      .select()
      .single();

    if (promoError) throw promoError;

    // Deduct credits
    await supabaseClient
      .from('partners')
      .update({ ad_credits: partner.ad_credits - body.budget_total })
      .eq('id', partner.id);

    // Mark post as promoted
    await supabaseClient
      .from('posts')
      .update({ is_promoted: true })
      .eq('id', body.post_id);

    return new Response(JSON.stringify({ promotion }), {
      status: 201,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error creating promotion:', error);
    return new Response(JSON.stringify({ error: 'Erro interno' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
