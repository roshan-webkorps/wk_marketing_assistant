class DashboardController < ApplicationController
  def show
    profiles = current_user.profiles
    applications = JobApplication.joins(:profile).where(profiles: { user_id: current_user.id })

    render json: {
      profiles: {
        total: profiles.count,
        active: profiles.where(status: "active").count,
        archived: profiles.where(status: "archived").count,
        parse_completed: profiles.where(parse_status: "completed").count,
        parse_failed: profiles.where(parse_status: "failed").count,
        parse_pending: profiles.where(parse_status: %w[pending processing]).count
      },
      jobs: {
        total: Job.active.count,
        by_source: Job.active.group(:source).count
      },
      applications: {
        total: applications.count,
        active_count: applications.where(status: %w[applied interview]).count
      }
    }
  end
end
