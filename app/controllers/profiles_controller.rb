class ProfilesController < ApplicationController
  before_action :set_profile, only: %i[show update archive matched_jobs]

  def index
    profiles = current_user.profiles
    profiles = profiles.where(status: params[:status]) if params[:status].present?
    profiles = profiles.search(params[:search]) if params[:search].present?

    page = (params[:page] || 1).to_i
    per_page = 25
    total = profiles.count
    profiles = profiles.order(created_at: :desc).offset((page - 1) * per_page).limit(per_page)

    render json: {
      profiles: profiles.map(&:as_json),
      meta: { total: total, page: page, per_page: per_page }
    }
  end

  def show
    render json: @profile
  end

  def create
    profile = current_user.profiles.build(name: params[:name] || "")
    profile.parse_status = "pending"

    if params[:resume].present?
      profile.resume.attach(params[:resume])
    end

    if profile.save(validate: false)
      ParseResumeJob.perform_later(profile.id) if profile.resume.attached?
      render json: profile, status: :created
    else
      render json: { errors: profile.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def update
    allowed = %i[name primary_skill location education work_history experience_years]
    array_allowed = %i[skills certifications]

    attrs = params.permit(*allowed, *array_allowed).to_h
    array_allowed.each do |key|
      attrs[key] = Array(params[key]) if params.key?(key)
    end
    attrs[:status] = params[:status] if params[:status].in?(Profile::STATUSES)

    if @profile.update(attrs)
      render json: @profile
    else
      render json: { errors: @profile.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def archive
    @profile.update!(status: "archived")
    render json: @profile
  end

  def matched_jobs
    render json: { message: "Matching wired in Phase 4" }, status: :not_found
  end

  private

  def set_profile
    @profile = current_user.profiles.find(params[:id])
  rescue ActiveRecord::RecordNotFound
    render json: { error: "Profile not found" }, status: :not_found
  end
end
