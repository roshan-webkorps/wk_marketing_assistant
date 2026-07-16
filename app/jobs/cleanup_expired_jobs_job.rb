class CleanupExpiredJobsJob < ApplicationJob
  queue_as :default

  def perform
    stale = Job.where(status: "active")
               .where("last_synced_at < ?", 30.days.ago)
               .update_all(status: "expired")

    explicitly_expired = Job.where(status: "active")
                            .where("expires_at IS NOT NULL AND expires_at < ?", Time.current)
                            .update_all(status: "expired")

    Rails.logger.info("CleanupExpiredJobsJob: stale=#{stale}, explicitly_expired=#{explicitly_expired}")
  end
end
