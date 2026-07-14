class MeController < ApplicationController
  def show
    render json: {
      id: current_user.id,
      email: current_user.email,
      first_name: current_user.first_name,
      last_name: current_user.last_name,
      role: current_user.role
    }
  end
end
