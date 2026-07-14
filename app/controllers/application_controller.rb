class ApplicationController < ActionController::Base
  before_action :require_authentication

  allow_browser versions: :modern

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
end
