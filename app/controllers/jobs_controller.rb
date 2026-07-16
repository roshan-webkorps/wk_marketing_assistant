class JobsController < ApplicationController
  def index
    jobs = Job.active
    jobs = jobs.search(params[:q]) if params[:q].present?
    jobs = jobs.where(source: params[:source]) if params[:source].present?
    jobs = jobs.where(employment_type: params[:employment_type]) if params[:employment_type].present?
    jobs = jobs.where(remote_type: params[:remote_type]) if params[:remote_type].present?
    jobs = jobs.where("location ILIKE ?", "%#{params[:location]}%") if params[:location].present?

    page = (params[:page] || 1).to_i
    per_page = 25
    total = jobs.count
    jobs = jobs.order(posted_at: :desc).offset((page - 1) * per_page).limit(per_page)

    render json: {
      jobs: jobs.map(&:as_json),
      meta: { total:, page:, per_page: }
    }
  end

  def show
    job = Job.find(params[:id])
    render json: job.as_json
  rescue ActiveRecord::RecordNotFound
    render json: { error: "Job not found" }, status: :not_found
  end
end
