5 text-white/40 hover:bg-white/10'
            }`}
          >
            {s === 'all' ? 'Todos' : 
             s === 'pending' ? 'Pendentes' :
             s === 'confirmed' ? 'Confirmados' :
             s === 'preparing' ? 'Preparando' :
             s === 'ready' ? 'Prontos' : 'Entregues'}
          </button>
        ))}
      </div>

      {/* Orders list */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="card text-center py-12">
            <ShoppingBag className="w-12 h-12 text-white/10 mx-auto mb-3" />
            <p className="text-white/30">Nenhum pedido encontrado</p>
          </div>
        ) : (
          filtered.map((order: any) => (
            <div key={order.id} className="card-hover">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-brand-500/10 flex items-center justify-center text-sm font-bold text-brand-400">
                    {order.customer?.full_name?.[0] || '?'}
                  </div>
                  <div>
                    <p className="font-medium text-sm">{order.customer?.full_name || 'Cliente'}</p>
                    <p className="text-xs text-white/30">Pedido #{order.order_number}</p>
                  </div>
                </div>
                <OrderStatusBadge status={order.status} />
              </div>
              <div className="border-t border-white/5 pt-3">
                {order.items?.map((item: any, i: number) => (
                  <div key={i} className="flex items-center justify-between py-1">
                    <span className="text-sm text-white/60">{item.quantity}x {item.name}</span>
                    <span className="text-sm text-white/40">R$ {(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between pt-2 mt-2 border-t border-white/5">
                  <span className="text-sm font-semibold">Total</span>
                  <span className="text-sm font-bold text-emerald-400">R$ {order.total?.toFixed(2)}</span>
                </div>
              </div>
              {order.status === 'pending' && (
                <div className="flex gap-2 mt-4">
                  <button className="btn-primary flex-1 py-2.5 text-sm">Aceitar</button>
                  <button className="btn-secondary flex-1 py-2.5 text-sm text-red-400 border-red-500/20">Recusar</button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ============================================================
// Boost / Ads Tab
// ============================================================
function BoostTab({ partnerId, credits }: { partnerId?: string; credits: number }) {
  const packages = [
    { name: 'Bronze', credits: 100, price: 29.90, bonus: 0, color: 'from-amber-700 to-amber-900' },
    { name: 'Prata', credits: 300, price: 79.90, bonus: 30, color: 'from-gray-400 to-gray-600', popular: true },
    { name: 'Ouro', credits: 700, price: 149.90, bonus: 100, color: 'from-yellow-500 to-amber-500' },
    { name: 'Platina', credits: 1500, price: 279.90, bonus: 300, color: 'from-purple-400 to-indigo-500' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold">Impulsionar</h2>
        <p className="text-sm text-white/30 mt-1">Alcance mais clientes e aumente suas vendas</p>
      </div>

      {/* Credit balance */}
      <div className="card gradient-brand relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="relative">
          <p className="text-white/70 text-sm mb-1">Seus créditos</p>
          <p className="font-display text-4xl font-bold">{credits}</p>
          <p className="text-white/50 text-xs mt-1">créditos disponíveis</p>
        </div>
      </div>

      {/* Packages */}
      <div>
        <h3 className="font-display font-semibold text-lg mb-4">Comprar créditos</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {packages.map((pkg) => (
            <div key={pkg.name} className={`card-hover relative ${pkg.popular ? 'ring-2 ring-brand-500/50' : ''}`}>
              {pkg.popular && (
                <span className="absolute -top-3 left-4 badge-brand">
                  <Star className="w-3 h-3" /> Mais popular
                </span>
              )}
              <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${pkg.color} flex items-center justify-center mb-3`}>
                <Megaphone className="w-6 h-6 text-white" />
              </div>
              <h4 className="font-display font-bold text-lg">{pkg.name}</h4>
              <p className="text-white/40 text-sm mt-1">
                {pkg.credits} créditos {pkg.bonus > 0 && `+ ${pkg.bonus} bônus`}
              </p>
              <div className="mt-4 flex items-end gap-1">
                <span className="text-xs text-white/30">R$</span>
                <span className="font-display text-2xl font-bold">{pkg.price.toFixed(2)}</span>
              </div>
              <button className="btn-primary w-full mt-4 py-2.5 text-sm">Comprar</button>
            </div>
          ))}
        </div>
      </div>

      {/* How it works */}
      <div className="card">
        <h3 className="font-display font-semibold text-lg mb-4">Como funciona</h3>
        <div className="space-y-4">
          {[
            { step: '1', title: 'Escolha a publicação', desc: 'Selecione qual post quer impulsionar' },
            { step: '2', title: 'Defina o público', desc: 'Escolha localização, idade e interesses' },
            { step: '3', title: 'Defina o orçamento', desc: 'Quanto mais créditos, maior o alcance' },
            { step: '4', title: 'Acompanhe os resultados', desc: 'Veja métricas em tempo real' },
          ].map((item) => (
            <div key={item.step} className="flex items-start gap-4">
              <div className="w-8 h-8 rounded-full gradient-brand flex items-center justify-center text-sm font-bold shrink-0">
                {item.step}
              </div>
              <div>
                <p className="font-medium text-sm">{item.title}</p>
                <p className="text-xs text-white/30 mt-0.5">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Stub tabs
function StoriesTab({ partnerId }: { partnerId?: string }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-bold">Stories</h2>
        <button className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /><span>Novo story</span>
        </button>
      </div>
      <div className="card text-center py-12">
        <Clock className="w-12 h-12 text-white/10 mx-auto mb-3" />
        <p className="text-white/30">Nenhum story ativo</p>
        <p className="text-xs text-white/20 mt-1">Stories duram 24 horas</p>
      </div>
    </div>
  );
}

function ChatTab({ partnerId }: { partnerId?: string }) {
  return (
    <div className="space-y-6">
      <h2 className="font-display text-2xl font-bold">Mensagens</h2>
      <div className="card text-center py-12">
        <MessageCircle className="w-12 h-12 text-white/10 mx-auto mb-3" />
        <p className="text-white/30">Nenhuma conversa ainda</p>
      </div>
    </div>
  );
}

function MenuTab({ partnerId }: { partnerId?: string }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-bold">Cardápio</h2>
        <button className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /><span>Adicionar item</span>
        </button>
      </div>
      <div className="card text-center py-12">
        <Package className="w-12 h-12 text-white/10 mx-auto mb-3" />
        <p className="text-white/30">Cardápio vazio</p>
        <p className="text-xs text-white/20 mt-1">Adicione itens ao seu cardápio</p>
      </div>
    </div>
  );
}

function SettingsTab({ partner }: { partner?: any }) {
  return (
    <div className="space-y-6">
      <h2 className="font-display text-2xl font-bold">Configurações</h2>
      <div className="card space-y-4">
        <h3 className="font-display font-semibold">Dados do estabelecimento</h3>
        <div>
          <label className="block text-xs text-white/40 mb-1.5">Nome do estabelecimento</label>
          <input type="text" defaultValue={partner?.business_name || ''} className="input-field" />
        </div>
        <div>
          <label className="block text-xs text-white/40 mb-1.5">Descrição</label>
          <textarea defaultValue={partner?.description || ''} rows={3} className="input-field resize-none" />
        </div>
        <div>
          <label className="block text-xs text-white/40 mb-1.5">Telefone</label>
          <input type="tel" defaultValue={partner?.phone || ''} className="input-field" />
        </div>
        <div>
          <label className="block text-xs text-white/40 mb-1.5">WhatsApp</label>
          <input type="tel" defaultValue={partner?.whatsapp || ''} className="input-field" />
        </div>
        <div>
          <label className="block text-xs text-white/40 mb-1.5">Endereço</label>
          <input type="text" defaultValue={partner?.address || ''} className="input-field" />
        </div>
        <button className="btn-primary w-full">Salvar alterações</button>
      </div>
    </div>
  );
}

// ============================================================
// Helpers
// ============================================================
function OrderStatusBadge({ status }: { status: string }) {
  const config: Record<string, { label: string; className: string }> = {
    pending: { label: 'Pendente', className: 'badge-warning' },
    confirmed: { label: 'Confirmado', className: 'badge-brand' },
    preparing: { label: 'Preparando', className: 'badge-brand' },
    ready: { label: 'Pronto', className: 'badge-success' },
    delivering: { label: 'Entregando', className: 'badge-brand' },
    delivered: { label: 'Entregue', className: 'badge-success' },
    cancelled: { label: 'Cancelado', className: 'badge-error' },
  };
  const c = config[status] || { label: status, className: 'badge' };
  return <span className={c.className}>{c.label}</span>;
}

export { OrderStatusBadge };
