import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/services/supabase';
import { Post, Story, StoryGroup, Comment, Order } from '@/types';
import { useAuth } from '@/contexts/AuthContext';

// ============================================================
// useFeed - Infinite scroll feed with algorithm
// ============================================================
export function useFeed() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);
  const pageSize = 10;

  const fetchPosts = useCallback(async (pageNum: number) => {
    try {
      setLoading(true);
      const from = pageNum * pageSize;
      const to = from + pageSize - 1;

      const { data, error } = await supabase
        .from('posts')
        .select(`
          *,
          partner:partners(
            id, business_name, slug, logo_url, category, is_verified, rating
          )
        `)
        .eq('status', 'published')
        .order('is_promoted', { ascending: false })
        .order('created_at', { ascending: false })
        .range(from, to);

      if (error) throw error;

      if (data.length < pageSize) setHasMore(false);

      setPosts((prev) =>
        pageNum === 0 ? (data as Post[]) : [...prev, ...(data as Post[])]
      );
    } catch (err) {
      console.error('Error fetching feed:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPosts(0);
  }, [fetchPosts]);

  const loadMore = useCallback(() => {
    if (!loading && hasMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchPosts(nextPage);
    }
  }, [loading, hasMore, page, fetchPosts]);

  const refresh = useCallback(() => {
    setPage(0);
    setHasMore(true);
    fetchPosts(0);
  }, [fetchPosts]);

  return { posts, loading, hasMore, loadMore, refresh };
}

// ============================================================
// useStories - Stories grouped by partner
// ============================================================
export function useStories() {
  const [storyGroups, setStoryGroups] = useState<StoryGroup[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchStories = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('stories')
        .select(`
          *,
          partner:partners(
            id, business_name, slug, logo_url, category, is_verified
          )
        `)
        .eq('is_active', true)
        .gte('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Group by partner
      const grouped = new Map<string, StoryGroup>();
      (data as (Story & { partner: any })[]).forEach((story) => {
        const pid = story.partner_id;
        if (!grouped.has(pid)) {
          grouped.set(pid, {
            partner: story.partner,
            stories: [],
            has_unseen: true,
          });
        }
        grouped.get(pid)!.stories.push(story);
      });

      setStoryGroups(Array.from(grouped.values()));
    } catch (err) {
      console.error('Error fetching stories:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStories();
  }, [fetchStories]);

  return { storyGroups, loading, refresh: fetchStories };
}

// ============================================================
// usePartnerStories - Stories for specific partner (swipe right)
// ============================================================
export function usePartnerStories(partnerId: string | null) {
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!partnerId) return;

    const fetch = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('stories')
          .select('*')
          .eq('partner_id', partnerId)
          .eq('is_active', true)
          .gte('expires_at', new Date().toISOString())
          .order('created_at', { ascending: true });

        if (error) throw error;
        setStories(data as Story[]);
      } catch (err) {
        console.error('Error fetching partner stories:', err);
      } finally {
        setLoading(false);
      }
    };

    fetch();
  }, [partnerId]);

  return { stories, loading };
}

// ============================================================
// useComments
// ============================================================
export function useComments(postId: string | null) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchComments = useCallback(async () => {
    if (!postId) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('comments')
        .select(`
          *,
          user:profiles(id, full_name, avatar_url, role)
        `)
        .eq('post_id', postId)
        .is('parent_id', null)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setComments(data as Comment[]);
    } catch (err) {
      console.error('Error fetching comments:', err);
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const addComment = async (content: string) => {
    if (!postId) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Não autenticado');

    const { error } = await supabase
      .from('comments')
      .insert({
        post_id: postId,
        user_id: user.id,
        content,
      });

    if (error) throw error;
    await fetchComments();
  };

  return { comments, loading, addComment, refresh: fetchComments };
}

// ============================================================
// useLike
// ============================================================
export function useLike(postId: string) {
  const { user } = useAuth();
  const [liked, setLiked] = useState(false);
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!user) return;

    const checkLike = async () => {
      const { data } = await supabase
        .from('likes')
        .select('id')
        .eq('post_id', postId)
        .eq('user_id', user.id)
        .single();

      setLiked(!!data);
    };

    const getCount = async () => {
      const { count: c } = await supabase
        .from('likes')
        .select('*', { count: 'exact', head: true })
        .eq('post_id', postId);

      setCount(c || 0);
    };

    checkLike();
    getCount();
  }, [postId, user]);

  const toggleLike = async () => {
    if (!user) return;

    if (liked) {
      await supabase
        .from('likes')
        .delete()
        .eq('post_id', postId)
        .eq('user_id', user.id);
      setLiked(false);
      setCount((c) => c - 1);
    } else {
      await supabase.from('likes').insert({
        post_id: postId,
        user_id: user.id,
      });
      setLiked(true);
      setCount((c) => c + 1);
    }
  };

  return { liked, count, toggleLike };
}

// ============================================================
// useOrders (Partner side)
// ============================================================
export function useOrders(partnerId?: string) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = useCallback(async () => {
    if (!partnerId) return;
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          customer:profiles!orders_customer_id_fkey(id, full_name, avatar_url, phone)
        `)
        .eq('partner_id', partnerId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setOrders(data as Order[]);
    } catch (err) {
      console.error('Error fetching orders:', err);
    } finally {
      setLoading(false);
    }
  }, [partnerId]);

  useEffect(() => {
    fetchOrders();

    // Real-time subscription for new orders
    if (!partnerId) return;

    const channel = supabase
      .channel(`orders:${partnerId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
          filter: `partner_id=eq.${partnerId}`,
        },
        () => {
          fetchOrders();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [partnerId, fetchOrders]);

  const updateOrderStatus = async (orderId: string, status: string) => {
    const { error } = await supabase
      .from('orders')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', orderId);

    if (error) throw error;
    await fetchOrders();
  };

  return { orders, loading, updateOrderStatus, refresh: fetchOrders };
}

// ============================================================
// useChat - Real-time messaging
// ============================================================
export function useChat(roomId: string | null) {
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const channelRef = useRef<any>(null);

  useEffect(() => {
    if (!roomId) return;

    const fetchMessages = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: true })
        .limit(100);

      if (!error && data) setMessages(data);
      setLoading(false);
    };

    fetchMessages();

    // Real-time messages
    channelRef.current = supabase
      .channel(`chat:${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new]);
        }
      )
      .subscribe();

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [roomId]);

  const sendMessage = async (content: string, senderId: string, senderRole: string) => {
    if (!roomId) return;

    const { error } = await supabase.from('chat_messages').insert({
      room_id: roomId,
      sender_id: senderId,
      sender_role: senderRole,
      content,
    });

    if (error) throw error;
  };

  return { messages, loading, sendMessage };
}
