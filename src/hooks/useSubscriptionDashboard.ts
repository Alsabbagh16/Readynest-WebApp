import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { subscriptionApi } from '@/lib/api/subscriptionApi';
import type {
  FollowUpCard,
  FollowUpImportance,
  FollowUpPayload,
  SubscriptionDashboardRow,
  SubscriptionDashboardSummary,
  SubscriptionStatusFilter,
} from '@/types/subscription';

type UnbookedNotice = { current: string[]; unseen: string[] };

const readUnbookedNotice = (key: string): UnbookedNotice | null => {
  try {
    const saved = JSON.parse(window.localStorage.getItem(key) || 'null');
    return Array.isArray(saved?.current) && Array.isArray(saved?.unseen) ? saved : null;
  } catch {
    return null;
  }
};

export const useSubscriptionDashboard = () => {
  const { adminUser } = useAdminAuth();
  const [subscriptions, setSubscriptions] = useState<SubscriptionDashboardRow[]>([]);
  const [followUpQueue, setFollowUpQueue] = useState<FollowUpCard[]>([]);
  const [statusFilter, setStatusFilter] = useState<SubscriptionStatusFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [newUnbookedCount, setNewUnbookedCount] = useState(0);
  const noticeRef = useRef<{ key: string; notice: UnbookedNotice } | null>(null);
  const subscriptionRequestId = useRef(0);
  const noticeKey = adminUser?.id ? `readynest-unbooked-notice:${adminUser.id}` : null;

  const refreshSubscriptions = useCallback(async () => {
    const requestId = ++subscriptionRequestId.current;
    const rows = await subscriptionApi.getSubscriptions();
    if (requestId === subscriptionRequestId.current) setSubscriptions(rows);
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await refreshSubscriptions();
      setFollowUpQueue(await subscriptionApi.getFollowUpQueue());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError : new Error('Unable to load subscriptions.'));
    } finally {
      setLoading(false);
    }
  }, [refreshSubscriptions]);

  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    if (!noticeKey) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      void refreshSubscriptions().catch(() => { /* Retry on the next interval. */ });
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [noticeKey, refreshSubscriptions]);

  useEffect(() => {
    if (!noticeKey || loading || error) return;
    const previous = noticeRef.current?.key === noticeKey ? noticeRef.current.notice : readUnbookedNotice(noticeKey);
    const current = subscriptions
      .filter((row) => row.status === 'unbooked')
      .map((row) => `${row.client_id}:${row.latest_subscription_purchase_ref_id || ''}`);
    const previousCurrent = new Set(previous?.current);
    const previousUnseen = new Set(previous?.unseen);
    const unseen = statusFilter === 'unbooked' || !previous
      ? []
      : current.filter((key) => previousUnseen.has(key) || !previousCurrent.has(key));
    const notice = { current, unseen };
    noticeRef.current = { key: noticeKey, notice };
    setNewUnbookedCount(unseen.length);
    try {
      window.localStorage.setItem(noticeKey, JSON.stringify(notice));
    } catch {
      // The notification still works in the open dashboard.
    }
  }, [error, loading, noticeKey, statusFilter, subscriptions]);

  const filteredSubscriptions = useMemo(() => (
    statusFilter === 'all'
      ? subscriptions
      : subscriptions.filter((subscription) => subscription.status === statusFilter)
  ), [statusFilter, subscriptions]);

  const summary = useMemo<SubscriptionDashboardSummary>(() => {
    const average = (field: 'payment_retention_score' | 'service_fulfillment_score') => (
      subscriptions.length > 0
        ? subscriptions.reduce((total, row) => total + Number(row[field] || 0), 0) / subscriptions.length
        : 0
    );
    return {
      activeSubscriptions: subscriptions.filter((row) => row.status === 'active').length,
      paymentRetentionRate: average('payment_retention_score'),
      serviceFulfillmentRate: average('service_fulfillment_score'),
      churnRiskCount: followUpQueue.filter((card) => card.state === 'open').length,
    };
  }, [followUpQueue, subscriptions]);

  const refreshFollowUpCards = useCallback(async () => {
    setFollowUpQueue(await subscriptionApi.getFollowUpQueue());
  }, []);

  const pauseSubscription = useCallback(async (clientId: string) => {
    setUpdatingId(clientId);
    try {
      await subscriptionApi.pauseSubscription(clientId);
      setStatusFilter('paused');
      await Promise.all([refreshSubscriptions(), refreshFollowUpCards()]);
    } finally {
      setUpdatingId(null);
    }
  }, [refreshFollowUpCards, refreshSubscriptions]);

  const resumeSubscription = useCallback(async (clientId: string) => {
    setUpdatingId(clientId);
    try {
      await subscriptionApi.resumeSubscription(clientId);
      await Promise.all([refreshSubscriptions(), refreshFollowUpCards()]);
    } finally {
      setUpdatingId(null);
    }
  }, [refreshFollowUpCards, refreshSubscriptions]);

  const createFollowUpCard = useCallback(async (clientId: string, note: string, importance: FollowUpImportance, reminderDate: string | null) => {
    setUpdatingId(clientId);
    try {
      await subscriptionApi.createFollowUpCard(clientId, note, importance, reminderDate);
      await refreshFollowUpCards();
    } finally {
      setUpdatingId(null);
    }
  }, [refreshFollowUpCards]);

  const updateFollowUpCard = useCallback(async (cardId: string, note: string, importance: FollowUpImportance, reminderDate: string | null) => {
    setUpdatingId(cardId);
    try {
      await subscriptionApi.updateFollowUpCard(cardId, note, importance, reminderDate);
      await refreshFollowUpCards();
    } finally {
      setUpdatingId(null);
    }
  }, [refreshFollowUpCards]);

  const completeFollowUpCard = useCallback(async (cardId: string) => {
    setUpdatingId(cardId);
    try {
      await subscriptionApi.completeFollowUpCard(cardId);
      await refreshFollowUpCards();
    } finally {
      setUpdatingId(null);
    }
  }, [refreshFollowUpCards]);

  const reopenFollowUpCard = useCallback(async (cardId: string) => {
    setUpdatingId(cardId);
    try {
      await subscriptionApi.reopenFollowUpCard(cardId);
      await refreshFollowUpCards();
    } finally {
      setUpdatingId(null);
    }
  }, [refreshFollowUpCards]);

  const dismissFollowUpCard = useCallback(async (cardId: string) => {
    setUpdatingId(cardId);
    try {
      await subscriptionApi.dismissFollowUpCard(cardId);
      setFollowUpQueue((cards) => cards.filter((card) => card.id !== cardId));
    } finally {
      setUpdatingId(null);
    }
  }, []);

  const followUp = useCallback(async (clientId: string): Promise<FollowUpPayload> => {
    setUpdatingId(clientId);
    try {
      return await subscriptionApi.logFollowUp(clientId);
    } finally {
      setUpdatingId(null);
    }
  }, []);

  return {
    subscriptions,
    filteredSubscriptions,
    followUpQueue,
    summary,
    statusFilter,
    setStatusFilter,
    loading,
    error,
    updatingId,
    refresh,
    followUp,
    pauseSubscription,
    resumeSubscription,
    newUnbookedCount,
    createFollowUpCard,
    updateFollowUpCard,
    completeFollowUpCard,
    reopenFollowUpCard,
    dismissFollowUpCard,
  };
};
