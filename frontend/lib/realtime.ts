import { supabase } from './supabase';
import { RealtimeChannel } from '@supabase/supabase-js';

interface SubscriptionOptions {
  event?: 'INSERT' | 'UPDATE' | 'DELETE' | '*';
  filter?: string;
  callback: (payload: any) => void;
}

export class RealtimeManager {
  private channels: Map<string, RealtimeChannel> = new Map();

  // Subscribe to application changes
  subscribeToApplications(options: SubscriptionOptions) {
    const channel = supabase
      .channel('applications_changes')
      .on(
        'postgres_changes',
        {
          event: options.event || '*',
          schema: 'public',
          table: 'applications',
          filter: options.filter || undefined,
        },
        options.callback
      )
      .subscribe();

    this.channels.set('applications', channel);
    return () => this.unsubscribe('applications');
  }

  // Subscribe to interview changes
  subscribeToInterviews(options: SubscriptionOptions) {
    const channel = supabase
      .channel('interviews_changes')
      .on(
        'postgres_changes',
        {
          event: options.event || '*',
          schema: 'public',
          table: 'interviews',
          filter: options.filter || undefined,
        },
        options.callback
      )
      .subscribe();

    this.channels.set('interviews', channel);
    return () => this.unsubscribe('interviews');
  }

  // Subscribe to notifications
  subscribeToNotifications(userId: string, callback: (payload: any) => void) {
    const channel = supabase
      .channel('notifications_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        callback
      )
      .subscribe();

    this.channels.set('notifications', channel);
    return () => this.unsubscribe('notifications');
  }

  // Subscribe to job changes (for recruiters/admins)
  subscribeToJobs(companyId: string, options: SubscriptionOptions) {
    const channel = supabase
      .channel('jobs_changes')
      .on(
        'postgres_changes',
        {
          event: options.event || '*',
          schema: 'public',
          table: 'jobs',
          filter: `company_id=eq.${companyId}`,
        },
        options.callback
      )
      .subscribe();

    this.channels.set('jobs', channel);
    return () => this.unsubscribe('jobs');
  }

  // Unsubscribe from a specific channel
  unsubscribe(channelName: string) {
    const channel = this.channels.get(channelName);
    if (channel) {
      channel.unsubscribe();
      this.channels.delete(channelName);
    }
  }

  // Unsubscribe from all channels
  unsubscribeAll() {
    this.channels.forEach(channel => channel.unsubscribe());
    this.channels.clear();
  }
}

// Create a singleton instance
export const realtimeManager = new RealtimeManager();

// Hook for managing notifications
export const useNotifications = (userId: string) => {
  const subscribe = (callback: (payload: any) => void) => {
    return realtimeManager.subscribeToNotifications(userId, callback);
  };

  const markAsRead = async (notificationId: string) => {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .match({ id: notificationId });
    
    if (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  };

  const markAllAsRead = async () => {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .match({ user_id: userId, is_read: false });
    
    if (error) {
      console.error('Error marking all notifications as read:', error);
      throw error;
    }
  };

  const getUnreadCount = async () => {
    const { count, error } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .match({ user_id: userId, is_read: false });
    
    if (error) {
      console.error('Error getting unread count:', error);
      throw error;
    }

    return count || 0;
  };

  return {
    subscribe,
    markAsRead,
    markAllAsRead,
    getUnreadCount,
  };
};
