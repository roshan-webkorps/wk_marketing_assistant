class ProfilesController < ApplicationController
  before_action :set_profile, only: %i[show update archive destroy matched_jobs]

  def index
    profiles = current_user.profiles
    profiles = profiles.where(status: params[:status]) if params[:status].present?
    if params[:q].present?
      col = { "name" => "name", "email" => "email", "primary_skill" => "primary_skill", "location" => "location" }[params[:search_field].to_s]
      profiles = profiles.where("#{col} ILIKE ?", "%#{params[:q]}%") if col
    end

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
    if params[:resume].present? && params[:resume].content_type != "application/pdf"
      return render json: { errors: [ "Only PDF files are accepted" ] }, status: :unprocessable_entity
    end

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
    allowed = %i[name email phone linkedin_url github_url primary_skill location education work_history experience_years]
    array_allowed = %i[skills certifications]

    attrs = params.permit(*allowed, *array_allowed).to_h
    array_allowed.each do |key|
      attrs[key] = Array(params[key]) if params.key?(key)
    end
    if params.key?(:projects)
      attrs[:projects] = Array(params[:projects]).map do |p|
        p.respond_to?(:to_unsafe_h) ? p.to_unsafe_h : p.to_h
      end
    end
    attrs[:status] = params[:status] if params[:status].in?(Profile::STATUSES)

    if @profile.update(attrs)
      Rails.cache.delete("matched_jobs_#{@profile.id}")
      render json: @profile
    else
      render json: { errors: @profile.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def archive
    @profile.update!(status: "archived")
    render json: @profile
  end

  def destroy
    @profile.destroy!
    head :no_content
  end

  def matched_jobs
    results = Rails.cache.fetch("matched_jobs_#{@profile.id}", expires_in: 1.hour) do
      JobMatching::JobMatcher.new(@profile).call
    end

    q            = params[:q].to_s.strip.downcase
    search_field = params[:search_field].to_s
    employment_type = params[:employment_type].presence
    remote_type     = params[:remote_type].presence

    filtered = results.select do |r|
      job = r[:job]
      if q.present? && search_field.present?
        case search_field
        when "title"   then next false unless job["title"].to_s.downcase.include?(q)
        when "company" then next false unless job["company"].to_s.downcase.include?(q)
        end
      end
      next false if employment_type && job["employment_type"] != employment_type
      next false if remote_type    && job["remote_type"]    != remote_type
      true
    end

    page     = (params[:page] || 1).to_i
    per_page = (params[:per_page] || 25).to_i.clamp(1, 50)
    total    = filtered.size
    paginated = filtered.slice((page - 1) * per_page, per_page) || []

    render json: {
      jobs: paginated.map { |r|
        r[:job].merge("match_score" => r[:match_score], "match_reasons" => r[:reasons])
      },
      meta: { total:, page:, per_page: }
    }
  end

  private

  def set_profile
    @profile = current_user.profiles.find(params[:id])
  rescue ActiveRecord::RecordNotFound
    render json: { error: "Profile not found" }, status: :not_found
  end
end
