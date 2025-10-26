-- Enable realtime functionality for relevant tables
ALTER PUBLICATION supabase_realtime ADD TABLE applications;
ALTER PUBLICATION supabase_realtime ADD TABLE interviews;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;

-- Function to create notifications
CREATE OR REPLACE FUNCTION create_notification(
  p_user_id UUID,
  p_type TEXT,
  p_title TEXT,
  p_message TEXT,
  p_link TEXT DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  notification_id UUID;
BEGIN
  INSERT INTO notifications (
    user_id,
    type,
    title,
    message,
    link
  ) VALUES (
    p_user_id,
    p_type,
    p_title,
    p_message,
    p_link
  ) RETURNING id INTO notification_id;
  
  RETURN notification_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger function for application status changes
CREATE OR REPLACE FUNCTION notify_application_status_change()
RETURNS TRIGGER AS $$
BEGIN
  -- Only proceed if status has changed
  IF (TG_OP = 'UPDATE' AND OLD.status != NEW.status) THEN
    -- Notify candidate
    PERFORM create_notification(
      NEW.candidate_id,
      'application_status',
      'Application Status Updated',
      'Your application status has been updated to: ' || NEW.status,
      '/applications/' || NEW.id
    );
    
    -- Notify recruiter(s)
    INSERT INTO notifications (user_id, type, title, message, link)
    SELECT 
      p.id,
      'application_update',
      'Application Status Changed',
      'Application for ' || j.title || ' has been updated to ' || NEW.status,
      '/applications/' || NEW.id
    FROM jobs j
    JOIN profiles p ON p.company_id = j.company_id
    WHERE j.id = NEW.job_id
    AND p.role = 'recruiter';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for application status changes
DROP TRIGGER IF EXISTS application_status_notification_trigger ON applications;
CREATE TRIGGER application_status_notification_trigger
  AFTER UPDATE ON applications
  FOR EACH ROW
  EXECUTE FUNCTION notify_application_status_change();

-- Trigger function for interview scheduling
CREATE OR REPLACE FUNCTION notify_interview_scheduled()
RETURNS TRIGGER AS $$
BEGIN
  -- For new interviews
  IF (TG_OP = 'INSERT') THEN
    -- Notify candidate
    PERFORM create_notification(
      (SELECT candidate_id FROM applications WHERE id = NEW.application_id),
      'interview_scheduled',
      'Interview Scheduled',
      'You have a new interview scheduled for ' || NEW.scheduled_at,
      '/interviews/' || NEW.id
    );
    
    -- Notify interviewers
    INSERT INTO notifications (user_id, type, title, message, link)
    SELECT 
      unnest(NEW.interviewers),
      'interview_assigned',
      'Interview Assignment',
      'You have been assigned to conduct an interview on ' || NEW.scheduled_at,
      '/interviews/' || NEW.id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for interview scheduling
DROP TRIGGER IF EXISTS interview_notification_trigger ON interviews;
CREATE TRIGGER interview_notification_trigger
  AFTER INSERT ON interviews
  FOR EACH ROW
  EXECUTE FUNCTION notify_interview_scheduled();

-- Function for notifications cleanup
CREATE OR REPLACE FUNCTION cleanup_old_notifications()
RETURNS void AS $$
BEGIN
  -- Delete read notifications older than 30 days
  DELETE FROM notifications
  WHERE is_read = true
  AND created_at < NOW() - INTERVAL '30 days';
  
  -- Delete unread notifications older than 90 days
  DELETE FROM notifications
  WHERE is_read = false
  AND created_at < NOW() - INTERVAL '90 days';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a scheduled job to cleanup notifications
SELECT cron.schedule(
  'cleanup-notifications',
  '0 0 * * *', -- Run daily at midnight
  'SELECT cleanup_old_notifications();'
);
