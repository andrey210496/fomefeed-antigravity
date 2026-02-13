// supabase/functions/purchase-credits/index.ts
// Edge Function for purchasing ad credits with Stripe

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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

    const { package_id } = await req.json();

    // Get package details
    const { data: pkg, error: pkgError } = await supabaseClient
      .from('ad_packages')
      .select('*')
      .eq('id', package_id)
      .eq('is_active', true)
      .single();

    if (pkgError || !pkg) {
      return new Response(JSON.stringify({ error: 'Pacote não encontrado' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Get partner profile
    const { data: partner } = await supabaseClient
      .from('partners')
      .select('id, ad_credits')
      .eq('user_id', user.id)
      .single();

    if (!partner) {
      return new Response(JSON.stringify({ error: 'Perfil de parceiro não encontrado' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Here you would integrate with Stripe for actual payment
    // For now, we'll simulate the credit addition
    // In production: create Stripe checkout session → webhook confirms → add credits

    const totalCredits = pkg.credits + (pkg.bonus_credits || 0);

    const { error: updateError } = await supabaseClient
      .from('partners')
      .update({
        ad_credits: partner.ad_credits + totalCredits,
      })
      .eq('id', partner.id);

    if (updateError) throw updateError;

    // Log the transaction
    await supabaseClient.from('notifications').insert({
      user_id: user.id,
      type: 'promotion',
      title: 'Créditos adicionados!',
      body: `${totalCredits} créditos do pacote ${pkg.name} foram adicionados à sua conta.`,
      data: { package_id: pkg.id, credits: totalCredits },
    });

    return new Response(
      JSON.stringify({
        success: true,
        credits_added: totalCredits,
        new_balance: partner.ad_credits + totalCredits,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error purchasing credits:', error);
    return new Response(JSON.stringify({ error: 'Erro interno' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
