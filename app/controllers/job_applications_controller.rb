class JobApplicationsController < ApplicationController
  before_action :set_application, only: %i[show update destroy generate_resume generate_cover_letter download]

  def index
    scope = JobApplication.includes(:profile, :job, :status_logs)
                       .joins(:profile)
                       .where(profiles: { user_id: current_user.id })
    scope = scope.where(status: params[:status]) if params[:status].present?
    scope = scope.where(profile_id: params[:profile_id]) if params[:profile_id].present?

    if params[:q].present?
      q = "%#{params[:q]}%"
      scope = case params[:search_field]
              when "job_title"
                scope.joins(:job).where("jobs.title ILIKE ?", q)
              when "company"
                scope.joins(:job).where("jobs.company ILIKE ?", q)
              else
                scope.joins(:profile).where("profiles.name ILIKE ?", q)
              end
    end

    page     = (params[:page] || 1).to_i
    per_page = 25
    total    = scope.count
    apps     = scope.order(created_at: :desc).offset((page - 1) * per_page).limit(per_page)

    render json: {
      applications: apps.map(&:as_json),
      meta: { total:, page:, per_page: }
    }
  end

  def show
    render json: @application
  end

  def create
    profile = current_user.profiles.find_by(id: params[:profile_id])
    return render json: { errors: ["Profile not found"] }, status: :not_found unless profile

    job = Job.find_by(id: params[:job_id])
    return render json: { errors: ["Job not found"] }, status: :not_found unless job

    application = JobApplication.new(profile:, job:, status: "saved")

    if application.save
      render json: application, status: :created
    else
      render json: { errors: application.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def update
    if params.key?(:status)
      new_status = params[:status].to_s
      begin
        @application.transition_to!(new_status, changed_by: current_user_display_name)
      rescue ArgumentError => e
        return render json: { errors: [e.message] }, status: :unprocessable_entity
      end
    end

    if params.key?(:notes)
      @application.update!(notes: params[:notes], notes_updated_by: current_user_display_name)
    end

    render json: @application
  end

  def destroy
    @application.destroy
    head :no_content
  end

  def generate_resume
    if @application.resume_generation_status == "processing"
      return render json: { error: "Resume generation already in progress" }, status: :conflict
    end

    @application.update!(resume_generation_status: "processing")
    GenerateResumeJob.perform_later(@application.id)
    render json: @application
  end

  def generate_cover_letter
    if @application.cover_letter_generation_status == "processing"
      return render json: { error: "Cover letter generation already in progress" }, status: :conflict
    end

    @application.update!(cover_letter_generation_status: "processing")
    GenerateCoverLetterJob.perform_later(@application.id)
    render json: @application
  end

  def download
    doc_type = params[:doc].to_s
    allowed  = %w[resume_docx resume_pdf cover_letter_docx cover_letter_pdf]

    return render json: { error: "Invalid document type" }, status: :bad_request unless doc_type.in?(allowed)

    attachment = @application.public_send(doc_type)
    return render json: { error: "Document not yet available" }, status: :not_found unless attachment.attached?

    redirect_to rails_blob_path(attachment, disposition: "attachment"), allow_other_host: true
  end

  private

  def set_application
    @application = JobApplication
      .includes(:profile, :job, :status_logs)
      .joins(:profile)
      .where(profiles: { user_id: current_user.id })
      .find(params[:id])
  rescue ActiveRecord::RecordNotFound
    render json: { error: "Application not found" }, status: :not_found
  end

  def current_user_display_name
    name = "#{current_user.first_name} #{current_user.last_name}".strip
    name.presence || current_user.email
  end
end
