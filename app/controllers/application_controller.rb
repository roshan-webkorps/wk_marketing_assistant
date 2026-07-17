class ApplicationController < ActionController::Base
  before_action :require_authentication

  allow_browser versions: :modern

  rescue_from ActiveRecord::RecordNotFound, with: :render_not_found
  rescue_from ActiveRecord::RecordInvalid,  with: :render_record_invalid
  rescue_from StandardError,                with: :render_internal_error

  private

  def current_user
    @current_user ||= User.find_by(id: session[:user_id]) if session[:user_id]
  end
  helper_method :current_user

  def require_authentication
    return if current_user

    render json: { error: "Unauthorized" }, status: :unauthorized
  end

  def require_admin!
    return if current_user&.admin?

    render json: { error: "Forbidden" }, status: :forbidden
  end

  def render_not_found
    render json: { error: "Not found" }, status: :not_found
  end

  def render_record_invalid(e)
    render json: { errors: e.record.errors.full_messages }, status: :unprocessable_entity
  end

  def render_internal_error(e)
    Rails.logger.error("[#{e.class}] #{e.message}\n#{e.backtrace&.first(10)&.join("\n")}")
    render json: { error: "Internal server error" }, status: :internal_server_error
  end
end
